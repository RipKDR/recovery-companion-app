import { PenLine } from 'lucide-react'
import { formatLongDay } from './mood'

interface TodayPageProps {
  today: Date
  prompt: string
  /** Entries already written today. */
  writtenToday: number
  hasDraft: boolean
  onWrite: () => void
}

/** The whole page opens the editor, including the question. */
export function TodayPage({ today, prompt, writtenToday, hasDraft, onWrite }: TodayPageProps) {
  return (
    <button
      type="button"
      onClick={onWrite}
      className="plate group block w-full px-[min(1.25rem,5vw)] py-5 text-left [overflow-wrap:anywhere] transition-colors duration-150 hover:bg-muted active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      data-testid="button-new-entry"
    >
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-border pb-3 text-sm text-muted-foreground">
        <span className="font-semibold text-primary">{formatLongDay(today)}</span>
        {writtenToday > 0 && <span>{writtenToday} written today</span>}
      </span>

      <span className="mt-4 block max-w-[24ch] font-serif text-[min(1.875rem,8vw)] font-medium leading-[1.15] tracking-[-0.015em] text-foreground [font-optical-sizing:auto] [text-wrap:balance]">
        {prompt}
      </span>

      <span className="mt-5 flex min-h-12 flex-wrap items-center justify-center gap-x-2 rounded-full bg-foreground px-[min(1rem,4vw)] py-2 text-center text-base font-semibold text-background transition-transform duration-150 motion-safe:group-active:scale-[0.98]">
        {hasDraft ? 'Continue draft' : 'Write an entry'}
        <PenLine aria-hidden="true" className="h-[min(1.125rem,5vw)] w-[min(1.125rem,5vw)] shrink-0 transition-transform duration-150 group-hover:-rotate-6 group-active:scale-95 motion-reduce:transition-none motion-reduce:group-hover:rotate-0" />
      </span>
    </button>
  )
}
