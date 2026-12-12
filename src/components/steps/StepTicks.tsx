import { cn } from '@/lib/utils'

interface StepTicksProps {
  /** One flag per step, true when every question in it has an answer. */
  done: readonly boolean[]
  /** The step in progress, 1-based; ignored once every step is done. */
  current: number
  className?: string
}

/**
 * All twelve steps as a track: written steps filled, the one in progress half-filled, the rest faint. Steps written out
 * of order still show as written; nothing on the track goes backwards. Visual only; callers say the count in words.
 */
export function StepTicks({ done, current, className }: StepTicksProps) {
  const allDone = done.length > 0 && done.every(Boolean)
  return (
    <span aria-hidden="true" className={cn('flex gap-1', className)}>
      {done.map((isDone, index) => {
        const step = index + 1
        return (
          <span
            key={step}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors duration-300',
              isDone ? 'bg-foreground' : step === current && !allDone ? 'bg-foreground/45' : 'bg-foreground/[0.12]',
            )}
          />
        )
      })}
    </span>
  )
}
