import type { Ref } from 'react'
import { motion } from 'framer-motion'
import { Bot, Check, Copy, RotateCcw, ThumbsDown, ThumbsUp, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { AISponsorMessage } from '@/store/types'
import { Markdown } from './Markdown'

export type Feedback = 'up' | 'down'

const ASSISTANT_PROSE =
  'prose prose-sm dark:prose-invert max-w-none prose-p:leading-relaxed prose-p:my-1 prose-pre:bg-muted prose-pre:text-foreground prose-headings:mt-4 prose-headings:mb-2 prose-ul:my-2 prose-ol:my-2 prose-li:my-1 prose-strong:text-primary'

interface ChatMessageProps {
  ref?: Ref<HTMLDivElement>
  message: AISponsorMessage
  isHovered: boolean
  isCopied: boolean
  feedback?: Feedback
  isLoading: boolean
  onHoverChange: (messageId: string | null) => void
  onCopy: (content: string, messageId: string) => void
  onFeedback: (messageId: string, feedback: Feedback) => void
  onRegenerate: () => void
}

function ActionTooltip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export function ChatMessage({
  ref,
  message,
  isHovered,
  isCopied,
  feedback,
  isLoading,
  onHoverChange,
  onCopy,
  onFeedback,
  onRegenerate,
}: ChatMessageProps) {
  const isUser = message.role === 'user'
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className={cn('group relative py-6 px-4', isUser ? 'bg-background' : 'bg-muted/30')}
      onMouseEnter={() => onHoverChange(message.id)}
      onMouseLeave={() => onHoverChange(null)}
    >
      <div className="max-w-3xl mx-auto">
        <div className="flex gap-4">
          <div className="flex-shrink-0 w-8 h-8 rounded-sm bg-primary/10 flex items-center justify-center">
            {isUser ? <User className="h-5 w-5 text-primary" /> : <Bot className="h-5 w-5 text-primary" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold mb-2">{isUser ? 'You' : 'AI Sponsor'}</div>
            {isUser ? (
              <div className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.content}</div>
            ) : (
              <div className={ASSISTANT_PROSE}>
                <Markdown>{message.content}</Markdown>
              </div>
            )}
            {!isUser && (
              // focus-within keeps the hover-only actions visible for keyboard users.
              <div
                className={cn(
                  'flex items-center gap-2 mt-3 transition-opacity focus-within:opacity-100',
                  isHovered ? 'opacity-100' : 'opacity-0',
                )}
              >
                <ActionTooltip label="Copy message">
                  <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onCopy(message.content, message.id)}>
                    {isCopied ? <Check className="h-3.5 w-3.5 mr-1" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                    {isCopied ? 'Copied' : 'Copy'}
                  </Button>
                </ActionTooltip>
                <ActionTooltip label="Good response">
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn('h-8 px-2', feedback === 'up' && 'bg-accent')}
                    onClick={() => onFeedback(message.id, 'up')}
                    aria-label="Good response"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                  </Button>
                </ActionTooltip>
                <ActionTooltip label="Poor response">
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn('h-8 px-2', feedback === 'down' && 'bg-accent')}
                    onClick={() => onFeedback(message.id, 'down')}
                    aria-label="Poor response"
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                  </Button>
                </ActionTooltip>
                <Separator orientation="vertical" className="h-4" />
                <ActionTooltip label="Generate new response">
                  <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={onRegenerate} disabled={isLoading}>
                    <RotateCcw className="h-3.5 w-3.5 mr-1" />
                    Regenerate
                  </Button>
                </ActionTooltip>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export function TypingIndicator({ ref }: { ref?: Ref<HTMLDivElement> }) {
  return (
    <motion.div ref={ref} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-6 px-4 bg-muted/30">
      <div className="max-w-3xl mx-auto">
        <div className="flex gap-4">
          <div className="flex-shrink-0 w-8 h-8 rounded-sm bg-primary/10 flex items-center justify-center">
            <Bot className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1">
            <div className="font-semibold mb-2">AI Sponsor</div>
            <div className="flex gap-1">
              {[0, 150, 300].map((delay) => (
                <div
                  key={delay}
                  className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
