import { Button } from '@/components/ui/button'

/** The original's generic EmptyState ("default" variant) with the journal copy. */
export function JournalEmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4" role="status" aria-live="polite">
      <div className="mb-4 text-muted-foreground transition-opacity opacity-60" aria-hidden="true">
        <svg className="h-16 w-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
      </div>
      <h3 className="font-semibold mb-2 text-lg" id="empty-state-title">
        No journal entries yet
      </h3>
      <p className="text-muted-foreground max-w-sm text-sm mb-6" id="empty-state-description">
        Start documenting your recovery journey. Your thoughts and reflections are valuable.
      </p>
      <Button
        onClick={onCreate}
        variant="default"
        className="min-h-[44px] min-w-[44px]"
        aria-describedby="empty-state-title empty-state-description"
      >
        Create your first entry
      </Button>
    </div>
  )
}
