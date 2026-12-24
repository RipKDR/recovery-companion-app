import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'

interface QuestionScrubberProps {
  /** One flag per question in the step, true when it has an answer. */
  answered: readonly boolean[]
  /** The question on screen, 0-based. */
  index: number
  /** Called once, when the member lets go or presses a key, with the question to go to. */
  onCommit: (index: number) => void
  className?: string
}

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max)

/**
 * Every question in the step as a tick, like the edge of a notebook. Drag along it to flick through, with a picker
 * tick under the thumb, and let go to land; or use the arrow keys. Answered questions are darker than open ones.
 */
export function QuestionScrubber({ answered, index, onCommit, className }: QuestionScrubberProps) {
  const total = answered.length
  const trackRef = useRef<HTMLDivElement>(null)
  const [preview, setPreview] = useState<number | null>(null)
  const shown = preview ?? index

  const indexAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return index
    return clamp(Math.floor(((clientX - rect.left) / rect.width) * total), total - 1)
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (total === 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    haptics.selectionStart()
    setPreview(indexAt(event.clientX))
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (preview === null) return
    const next = indexAt(event.clientX)
    if (next !== preview) {
      haptics.selectionChanged()
      setPreview(next)
    }
  }

  const finish = (commit: boolean) => {
    if (preview === null) return
    haptics.selectionEnd()
    if (commit && preview !== index) onCommit(preview)
    setPreview(null)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = {
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      PageDown: index - 10,
      PageUp: index + 10,
      Home: 0,
      End: total - 1,
    }
    const target = moves[event.key]
    if (target === undefined) return
    event.preventDefault()
    const next = clamp(target, total - 1)
    if (next !== index) onCommit(next)
  }

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="Question"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={shown + 1}
      aria-valuetext={`Question ${shown + 1} of ${total}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => finish(true)}
      onPointerCancel={() => finish(false)}
      onKeyDown={onKeyDown}
      className={cn(
        'relative flex h-11 cursor-pointer touch-pan-y select-none items-center gap-[2px] rounded-md focus-visible:outline-2 focus-visible:outline-offset-4',
        className,
      )}
      data-testid="question-scrubber"
    >
      {answered.map((isAnswered, tick) => (
        <span
          key={tick}
          aria-hidden="true"
          className={cn(
            'flex-1 rounded-full transition-[height,background-color] duration-150 motion-reduce:transition-none',
            tick === shown
              ? 'h-5 bg-foreground'
              : isAnswered
                ? 'h-2 bg-foreground/55'
                : 'h-2 bg-foreground/[0.14]',
          )}
        />
      ))}
      {preview !== null && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded-full bg-foreground px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-background"
          style={{ left: `${((preview + 0.5) / total) * 100}%` }}
        >
          {preview + 1}
        </span>
      )}
    </div>
  )
}
