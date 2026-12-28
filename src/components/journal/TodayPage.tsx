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
      className="group block w-full rounded-[1.75rem] border border-muted-foreground/85 bg-card px-5 py-4 text-left transition-colors duration-150 hover:bg-muted active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      data-testid="button-new-entry"
    >
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 text-[0.8125rem] text-muted-foreground">
        <span className="font-medium text-foreground/80">{formatLongDay(today)}</span>
        {writtenToday > 0 && <span>{writtenToday} written today</span>}
      </span>

      <span className="mt-4 block font-serif text-[1.6875rem] font-normal leading-[1.12] tracking-[-0.015em] text-foreground [font-optical-sizing:auto] [text-wrap:balance]">
        {prompt}
      </span>

      <span className="mt-3 block border-t border-border pt-3">
        <span className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-foreground px-4 py-2 text-[0.9375rem] font-semibold text-background">
          {hasDraft ? 'Continue draft' : 'Write an entry'}
          <PenLine aria-hidden="true" className="h-[1.125rem] w-[1.125rem] shrink-0 transition-transform duration-150 group-hover:-rotate-6 group-active:scale-95 motion-reduce:transition-none motion-reduce:group-hover:rotate-0" />
        </span>
      </span>
    </button>
  )
}
