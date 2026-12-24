import { motion } from 'framer-motion'
import { Check, Copy, RotateCcw, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useReduceMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import type { AISponsorMessage } from '@/store/types'
import { Markdown } from './Markdown'

export type Feedback = 'up' | 'down'

// One ink: bold text stays the text colour (no accent), lists and headings sit tight to the paragraph rhythm.
const ASSISTANT_PROSE =
  'prose prose-sm max-w-none text-[0.9375rem] leading-relaxed text-foreground dark:prose-invert prose-p:my-2 prose-p:leading-relaxed prose-headings:mb-2 prose-headings:mt-4 prose-headings:text-foreground prose-strong:text-foreground prose-ul:my-2 prose-ol:my-2 prose-li:my-0.5 prose-pre:bg-foreground/[0.06] prose-pre:text-foreground'

const ACTION =
  'flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-foreground/[0.05] hover:text-foreground active:bg-foreground/[0.08] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

interface ChatMessageProps {
  message: AISponsorMessage
  /** Only the latest answer carries actions, always visible, so they work on touch. */
  actions?: {
    copied: boolean
    feedback?: Feedback
    busy: boolean
    onCopy: () => void
    onFeedback: (feedback: Feedback) => void
    onRetry: () => void
  }
}

export function ChatMessage({ message, actions }: ChatMessageProps) {
  const reduceMotion = useReduceMotion()
  const isUser = message.role === 'user'

  return (
    <motion.li
      layout={reduceMotion ? false : 'position'}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
      className={cn('flex flex-col', isUser ? 'items-end' : 'items-start')}
      data-testid={`ai-message-${message.role}`}
    >
      <span className="sr-only">{isUser ? 'You said:' : 'Writing Helper said:'}</span>
      {isUser ? (
        <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-[1.375rem] rounded-br-md bg-foreground px-4 py-2.5 text-[0.9375rem] leading-relaxed text-background">
          {message.content}
        </p>
      ) : (
        <div className={cn(ASSISTANT_PROSE, 'w-full break-words')}>
          <Markdown>{message.content}</Markdown>
        </div>
      )}
      {actions && (
        <div className="-ml-3 mt-1 flex flex-wrap items-center" data-testid="ai-message-actions">
          <button type="button" onClick={actions.onCopy} className={ACTION} data-testid="button-ai-copy">
            {actions.copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
            {actions.copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={() => actions.onFeedback('up')}
            aria-pressed={actions.feedback === 'up'}
            aria-label="This helped"
            className={cn(ACTION, 'w-11 justify-center px-0', actions.feedback === 'up' && 'bg-foreground/[0.08] text-foreground')}
            data-testid="button-ai-helpful"
          >
            <ThumbsUp aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => actions.onFeedback('down')}
            aria-pressed={actions.feedback === 'down'}
            aria-label="This did not help"
            className={cn(ACTION, 'w-11 justify-center px-0', actions.feedback === 'down' && 'bg-foreground/[0.08] text-foreground')}
            data-testid="button-ai-unhelpful"
          >
            <ThumbsDown aria-hidden="true" className="h-4 w-4" />
          </button>
          <button type="button" onClick={actions.onRetry} disabled={actions.busy} className={ACTION} data-testid="button-ai-another-answer">
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            Try another answer
          </button>
        </div>
      )}
    </motion.li>
  )
}

export function TypingIndicator() {
  const reduceMotion = useReduceMotion()
  return (
    <motion.li
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.18 }}
      className="flex items-center gap-1.5 py-2"
      data-testid="ai-typing"
    >
      <span className="sr-only">Writing an answer</span>
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          aria-hidden="true"
          className="h-2 w-2 rounded-full bg-foreground/40 motion-safe:animate-bounce"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </motion.li>
  )
}
