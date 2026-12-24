import { useState } from 'react'
import { useRecoveryStore } from '@/store'
import { postChat } from './api'
import { buildPatternPrompt, formatContext, parsePatternResponse, toDetectedPatterns, type ContextWindow, type DetectedPattern, type PatternType } from './context'
import { ActionButton, Problem, SendPreview } from './parts'

const PATTERN_LABELS: Record<PatternType, string> = {
  phrase: 'Something you keep saying',
  theme: 'A theme',
  mood: 'Mood',
  trigger: 'A trigger',
  behavior: 'Something you keep doing',
}

const ROW_ACTION =
  'flex min-h-11 items-center rounded-full px-4 text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

interface PatternsViewProps {
  context: ContextWindow
  /** Puts the pattern into the message box, for the member to send or change. */
  onTalk: (pattern: DetectedPattern) => void
}

/** "Patterns": what the AI sees coming up again and again, each one a way into a conversation. */
export function PatternsView({ context, onTalk }: PatternsViewProps) {
  const storedPatterns = useRecoveryStore((s) => s.aiSponsorChat?.detectedPatterns)
  const setDetectedPatterns = useRecoveryStore((s) => s.setDetectedPatterns)
  const clearDetectedPatterns = useRecoveryStore((s) => s.clearDetectedPatterns)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [foundNone, setFoundNone] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [nothing, setNothing] = useState(false)
  const patterns = toDetectedPatterns(storedPatterns) ?? []

  const review = () => {
    setFailed(false)
    setFoundNone(false)
    const empty = !formatContext(context).trim()
    setNothing(empty)
    if (!empty) setPreview(buildPatternPrompt(context))
  }

  const look = async (message: string) => {
    setBusy(true)
    setFailed(false)
    try {
      const response = await postChat(message, 'pattern-detection')
      const found = parsePatternResponse(response)
      if (found.length === 0) {
        setFoundNone(true)
        clearDetectedPatterns()
      } else {
        setDetectedPatterns(found)
      }
      setPreview(null)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const dismiss = (id: string) => {
    const remaining = patterns.filter((pattern) => pattern.id !== id)
    if (remaining.length === 0) clearDetectedPatterns()
    else setDetectedPatterns(remaining)
  }

  return (
    <div data-testid="ai-patterns">
      {patterns.length === 0 ? (
        <p className="text-base text-muted-foreground">
          It can look for things that keep coming up in your journal, step answers and check-ins: words, moods,
          triggers, habits. You see the exact text before anything is sent.
        </p>
      ) : (
        <ul className="divide-y divide-border/60 border-y border-border/60" data-testid="list-ai-patterns">
          {patterns.map((pattern) => (
            <li key={pattern.id} className="py-4" data-testid={`ai-pattern-${pattern.id}`}>
              <p className="text-[0.8125rem] font-semibold text-muted-foreground">
                {PATTERN_LABELS[pattern.type]}
                {pattern.frequency > 1 && <span className="font-normal tracking-[0.06em]"> · {pattern.frequency} times</span>}
              </p>
              <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-foreground">{pattern.description}</p>
              {pattern.examples.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {pattern.examples.slice(0, 2).map((example, index) => (
                    <li key={index} className="border-l-2 border-foreground/15 pl-3 text-sm leading-snug text-muted-foreground">
                      {example.length > 100 ? `${example.substring(0, 100)}…` : example}
                    </li>
                  ))}
                </ul>
              )}
              <div className="-ml-1 mt-2 flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => onTalk(pattern)}
                  className={`${ROW_ACTION} bg-foreground/[0.07] text-foreground hover:bg-foreground/[0.1]`}
                  data-testid={`button-ai-pattern-talk-${pattern.id}`}
                >
                  Talk about this
                </button>
                <button
                  type="button"
                  onClick={() => dismiss(pattern.id)}
                  className={`${ROW_ACTION} text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground`}
                  data-testid={`button-ai-pattern-dismiss-${pattern.id}`}
                >
                  Not useful
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {preview !== null ? (
        <SendPreview text={preview} busy={busy} onSend={() => void look(preview)} onCancel={() => setPreview(null)} />
      ) : (
        <ActionButton onClick={review} quiet={patterns.length > 0} className="mt-6" testId="button-ai-find-patterns">
          {patterns.length > 0 ? 'Look again' : 'Look for patterns'}
        </ActionButton>
      )}
      {nothing && <Problem testId="ai-patterns-nothing">There is nothing to look at with what is switched on. Nothing was sent.</Problem>}
      {failed && <Problem testId="ai-patterns-failed">It did not answer. Check the connection and try again.</Problem>}
      {foundNone && (
        <Problem testId="ai-patterns-none">Nothing stood out yet. It has more to go on after a few more check-ins and entries.</Problem>
      )}
    </div>
  )
}
