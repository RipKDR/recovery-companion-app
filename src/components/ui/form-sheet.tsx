import type { ReactNode } from 'react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Submit } from '@/components/home/check-in-kit'

interface FormSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The small mono label above the title, naming where the sheet came from. */
  eyebrow: string
  title: string
  description: ReactNode
  children: ReactNode
  submitLabel: string
  onSubmit: () => void
  submitDisabled?: boolean
  submitTestId: string
  cancelTestId?: string
}

/** A form in a bottom sheet: what it does, its fields, one primary action and a way out. */
export function FormSheet({
  open,
  onOpenChange,
  eyebrow,
  title,
  description,
  children,
  submitLabel,
  onSubmit,
  submitDisabled,
  submitTestId,
  cancelTestId,
}: FormSheetProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background">
        <div className="min-h-0 overflow-y-auto overscroll-contain px-[min(1.5rem,6vw)] pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <p className="text-[0.8125rem] font-semibold text-muted-foreground">{eyebrow}</p>
          <DrawerTitle className="mt-1 text-balance font-serif text-[min(1.875rem,10vw)] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">{title}</DrawerTitle>
          <DrawerDescription className="mt-2 text-pretty text-base leading-relaxed text-muted-foreground">{description}</DrawerDescription>

          <div className="mt-6 space-y-6">
            {children}

            <div className="space-y-2 pt-1">
              <Submit onPress={onSubmit} disabled={submitDisabled} testId={submitTestId}>
                {submitLabel}
              </Submit>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid={cancelTestId}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

/** A problem with what was entered, read out as soon as it appears. */
export function FieldProblem({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="text-sm text-destructive-text" role="alert">
      {children}
    </p>
  )
}
