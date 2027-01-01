import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { AnimatePresence } from 'framer-motion'
import { format } from 'date-fns'
import { ArrowUp, CalendarDays, ChevronLeft, Eye, Quote, Repeat, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useLocation } from 'wouter'
import { AIConsentGate } from '@/components/ai-sponsor/AIConsentGate'
import { postChat } from '@/components/ai-sponsor/api'
import { ChatMessage, TypingIndicator, type Feedback } from '@/components/ai-sponsor/ChatMessage'
import { withdrawAIConsent } from '@/components/ai-sponsor/consent'
import { buildContextWindow, isWeeklyDigest, toDetectedPatterns, type DetectedPattern } from '@/components/ai-sponsor/context'
import { DigestView } from '@/components/ai-sponsor/DigestView'
import { EmptyState } from '@/components/ai-sponsor/EmptyState'
import { MeetingPrepView } from '@/components/ai-sponsor/MeetingPrepView'
import { PatternsView } from '@/components/ai-sponsor/PatternsView'
import { SourcesView } from '@/components/ai-sponsor/SourcesView'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { RowButton, RowGlyph } from '@/components/ui/section'
import { UndoBar } from '@/components/ui/undo-bar'
import { useDeferredRemoval } from '@/hooks/use-deferred-removal'
import { useReduceMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import { createDefaultCopilotSettings } from '@/store/state'
import type { AISponsorMessage, CopilotSettings } from '@/store/types'

const TEXTAREA_MAX_HEIGHT = 160
// Journal, Steps, scene editor and evening inventory hand a message over here. It is put in the box, never sent on
// its own: the member reads it first, and can change it. Session storage only, never a URL, log or analytics event.
const HANDOVER_KEY = 'copilot_initial_message'

// Stable fallbacks: selectors must never build a new object per call (that was the original's React #185 loop).
const NO_MESSAGES: Record<string, AISponsorMessage> = {}

type View = 'menu' | 'digest' | 'prep' | 'patterns' | 'sources'

const VIEW_TITLES: Record<View, string> = {
  menu: 'Options',
  digest: 'This week',
  prep: 'Prepare a share',
  patterns: 'Patterns',
  sources: 'What gets sent',
}

const VIEW_DESCRIPTIONS: Record<View, string> = {
  menu: 'More you can do with the Writing Helper',
  digest: 'A summary of your week, checked by you before it is sent',
  prep: 'Help finding the words for a share',
  patterns: 'Things that keep coming up',
  sources: 'What leaves your phone',
}

interface Failure {
  text: string
  offline: boolean
  /** Set when asking for another answer: the answer it would have replaced, still on screen. */
  replaceId?: string
}

function readHandover(): string {
  try {
    return sessionStorage.getItem(HANDOVER_KEY)?.trim() ?? ''
  } catch {
    return ''
  }
}

function Glyph({ children }: { children: ReactNode }) {
  return <RowGlyph>{children}</RowGlyph>
}

function AISponsorScreen() {
  const [, navigate] = useLocation()
  const reduceMotion = useReduceMotion()
  const [input, setInput] = useState(readHandover)
  const handedOver = useRef(input !== '')
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [feedbackById, setFeedbackById] = useState<Record<string, Feedback>>({})
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [view, setView] = useState<View>('menu')
  const logRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const rowRefs = useRef<Partial<Record<View, HTMLButtonElement | null>>>({})
  const lastView = useRef<View>('menu')
  const focusComposerOnClose = useRef(false)

  const storedMessages = useRecoveryStore((s) => s.aiSponsorChat?.messages ?? NO_MESSAGES)
  const storedSettings = useRecoveryStore((s) => s.aiSponsorChat?.settings)
  const storedDigest = useRecoveryStore((s) => s.aiSponsorChat?.weeklyDigest)
  const storedPatterns = useRecoveryStore((s) => s.aiSponsorChat?.detectedPatterns)
  const addMessage = useRecoveryStore((s) => s.addAISponsorMessage)
  const removeMessage = useRecoveryStore((s) => s.removeAISponsorMessage)
  const clearMessagesThrough = useRecoveryStore((s) => s.clearAISponsorMessagesThrough)
  const trackAnalyticsEvent = useRecoveryStore((s) => s.trackAnalyticsEvent)
  const journalEntries = useRecoveryStore((s) => s.journalEntries)
  const stepAnswers = useRecoveryStore((s) => s.stepAnswers)
  const dailyCards = useRecoveryStore((s) => s.dailyCards)
  const timeZone = useRecoveryStore((s) => s.profile?.timezone)

  // The store's addAISponsorMessage can leave `settings` partial; fall back to defaults so the page keeps working.
  const settings = useMemo<CopilotSettings>(() => ({ ...createDefaultCopilotSettings(), ...storedSettings }), [storedSettings])
  const contextWindow = useMemo(
    () => buildContextWindow(settings, { stepAnswers, journalEntries, dailyCards, timeZone }),
    [settings, stepAnswers, journalEntries, dailyCards, timeZone],
  )
  const digest = isWeeklyDigest(storedDigest) ? storedDigest : undefined
  const patternCount = toDetectedPatterns(storedPatterns)?.length ?? 0

  const clearing = useDeferredRemoval(clearMessagesThrough)
  const clearCutoff = clearing.pending
  const messages = useMemo(() => {
    const sorted = Object.values(storedMessages).sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime(),
    )
    // While the clear can still be undone, the cleared messages are hidden but not yet gone from the store.
    return clearCutoff ? sorted.filter((message) => message.timestamp > clearCutoff) : sorted
  }, [storedMessages, clearCutoff])
  const lastMessage = messages.at(-1)
  const latestAnswer = lastMessage?.role === 'assistant' ? lastMessage : undefined

  useEffect(() => {
    trackAnalyticsEvent('ai_sponsor_chat_opened')
  }, [trackAnalyticsEvent])

  // A handed-over message is in the box already (useState above); take it out of storage and put the caret after it.
  useEffect(() => {
    if (!handedOver.current) return
    try {
      sessionStorage.removeItem(HANDOVER_KEY)
    } catch {
      // Nothing to clean up.
    }
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.focus()
    textarea.setSelectionRange(textarea.value.length, textarea.value.length)
  }, [])

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, TEXTAREA_MAX_HEIGHT)}px`
  }, [input])

  // Keep the newest message in view as the conversation grows; jump there on arrival.
  const isFirstScroll = useRef(true)
  useEffect(() => {
    const log = logRef.current
    // An empty chat reads from the top; there is nothing to follow yet.
    if (!log || (messages.length === 0 && !busy)) return
    const behavior = isFirstScroll.current || reduceMotion ? 'auto' : 'smooth'
    isFirstScroll.current = false
    log.scrollTo({ top: log.scrollHeight, behavior })
  }, [messages.length, busy, failure, reduceMotion])

  // Inside the sheet, move focus with the view: to Back when a view opens, to the row it came from when it closes.
  useEffect(() => {
    const previous = lastView.current
    lastView.current = view
    if (view === previous) return
    if (view === 'menu') rowRefs.current[previous]?.focus()
    else backRef.current?.focus()
  }, [view])

  const ask = useCallback(
    async (text: string, replaceId?: string) => {
      setBusy(true)
      setFailure(null)
      const offline = !navigator.onLine
      try {
        const response = await postChat(text, 'chat')
        if (!response.trim()) throw new Error('Empty response')
        if (replaceId) removeMessage(replaceId)
        addMessage({ role: 'assistant', content: response })
      } catch {
        setFailure({ text, offline, replaceId })
      } finally {
        setBusy(false)
      }
    },
    [addMessage, removeMessage],
  )

  const send = () => {
    const text = input.trim()
    if (!text || busy) return
    addMessage({ role: 'user', content: text })
    setInput('')
    void ask(text)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    send()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      send()
    }
  }

  const anotherAnswer = () => {
    if (!latestAnswer || busy) return
    const userIndex = messages.findLastIndex((message) => message.role === 'user')
    if (userIndex < 0) return
    void ask(messages[userIndex].content, latestAnswer.id)
  }

  const copy = async (message: AISponsorMessage) => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopiedId(message.id)
      setTimeout(() => setCopiedId((current) => (current === message.id ? null : current)), 2000)
    } catch {
      setCopiedId(null)
    }
  }

  const giveFeedback = (messageId: string, feedback: Feedback) => {
    if (feedbackById[messageId] === feedback) return
    setFeedbackById((previous) => ({ ...previous, [messageId]: feedback }))
    trackAnalyticsEvent(feedback === 'up' ? 'ai_sponsor_feedback_positive' : 'ai_sponsor_feedback_negative')
  }

  const fillComposer = (text: string) => {
    setInput(text)
    requestAnimationFrame(() => {
      const textarea = textareaRef.current
      if (!textarea) return
      textarea.focus()
      textarea.setSelectionRange(text.length, text.length)
    })
  }

  const openOptions = () => {
    setView('menu')
    lastView.current = 'menu'
    setOptionsOpen(true)
  }

  const clearChat = () => {
    const last = messages.at(-1)
    if (!last || busy) return
    setOptionsOpen(false)
    setFailure(null)
    clearing.remove(last.timestamp)
  }

  const talkAbout = (pattern: DetectedPattern) => {
    const description = /[.!?]$/.test(pattern.description) ? pattern.description : `${pattern.description}.`
    setInput(`Something keeps coming up for me: ${description} Can we talk about it?`)
    focusComposerOnClose.current = true
    setOptionsOpen(false)
  }

  const withdraw = () => {
    withdrawAIConsent()
    setOptionsOpen(false)
    navigate('/more')
  }

  const menuRow = (target: Exclude<View, 'menu'>, icon: ReactNode, title: string, detail: string) => (
    <RowButton
      ref={(node: HTMLButtonElement | null) => {
        rowRefs.current[target] = node
      }}
      leading={<Glyph>{icon}</Glyph>}
      title={title}
      detail={detail}
      onClick={() => setView(target)}
      testId={`button-ai-${target}`}
    />
  )

  const iconClass = 'h-[1.125rem] w-[1.125rem]'

  return (
    <div className="mx-auto flex h-dvh max-w-2xl flex-col [overflow-wrap:anywhere]">
      <header className="flex shrink-0 items-start justify-between gap-3 px-[min(1.5rem,6vw)] pb-3 pt-[min(2rem,5dvh)]">
        <div className="min-w-0">
          <h1 className="font-serif text-[min(2rem,9vw)] font-medium leading-[1.05] tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">Writing Helper</h1>
          <p className="mt-2 text-[0.875rem] leading-snug text-muted-foreground" data-testid="text-ai-not-a-person">
            Not a person, and not your sponsor.
          </p>
        </div>
        <button
          type="button"
          onClick={openOptions}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.07] text-foreground transition-[transform,background-color] duration-150 hover:bg-foreground/[0.1] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Options"
          aria-haspopup="dialog"
          data-testid="button-ai-options"
        >
          <SlidersHorizontal aria-hidden="true" className="h-[1.125rem] w-[1.125rem]" />
        </button>
      </header>

      <div
        ref={logRef}
        role="log"
        aria-label="Conversation"
        className="min-h-[min(16rem,50dvh)] flex-1 overflow-y-auto border-t border-border px-[min(1.5rem,6vw)] pt-4 [&_p.font-serif]:text-balance"
        data-testid="list-ai-messages"
      >
        {messages.length === 0 && !busy ? (
          <EmptyState onPickPrompt={fillComposer} />
        ) : (
          <ul className="space-y-5 pb-6">
            {messages.map((message) => (
              <ChatMessage
                key={message.id}
                message={message}
                actions={
                  message.id === latestAnswer?.id
                    ? {
                        copied: copiedId === message.id,
                        feedback: feedbackById[message.id],
                        busy,
                        onCopy: () => void copy(message),
                        onFeedback: (feedback) => giveFeedback(message.id, feedback),
                        onRetry: anotherAnswer,
                      }
                    : undefined
                }
              />
            ))}
            <AnimatePresence>{busy && <TypingIndicator key="typing" />}</AnimatePresence>
          </ul>
        )}
        {failure && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-3"
            data-testid="ai-send-failed"
          >
            <p className="flex-1 basis-40 text-pretty text-sm leading-snug text-foreground">
              {failure.offline
                ? 'You are offline. Nothing was sent. Your message is saved.'
                : failure.replaceId
                  ? 'No new answer came back.'
                  : 'It did not answer. Your message is saved.'}
            </p>
            <button
              type="button"
              onClick={() => void ask(failure.text, failure.replaceId)}
              className="flex min-h-11 shrink-0 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              data-testid="button-ai-retry"
            >
              Try again
            </button>
          </div>
        )}
      </div>

      {/* Bottom padding keeps the box clear of the fixed bottom nav. */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 px-[min(1rem,5vw)] pb-[calc(min(6.5rem,116px)+env(safe-area-inset-bottom))] pt-2"
        data-testid="form-ai-message"
      >
        <div className="flex items-end gap-2 rounded-[1.625rem] border border-input bg-card p-1.5 pl-[min(1rem,5vw)] transition-shadow duration-150 focus-within:ring-2 focus-within:ring-ring">
          <label htmlFor="ai-message" className="sr-only">
            Message
          </label>
          <textarea
            id="ai-message"
            ref={textareaRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Write what's on your mind"
            rows={1}
            enterKeyHint="send"
            className="max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base leading-normal text-foreground placeholder:text-muted-foreground focus:outline-none"
            data-testid="input-ai-message"
          />
          <button
            type="submit"
            disabled={!input.trim() || busy}
            aria-label="Send"
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-[transform,opacity] duration-150 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              (!input.trim() || busy) && 'opacity-30',
            )}
            data-testid="button-ai-send"
          >
            <ArrowUp aria-hidden="true" className="h-5 w-5" strokeWidth={2.25} />
          </button>
        </div>
        <p className="mt-2 px-2 text-pretty text-[0.8125rem] leading-snug text-foreground" data-testid="text-ai-emergency">
          Only the message you send goes out. Not for emergencies. Call local emergency services.
        </p>
      </form>

      <UndoBar removal={clearing} message="Chat cleared" testId="undo-clear-ai-chat" undoTestId="button-undo-clear-ai-chat" />

      <Drawer open={optionsOpen} onOpenChange={setOptionsOpen}>
        <DrawerContent
          className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background"
          onCloseAutoFocus={(event) => {
            if (!focusComposerOnClose.current) return
            focusComposerOnClose.current = false
            event.preventDefault()
            const textarea = textareaRef.current
            if (!textarea) return
            textarea.focus({ preventScroll: true })
            textarea.setSelectionRange(textarea.value.length, textarea.value.length)
          }}
        >
          <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5" data-testid="ai-options-sheet">
            <div className="flex items-start gap-1">
              {view !== 'menu' && (
                <button
                  ref={backRef}
                  type="button"
                  onClick={() => setView('menu')}
                  aria-label="Back to options"
                  className="-ml-3 mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-foreground/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-testid="button-ai-options-back"
                >
                  <ChevronLeft aria-hidden="true" className="h-5 w-5" />
                </button>
              )}
              <div className="min-w-0">
                <p className="text-[0.8125rem] font-semibold text-muted-foreground">Writing Helper</p>
                <DrawerTitle className="mt-1 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground" data-testid="text-ai-options-title">
                  {VIEW_TITLES[view]}
                </DrawerTitle>
                <DrawerDescription className="sr-only">{VIEW_DESCRIPTIONS[view]}</DrawerDescription>
              </div>
            </div>

            <div className="mt-5">
              {view === 'menu' && (
                <div className="space-y-0.5" data-testid="ai-options-menu">
                  {menuRow(
                    'digest',
                    <CalendarDays aria-hidden="true" className={iconClass} />,
                    'This week',
                    digest ? `Written ${format(new Date(digest.generatedAtISO), 'EEEE d MMMM')}` : 'A summary of your week',
                  )}
                  {menuRow('prep', <Quote aria-hidden="true" className={iconClass} />, 'Prepare a share', 'Find the words before a meeting')}
                  {menuRow(
                    'patterns',
                    <Repeat aria-hidden="true" className={iconClass} />,
                    'Patterns',
                    patternCount > 0 ? `${patternCount} found` : 'What keeps coming up',
                  )}
                  {menuRow('sources', <Eye aria-hidden="true" className={iconClass} />, 'What gets sent', 'Chat sends only your message')}
                  <RowButton
                    leading={
                      <Glyph>
                        <Trash2 aria-hidden="true" className={iconClass} />
                      </Glyph>
                    }
                    title="Clear the chat"
                    detail={messages.length === 0 ? 'Nothing to clear' : 'You can undo it for a few seconds'}
                    trailing={<span />}
                    onClick={clearChat}
                    disabled={messages.length === 0 || busy}
                    className="disabled:pointer-events-none disabled:opacity-50"
                    testId="button-ai-clear"
                  />
                </div>
              )}
              {view === 'digest' && <DigestView context={contextWindow} />}
              {view === 'prep' && <MeetingPrepView />}
              {view === 'patterns' && <PatternsView context={contextWindow} onTalk={talkAbout} />}
              {view === 'sources' && <SourcesView settings={settings} onWithdraw={withdraw} />}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  )
}

export default function AISponsor() {
  return (
    <AIConsentGate>
      <AISponsorScreen />
    </AIConsentGate>
  )
}