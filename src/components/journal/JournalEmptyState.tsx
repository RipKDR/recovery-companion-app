interface JournalEmptyStateProps {
  /** "empty": nothing written yet. "no-match": entries exist but the search or filters hide them all. */
  variant: 'empty' | 'no-match'
  onClear?: () => void
}

export function JournalEmptyState({ variant, onClear }: JournalEmptyStateProps) {
  if (variant === 'no-match') {
    return (
      <div className="border-t border-border/80 pt-6" role="status" data-testid="journal-no-match">
        <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Nothing matches
        </p>
        <p className="mt-2 max-w-sm text-[0.9375rem] text-muted-foreground">
          No entry has those words or tags. Your entries are all still here.
        </p>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="mt-5 flex min-h-11 items-center rounded-full bg-foreground/[0.07] px-5 text-[0.875rem] font-semibold text-foreground transition-colors hover:bg-foreground/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            data-testid="button-clear-search"
          >
            Clear search and filters
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="border-t border-border/80 pt-6" role="status" data-testid="journal-empty">
      <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Nothing written yet
      </p>
      <p className="mt-2 max-w-sm text-[0.9375rem] leading-relaxed text-muted-foreground">
        A few lines is enough: what happened, how it felt, what you did about it. Entries line up here by month.
      </p>
    </div>
  )
}
