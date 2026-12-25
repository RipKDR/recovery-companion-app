import type { ReactNode } from 'react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Submit } from '@/components/home/check-in-kit'
import { cn } from '@/lib/utils'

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
  /** Long editors keep their action above the safe area instead of at the end of the form. */
  pinActions?: boolean
  className?: string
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
  pinActions = false,
  className,
}: FormSheetProps) {
  const heading = (
    <>
      <p className="text-[0.8125rem] font-semibold text-muted-foreground">{eyebrow}</p>
      <DrawerTitle className="rc-form-sheet-title mt-1 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">{title}</DrawerTitle>
      <DrawerDescription className="rc-cover-description mt-1 text-base text-muted-foreground">{description}</DrawerDescription>
    </>
  )
  const actions = (
    <div className="rc-form-sheet-actions space-y-2 pt-1">
      <Submit onPress={onSubmit} disabled={submitDisabled} testId={submitTestId}>
        {submitLabel}
      </Submit>
      <button
        type="button"
        onClick={() => onOpenChange(false)}
        className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        data-testid={cancelTestId}
      >
        Cancel
      </button>
    </div>
  )

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className={cn('max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background', pinActions && 'h-[94dvh] overflow-hidden', className)}>
        {pinActions ? (
          <>
            <div className="rc-form-sheet-heading shrink-0 px-6 pt-5">{heading}</div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6" data-vaul-no-drag="">
              <div className="mt-5 pb-6">{children}</div>
            </div>
            <div className="shrink-0 border-t border-border/70 bg-background px-6 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2">
              {actions}
            </div>
          </>
        ) : (
          <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
            {heading}
            <div className="mt-6 space-y-6">
              {children}
              {actions}
            </div>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  )
}

/** A problem with what was entered, read out as soon as it appears. */
export function FieldProblem({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="text-sm text-destructive" role="alert">
      {children}
    </p>
  )
}
