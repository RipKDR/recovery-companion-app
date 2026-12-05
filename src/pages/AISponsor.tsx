import { AIConsentGate } from '@/components/ai-sponsor/AIConsentGate'
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { AnimatePresence } from 'framer-motion'
import { Bot, Calendar, LoaderCircle, Send, Settings, Sparkles, Trash2, TrendingUp } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useToast } from '@/hooks/use-toast'
import { useRecoveryStore } from '@/store'
import { createDefaultCopilotSettings } from '@/store/state'
import type { AISponsorMessage, CopilotSettings, RecoveryScene } from '@/store/types'
import { postChat } from '@/components/ai-sponsor/api'
import { ChatMessage, TypingIndicator, type Feedback } from '@/components/ai-sponsor/ChatMessage'
import { ContextPanel } from '@/components/ai-sponsor/ContextPanel'
import { CopilotSettingsCard } from '@/components/ai-sponsor/CopilotSettingsCard'
import { DetectedPatternsCard } from '@/components/ai-sponsor/DetectedPatternsCard'
import { EmptyState } from '@/components/ai-sponsor/EmptyState'
import { MeetingPrepCard } from '@/components/ai-sponsor/MeetingPrepCard'
import { WeeklyDigestCard } from '@/components/ai-sponsor/WeeklyDigestCard'
import {
  buildChatPrompt,
  buildContextWindow,
  buildDigestPrompt,
  buildPatternPrompt,
  getCurrentWeekRange,
  isWeeklyDigest,
  parseDigestResponse,
  parsePatternResponse,
  toDetectedPatterns,
  type WeeklyDigest,
} from '@/components/ai-sponsor/context'

const TEXTAREA_MAX_HEIGHT = 200
const SEND_COOLDOWN_MS = 2000
const INITIAL_MESSAGE_KEY = 'copilot_initial_message'
const GREETING =
  "Hi! I'm your Recovery Copilot. I'm here to listen and support you through difficult moments. I have access to your step work, journals, recovery scenes, and daily check-ins to provide personalized guidance. How can I help you today?"
const CONNECTION_FALLBACK =
  "I'm having trouble connecting right now. Please try again in a moment, or reach out to a human sponsor if you need immediate support."

// Stable fallbacks: selectors must never build a new object per call (that was the original's React #185 loop).
const NO_MESSAGES: Record<string, AISponsorMessage> = {}
const NO_SCENES: Record<string, RecoveryScene> = {}

function HeaderAction({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function AISponsorScreen() {
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isClearDialogOpen, setIsClearDialogOpen] = useState(false)
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null)
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null)
  const [feedbackById, setFeedbackById] = useState<Record<string, Feedback>>({})
  const [lastSentAt, setLastSentAt] = useState(0)
  const [isDigestOpen, setIsDigestOpen] = useState(false)
  const [isMeetingPrepOpen, setIsMeetingPrepOpen] = useState(false)
  const [isPatternsOpen, setIsPatternsOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isGeneratingDigest, setIsGeneratingDigest] = useState(false)
  const [isDetectingPatterns, setIsDetectingPatterns] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const { toast } = useToast()

  const storedMessages = useRecoveryStore((s) => s.aiSponsorChat?.messages ?? NO_MESSAGES)
  const isTyping = useRecoveryStore((s) => s.aiSponsorChat?.isTyping ?? false)
  const storedSettings = useRecoveryStore((s) => s.aiSponsorChat?.settings)
  const storedDigest = useRecoveryStore((s) => s.aiSponsorChat?.weeklyDigest)
  const storedPatterns = useRecoveryStore((s) => s.aiSponsorChat?.detectedPatterns)
  const addMessage = useRecoveryStore((s) => s.addAISponsorMessage)
  const clearChat = useRecoveryStore((s) => s.clearAISponsorChat)
  const setTyping = useRecoveryStore((s) => s.setAISponsorTyping)
  const trackAnalyticsEvent = useRecoveryStore((s) => s.trackAnalyticsEvent)
  const setWeeklyDigest = useRecoveryStore((s) => s.setWeeklyDigest)
  const setDetectedPatterns = useRecoveryStore((s) => s.setDetectedPatterns)
  const clearDetectedPatterns = useRecoveryStore((s) => s.clearDetectedPatterns)
  const profile = useRecoveryStore((s) => s.profile)
  const journalEntries = useRecoveryStore((s) => s.journalEntries)
  const stepAnswers = useRecoveryStore((s) => s.stepAnswers)
  const dailyCards = useRecoveryStore((s) => s.dailyCards)
  const recoveryScenes = useRecoveryStore((s) => s.recoveryScenes ?? NO_SCENES)
  const streaks = useRecoveryStore((s) => s.streaks)

  const messages = useMemo(
    () => Object.values(storedMessages).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
    [storedMessages],
  )
  // The store's addAISponsorMessage drops `settings`; fall back to defaults so the page keeps working.
  const settings = useMemo<CopilotSettings>(() => ({ ...createDefaultCopilotSettings(), ...storedSettings }), [storedSettings])
  const contextWindow = useMemo(
    () => buildContextWindow(settings, { stepAnswers, journalEntries, recoveryScenes, dailyCards, streaks }),
    [settings, stepAnswers, journalEntries, recoveryScenes, dailyCards, streaks],
  )
  const weeklyDigest = isWeeklyDigest(storedDigest) ? storedDigest : undefined
  const detectedPatterns = toDetectedPatterns(storedPatterns)

  const requestResponse = useCallback(
    (text: string) =>
      postChat(
        {
          message: buildChatPrompt(text, contextWindow),
          conversationHistory: messages.slice(-10),
          contextWindow,
          promptType: 'chat',
        },
        'Failed to get response from AI Sponsor',
      ),
    [contextWindow, messages],
  )
  const requestResponseRef = useRef(requestResponse)
  useEffect(() => {
    requestResponseRef.current = requestResponse
  }, [requestResponse])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    trackAnalyticsEvent('ai_sponsor_chat_opened')
  }, [trackAnalyticsEvent])

  // Empty chat: auto-send a message handed over via sessionStorage (after 1 s), otherwise post the greeting.
  // Runs again after "Clear conversation", which re-posts the greeting.
  const hasMessages = messages.length > 0
  useEffect(() => {
    if (hasMessages) return
    const initialMessage = sessionStorage.getItem(INITIAL_MESSAGE_KEY)?.trim()
    if (!initialMessage) {
      addMessage({ role: 'assistant', content: GREETING })
      return
    }
    sessionStorage.removeItem(INITIAL_MESSAGE_KEY)
    setInput(initialMessage)
    const timer = setTimeout(() => {
      addMessage({ role: 'user', content: initialMessage })
      setInput('')
      setIsLoading(true)
      setTyping(true)
      requestResponseRef
        .current(initialMessage)
        .then((response) => addMessage({ role: 'assistant', content: response }))
        .catch((error: unknown) => {
          toast({
            title: 'Failed to send message',
            description: (error instanceof Error && error.message) || 'Please try again.',
            variant: 'destructive',
          })
        })
        .finally(() => {
          setIsLoading(false)
          setTyping(false)
        })
    }, 1000)
    return () => clearTimeout(timer)
  }, [hasMessages, addMessage, setTyping, toast])

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, TEXTAREA_MAX_HEIGHT)}px`
  }, [input])

  const handleSend = async () => {
    const text = input.trim()
    if (!text || isLoading) return
    const now = Date.now()
    if (now - lastSentAt < SEND_COOLDOWN_MS) {
      toast({ title: 'Please wait', description: 'Slow down a bit. Take a breath.', variant: 'default' })
      return
    }
    setLastSentAt(now)
    addMessage({ role: 'user', content: text })
    setInput('')
    setIsLoading(true)
    setTyping(true)
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    try {
      addMessage({ role: 'assistant', content: await requestResponse(text) })
    } catch (error) {
      console.error('Error sending message:', error)
      const description = error instanceof Error ? error.message : 'Unable to reach AI Sponsor. Please try again.'
      toast({ title: 'Connection Error', description, variant: 'destructive' })
      addMessage({ role: 'assistant', content: CONNECTION_FALLBACK })
    } finally {
      setIsLoading(false)
      setTyping(false)
      textareaRef.current?.focus()
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void handleSend()
    }
  }

  const handleClear = () => {
    clearChat()
    setIsClearDialogOpen(false)
    setFeedbackById({})
    toast({ title: 'Chat cleared', description: 'Your conversation has been cleared.' })
    setTimeout(() => textareaRef.current?.focus(), 100)
  }

  const handleCopy = async (content: string, messageId: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedMessageId(messageId)
      setTimeout(() => setCopiedMessageId(null), 2000)
    } catch {
      toast({ title: 'Copy failed', description: 'Unable to copy message.', variant: 'destructive' })
    }
  }

  const handleFeedback = (messageId: string, feedback: Feedback) => {
    setFeedbackById((previous) => ({ ...previous, [messageId]: feedback }))
    trackAnalyticsEvent(feedback === 'up' ? 'ai_sponsor_feedback_positive' : 'ai_sponsor_feedback_negative')
  }

  const handleRegenerate = async () => {
    if (messages.length < 2 || isLoading) return
    const lastUserMessage = [...messages].reverse().find((message) => message.role === 'user')
    if (!lastUserMessage) return
    setIsLoading(true)
    setTyping(true)
    try {
      addMessage({ role: 'assistant', content: await requestResponse(lastUserMessage.content) })
      toast({ title: 'Response regenerated', description: 'A new response has been generated.' })
    } catch {
      toast({ title: 'Regeneration failed', description: 'Unable to regenerate response.', variant: 'destructive' })
    } finally {
      setIsLoading(false)
      setTyping(false)
    }
  }

  const handleGenerateDigest = async () => {
    setIsGeneratingDigest(true)
    try {
      const { start, end } = getCurrentWeekRange()
      const response = await postChat(
        {
          message: buildDigestPrompt(contextWindow, start, end),
          conversationHistory: [],
          userContext: {},
          promptType: 'digest',
          contextWindow,
        },
        'Failed to generate weekly digest',
      )
      const digest: WeeklyDigest = {
        generatedAtISO: new Date().toISOString(),
        ...parseDigestResponse(response),
        readyToShare: false,
      }
      setWeeklyDigest(digest)
      setIsDigestOpen(true)
      toast({ title: 'Weekly digest generated', description: 'Your weekly recovery summary is ready.' })
    } catch (error) {
      console.error('Error generating weekly digest:', error)
      toast({ title: 'Failed to generate digest', description: 'Please try again later.', variant: 'destructive' })
    } finally {
      setIsGeneratingDigest(false)
    }
  }

  const handleDetectPatterns = async () => {
    setIsDetectingPatterns(true)
    try {
      const response = await postChat(
        {
          message: buildPatternPrompt(contextWindow),
          conversationHistory: [],
          userContext: {},
          promptType: 'pattern-detection',
          contextWindow,
        },
        'Failed to detect patterns',
      )
      const patterns = parsePatternResponse(response)
      setDetectedPatterns(patterns)
      if (patterns.length > 0) {
        setIsPatternsOpen(true)
        toast({
          title: 'Patterns detected',
          description: `Found ${patterns.length} pattern${patterns.length > 1 ? 's' : ''} in your recovery journey.`,
        })
      } else {
        toast({ title: 'No patterns found', description: 'Keep tracking your recovery to detect patterns.' })
      }
    } catch (error) {
      console.error('Error detecting patterns:', error)
      toast({ title: 'Failed to detect patterns', description: 'Please try again later.', variant: 'destructive' })
    } finally {
      setIsDetectingPatterns(false)
    }
  }

  const handleDismissPattern = (patternId: string) => {
    const remaining = (detectedPatterns ?? []).filter((pattern) => pattern.id !== patternId)
    if (remaining.length === 0) {
      clearDetectedPatterns()
      setIsPatternsOpen(false)
    } else {
      setDetectedPatterns(remaining)
    }
  }

  const activeSources = [
    settings.includeStepWork && 'Step Work',
    settings.includeJournals && 'Journals',
    settings.includeScenes && 'Scenes',
    settings.includeDailyCards && 'Daily Check-ins',
  ].filter(Boolean)

  return (
    <TooltipProvider>
      {/* Bottom padding keeps the input bar clear of the fixed bottom nav. */}
      <div className="flex flex-col h-screen pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
        <div className="border-b px-4 py-3 flex items-center justify-between bg-background">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-sm bg-primary/10 flex items-center justify-center">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="font-semibold">AI Sponsor</h1>
              <p className="text-xs text-muted-foreground">Personal recovery companion</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ContextPanel settings={settings} context={contextWindow} cleanDate={profile?.cleanDate} />
            <div className="flex items-center gap-1">
              <HeaderAction label="Generate Weekly Digest">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleGenerateDigest}
                  disabled={isGeneratingDigest}
                  aria-label="Generate Weekly Digest"
                >
                  {isGeneratingDigest ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Calendar className="h-4 w-4" />}
                </Button>
              </HeaderAction>
              <HeaderAction label="Meeting Prep">
                <Button variant="ghost" size="sm" onClick={() => setIsMeetingPrepOpen(true)} aria-label="Meeting Prep">
                  <Sparkles className="h-4 w-4" />
                </Button>
              </HeaderAction>
              <HeaderAction label="Detect Patterns">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDetectPatterns}
                  disabled={isDetectingPatterns}
                  aria-label="Detect Patterns"
                >
                  {isDetectingPatterns ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
                </Button>
              </HeaderAction>
              <HeaderAction label="Copilot Settings">
                <Button variant="ghost" size="sm" onClick={() => setIsSettingsOpen(true)} aria-label="Copilot Settings">
                  <Settings className="h-4 w-4" />
                </Button>
              </HeaderAction>
              <HeaderAction label="Clear conversation">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsClearDialogOpen(true)}
                  disabled={messages.length === 0}
                  aria-label="Clear conversation"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </HeaderAction>
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="min-h-full">
            {messages.length === 0 ? (
              <EmptyState onPickPrompt={setInput} />
            ) : (
              <AnimatePresence mode="popLayout">
                {messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    isHovered={hoveredMessageId === message.id}
                    isCopied={copiedMessageId === message.id}
                    feedback={feedbackById[message.id]}
                    isLoading={isLoading}
                    onHoverChange={setHoveredMessageId}
                    onCopy={handleCopy}
                    onFeedback={handleFeedback}
                    onRegenerate={handleRegenerate}
                  />
                ))}
                {isTyping && <TypingIndicator key="typing" />}
              </AnimatePresence>
            )}
            <div ref={endRef} />
          </div>
        </ScrollArea>

        <div className="border-t p-4 bg-background">
          <div className="max-w-3xl mx-auto">
            <div className="flex gap-3 items-end">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Share what's on your mind..."
                className="min-h-[60px] max-h-[200px] resize-none"
                disabled={isLoading}
                rows={1}
                aria-label="Message"
              />
              <Button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                size="icon"
                className="h-[60px] w-[60px] flex-shrink-0"
                aria-label="Send message"
              >
                {isLoading ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              </Button>
            </div>
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs text-muted-foreground">
                {activeSources.length > 0
                  ? `Using: ${activeSources.join(', ')}`
                  : 'Enable data sharing in settings for personalized support'}
              </p>
              <p className="text-xs text-muted-foreground">For crisis, call 988 or your sponsor immediately.</p>
            </div>
          </div>
        </div>

        <AlertDialog open={isClearDialogOpen} onOpenChange={setIsClearDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Clear conversation?</AlertDialogTitle>
              <AlertDialogDescription>
                This will delete all messages in this conversation. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleClear}>Clear</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Dialog open={isDigestOpen} onOpenChange={setIsDigestOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Weekly Recovery Digest</DialogTitle>
              <DialogDescription>A summary of your recovery journey this week</DialogDescription>
            </DialogHeader>
            {weeklyDigest && (
              <WeeklyDigestCard
                digest={weeklyDigest}
                onRegenerate={handleGenerateDigest}
                onDismiss={() => setIsDigestOpen(false)}
              />
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={isMeetingPrepOpen} onOpenChange={setIsMeetingPrepOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Meeting Prep</DialogTitle>
              <DialogDescription>Get help phrasing your share for meetings</DialogDescription>
            </DialogHeader>
            <MeetingPrepCard context={contextWindow} />
          </DialogContent>
        </Dialog>

        <Dialog open={isPatternsOpen} onOpenChange={setIsPatternsOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detected Patterns</DialogTitle>
              <DialogDescription>Patterns noticed in your recovery journey</DialogDescription>
            </DialogHeader>
            {detectedPatterns && detectedPatterns.length > 0 ? (
              <DetectedPatternsCard patterns={detectedPatterns} onDismiss={handleDismissPattern} />
            ) : (
              <p className="text-sm text-muted-foreground">No patterns detected yet.</p>
            )}
          </DialogContent>
        </Dialog>

        <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Recovery Copilot Settings</DialogTitle>
              <DialogDescription>Control what data Recovery Copilot uses</DialogDescription>
            </DialogHeader>
            <CopilotSettingsCard settings={settings} />
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  )
}

export default function AISponsor() {
  return (
    <AIConsentGate>
      <AISponsorScreen />
    </AIConsentGate>
  )
}
