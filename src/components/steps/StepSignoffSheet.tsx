import { useState } from 'react'
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import type { StepSignoff } from '@/store/types'
import { hasSignoff, todayLocalISO } from './signoff'

interface StepSignoffSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  stepNumber: number
  signoff?: StepSignoff
  onSave: (signoff: StepSignoff) => void
  onRemove: () => void
}

/** Through a step with a sponsor: their first name and the day. */
export function StepSignoffSheet({ open, onOpenChange, stepNumber, signoff, onSave, onRemove }: StepSignoffSheetProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[88dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="step-signoff-sheet">
        <div className="min-h-0 overflow-y-auto overscroll-contain px-[min(1.5rem,7.5vw)] pt-2 [overflow-wrap:anywhere]" data-vaul-no-drag="">
          <DrawerClose className="float-right min-h-11 px-2 text-sm font-semibold">Close</DrawerClose>
          <p className="pt-3 text-[0.8125rem] font-semibold text-muted-foreground">Step {stepNumber}</p>
          <DrawerTitle className="mt-1 font-serif text-[1.75rem] font-medium leading-[1.15] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">
            Through with your sponsor
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-base leading-relaxed text-muted-foreground">
            Mark this step finished after you go through it together. These details stay out of sponsor links.
          </DrawerDescription>
          <SignoffForm signoff={signoff} onSave={onSave} onRemove={onRemove} onOpenChange={onOpenChange} />
        </div>
      </DrawerContent>
    </Drawer>
  )
}

function SignoffForm({ signoff, onSave, onRemove, onOpenChange }: Omit<StepSignoffSheetProps, 'open' | 'stepNumber'>) {
  const [name, setName] = useState(signoff?.name ?? '')
  const [dateISO, setDateISO] = useState(() => signoff?.dateISO ?? todayLocalISO())
  const draft: StepSignoff = { name: name.trim(), dateISO }
  const valid = hasSignoff(draft)

  return (
    <form
      className="mt-4 space-y-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
      onSubmit={(event) => {
        event.preventDefault()
        if (!valid) return
        onSave(draft)
        onOpenChange(false)
      }}
    >
      <label className="block">
        <span className="text-[0.8125rem] font-semibold text-muted-foreground">Sponsor's first name</span>
        <input
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoComplete="off"
          autoCapitalize="words"
          placeholder="First name"
          className="mt-1 flex min-h-12 w-full rounded-2xl border-0 bg-foreground/[0.06] px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
          data-testid="signoff-name"
        />
      </label>
      <label className="block">
        <span className="text-[0.8125rem] font-semibold text-muted-foreground">Date you went through it</span>
        <input
          type="date"
          value={dateISO}
          onChange={(event) => setDateISO(event.target.value)}
          max="9999-12-31"
          className="mt-1 flex min-h-12 w-full rounded-2xl border-0 bg-foreground/[0.06] px-[min(1rem,5vw)] text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
          data-testid="signoff-date"
        />
      </label>
      <button
        type="submit"
        disabled={!valid}
        className="flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-6 text-base font-semibold text-background transition-opacity disabled:opacity-35"
        data-testid="button-save-signoff"
      >
        Save
      </button>
      {signoff && (
        <button
          type="button"
          onClick={() => {
            onRemove()
            onOpenChange(false)
          }}
          className="flex min-h-12 w-full items-center justify-center rounded-full bg-foreground/[0.07] px-6 text-[0.9375rem] font-semibold text-foreground"
          data-testid="button-remove-signoff"
        >
          Remove this mark
        </button>
      )}
    </form>
  )
}
