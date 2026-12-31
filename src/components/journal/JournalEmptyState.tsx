interface JournalEmptyStateProps {
  /** "empty": nothing written yet. "no-match": entries exist but the search or filters hide them all. */
  variant: 'empty' | 'no-match'
  onClear?: () => void
}

const HEADING = 'font-serif text-[1.375rem] font-medium leading-tight tracking-[-0.01em] text-foreground [font-optical-sizing:auto]'

export function JournalEmptyState({ variant, onClear }: JournalEmptyStateProps) {
  if (variant === 'no-match') {
    return (
      <div className="plate px-[min(1.25rem,5vw)] py-6 text-center [overflow-wrap:anywhere]" role="status" data-testid="journal-no-match">
        <p className={HEADING}>Nothing matches</p>
        <p className="mx-auto mt-2 max-w-xs text-[0.9375rem] leading-relaxed text-muted-foreground">
          No entry has those words or tags. Your entries are all still here.
        </p>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="mx-auto mt-5 flex min-h-11 items-center rounded-full bg-foreground/[0.07] px-5 text-[0.875rem] font-semibold text-foreground transition-colors hover:bg-foreground/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            data-testid="button-clear-search"
          >
            Clear search and filters
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="px-1" role="status" data-testid="journal-empty">
      <p className="text-[0.9375rem] font-semibold leading-snug text-foreground">Nothing written yet</p>
      <p className="mt-1 max-w-sm text-pretty text-sm leading-normal text-muted-foreground">
        A few lines is enough: what happened, how it felt, what you did about it. Entries collect here, a month at a
        time.
      </p>
    </div>
  )
}
