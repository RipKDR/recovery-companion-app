import { useRef, type ReactNode } from 'react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'

interface ConfirmSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  confirmLabel: string
  cancelLabel: string
  onConfirm: () => void
  /** While the action runs: the sheet cannot be dismissed and the confirm button shows busyLabel. */
  busy?: boolean
  busyLabel?: string
  /** Why the action failed. The sheet stays open so the member can try again or back out. */
  error?: string
  /** Where focus goes on close; preventDefault keeps it from returning to a control that is gone. */
  onCloseAutoFocus?: (event: Event) => void
  testId?: string
  confirmTestId?: string
  cancelTestId?: string
  errorTestId?: string
}

/** A bottom sheet that asks before something that can't be undone. The safe choice is the quieter one. */
export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  busy = false,
  busyLabel,
  error,
  onCloseAutoFocus,
  testId,
  confirmTestId,
  cancelTestId,
  errorTestId,
}: ConfirmSheetProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  return (
    <Drawer open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DrawerContent
        ref={contentRef}
        className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background"
        onOpenAutoFocus={(event) => {
          const heading = contentRef.current?.querySelector<HTMLElement>('[data-sheet-title]')
          if (!heading) return
          event.preventDefault()
          heading.focus({ preventScroll: true })
        }}
        onCloseAutoFocus={onCloseAutoFocus}
        data-testid={testId}
      >
        <div className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <DrawerTitle
            tabIndex={-1}
            data-sheet-title=""
            className="text-2xl font-semibold tracking-[-0.02em] text-foreground focus:outline-none"
          >
            {title}
          </DrawerTitle>
          <DrawerDescription className="mt-2 text-base leading-relaxed text-muted-foreground">
            {description}
          </DrawerDescription>
          {error && (
            <p
              role="alert"
              className="mt-4 border-l-2 border-destructive pl-4 text-[0.9375rem] font-medium leading-snug text-foreground"
              data-testid={errorTestId}
            >
              {error}
            </p>
          )}
          <div className="mt-6 space-y-2">
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className="flex min-h-12 w-full items-center justify-center rounded-full bg-destructive px-6 text-base font-semibold text-destructive-foreground transition-[opacity,transform] duration-150 active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              data-testid={confirmTestId}
            >
              {busy && busyLabel ? busyLabel : confirmLabel}
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={busy}
              className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid={cancelTestId}
            >
              {cancelLabel}
            </button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
