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

/**
 * The top of the journal: today's blank page. The day's question sits in the book face over a few ruled lines, so
 * the invitation reads as paper waiting rather than a form to fill in. The whole page is one button.
 */
export function TodayPage({ today, prompt, writtenToday, hasDraft, onWrite }: TodayPageProps) {
  return (
    <button
      type="button"
      onClick={onWrite}
      className="group relative block w-full overflow-hidden rounded-[1.75rem] border border-border/80 bg-foreground/[0.035] px-5 pb-4 pt-4 text-left shadow-[0_1px_0_hsl(var(--foreground)/0.04)_inset] transition-colors duration-150 hover:bg-foreground/[0.05] active:bg-foreground/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      data-testid="button-new-entry"
    >
      <span className="flex flex-wrap items-baseline justify-between gap-x-3 text-[0.8125rem] text-muted-foreground">
        <span className="font-medium text-foreground/80">{formatLongDay(today)}</span>
        <span>{writtenToday === 0 ? 'Blank so far' : `${writtenToday} written today`}</span>
      </span>

      <span className="mt-7 block font-serif text-[min(1.875rem,9vw)] font-normal leading-[1.12] tracking-[-0.015em] text-foreground [font-optical-sizing:auto] [text-wrap:balance]">
        {prompt}
      </span>

      {/* Three ruled lines, drawn with a gradient so they scale with the text and need no markup. */}
      <span
        aria-hidden="true"
        className="mt-3 block h-[5.25rem] bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_1.6875rem,hsl(var(--border))_1.6875rem,hsl(var(--border))_1.75rem)]"
      />

      <span className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="text-[0.9375rem] font-semibold text-foreground">{hasDraft ? 'Continue draft' : 'Write it down'}</span>
        <span
          aria-hidden="true"
          className="flex h-[min(2.75rem,12vw)] w-[min(2.75rem,12vw)] shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-transform duration-150 group-hover:-rotate-6 group-active:scale-95 motion-reduce:transition-none motion-reduce:group-hover:rotate-0"
        >
          <PenLine className="h-[min(1.125rem,5vw)] w-[min(1.125rem,5vw)]" />
        </span>
      </span>
    </button>
  )
}