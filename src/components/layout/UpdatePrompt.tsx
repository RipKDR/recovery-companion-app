import { useState } from 'react'

interface UpdatePromptProps {
  onUpdate: () => void
  onDismiss: () => void
}

/** A new version is downloaded. Sits above the bottom bar until the member updates or puts it off. */
export function UpdatePrompt({ onUpdate, onDismiss }: UpdatePromptProps) {
  const [isOpen, setIsOpen] = useState(true)
  if (!isOpen) return null

  const dismiss = () => {
    setIsOpen(false)
    onDismiss()
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-50 px-4">
      <section
        aria-labelledby="update-prompt-title"
        className="pointer-events-auto mx-auto max-w-md rounded-2xl border border-border/80 bg-popover p-4 shadow-lg motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-300"
        data-testid="update-prompt"
      >
        <h2 id="update-prompt-title" className="text-[0.9375rem] font-semibold text-foreground">
          A new version is ready
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">Updating restarts the app. What you have saved stays.</p>
        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={dismiss}
            className="flex min-h-11 items-center rounded-full px-4 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            data-testid="button-dismiss-update"
          >
            Later
          </button>
          <button
            type="button"
            onClick={onUpdate}
            className="flex min-h-11 items-center rounded-full bg-foreground px-5 text-[0.9375rem] font-semibold text-background transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover"
            data-testid="button-update-app"
          >
            Update
          </button>
        </div>
      </section>
    </div>
  )
}
