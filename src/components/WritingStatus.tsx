import { retrySave, useStorageStatus } from '@/store'

/** The status applies to the whole local snapshot, including all open drafts. "pending": words typed, not yet handed to storage. */
export function WritingStatus({ draft = false, pending = false }: { draft?: boolean; pending?: boolean }) {
  const status = useStorageStatus()
  if (status === 'failed') {
    return (
      <div className="flex flex-wrap items-center gap-2 text-sm text-foreground" data-testid="write-failed">
        <p role="alert">Not saved. Keep the app open. Check free space and try again.</p>
        <button type="button" className="min-h-11 rounded-full bg-foreground px-5 font-semibold text-background" onClick={retrySave}>
          Try again
        </button>
      </div>
    )
  }
  return (
    <span role="status" className="text-sm text-muted-foreground" data-testid="write-status">
      {pending || status !== 'saved' ? 'Saving…' : draft ? 'Draft saved on this phone' : 'Saved on this phone'}
    </span>
  )
}
