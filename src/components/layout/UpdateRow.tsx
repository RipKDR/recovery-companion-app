import { useState } from 'react'
import { cn } from '@/lib/utils'
import { applyUpdate, useUpdateWaiting } from '@/lib/service-worker'
import { retrySave, useStorageStatus, waitForSave } from '@/store'

/**
 * A newer version is downloaded. A row in the page, on screens with no writing, recording or playback to interrupt,
 * and nothing reloads until it is tapped.
 */
export function UpdateRow({ className }: { className?: string }) {
  const waiting = useUpdateWaiting()
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  if (!waiting) return null

  const reload = async () => {
    setBusy(true)
    setProblem('')
    // After a failed save, writes again, so freeing space is enough. Never otherwise: a window that has fallen
    // behind another would put its older copy back.
    if (useStorageStatus.getState() === 'failed') retrySave()
    if (!(await waitForSave())) {
      setProblem('Something isn’t saved yet. Free some space, then try again.')
      return setBusy(false)
    }
    await applyUpdate()
    // Still here: another window of the app is open on the old version, which holds the new one back.
    window.setTimeout(() => {
      setProblem('Close your other windows of this app, then try again.')
      setBusy(false)
    }, 4000)
  }

  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-x-3 rounded-2xl border border-border bg-card py-1.5 pl-4 pr-1.5', className)} data-testid="update-prompt">
      <p className="text-[0.9375rem] font-semibold text-foreground">A newer version is ready</p>
      <button
        type="button"
        onClick={() => void reload()}
        disabled={busy}
        className="ml-auto flex min-h-11 items-center rounded-full bg-foreground px-5 text-[0.9375rem] font-semibold text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        data-testid="button-reload-update"
      >
        {busy ? 'Reloading…' : 'Reload'}
      </button>
      <p role="status" className="w-full pb-1 text-sm text-muted-foreground empty:hidden">{problem}</p>
    </div>
  )
}
