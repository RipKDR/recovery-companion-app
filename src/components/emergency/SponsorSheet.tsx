import { useId, useRef, useState } from 'react'
import { Submit } from '@/components/home/check-in-kit'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { haptics } from '@/lib/haptics'
import { useRecoveryStore } from '@/store'

const LABEL = 'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground'
const FIELD =
  'h-12 w-full rounded-2xl border-0 bg-foreground/[0.06] px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'
const TEXT_BUTTON =
  'flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

interface SponsorSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** The sponsor's name and number, the two things the call button on Emergency needs. */
export function SponsorSheet({ open, onOpenChange }: SponsorSheetProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        ref={contentRef}
        className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background"
        onOpenAutoFocus={(event) => {
          const title = contentRef.current?.querySelector<HTMLElement>('[data-sheet-title]')
          if (!title) return
          event.preventDefault()
          title.focus({ preventScroll: true })
        }}
        data-testid="dialog-sponsor"
      >
        <SponsorForm close={() => onOpenChange(false)} />
      </DrawerContent>
    </Drawer>
  )
}

/** Mounted fresh on each opening, so it starts from what is saved. */
function SponsorForm({ close }: { close: () => void }) {
  const savedName = useRecoveryStore((s) => s.profile?.sponsorName ?? '')
  const savedPhone = useRecoveryStore((s) => s.profile?.sponsorPhone ?? '')
  const updateProfile = useRecoveryStore((s) => s.updateProfile)
  const [name, setName] = useState(savedName)
  const [phone, setPhone] = useState(savedPhone)
  const nameId = useId()
  const phoneId = useId()
  const hadSponsor = Boolean(savedName.trim() && savedPhone.trim())

  const hasName = Boolean(name.trim())
  const hasPhone = Boolean(phone.trim())
  const blocker =
    hasName && !hasPhone
      ? 'Add their number too, so the call button works.'
      : hasPhone && !hasName
        ? 'Add their name too.'
        : !hasName && !hasPhone && !hadSponsor
          ? 'A first name and a number is all it needs.'
          : null

  const save = () => {
    updateProfile({ sponsorName: name.trim() || undefined, sponsorPhone: phone.trim() || undefined })
    haptics.success()
    close()
  }

  return (
    <div className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
      <p className={LABEL}>Your sponsor</p>
      <DrawerTitle
        tabIndex={-1}
        data-sheet-title=""
        className="mt-2 text-2xl font-bold tracking-[-0.02em] text-foreground focus:outline-none"
      >
        {hadSponsor ? 'Change their details' : 'Add your sponsor'}
      </DrawerTitle>
      <DrawerDescription className="mt-1 text-base text-muted-foreground">
        Saved on this phone, so calling them is one tap from Emergency.
      </DrawerDescription>

      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor={nameId} className="mb-1.5 block text-sm font-medium text-muted-foreground">
            Name
          </label>
          <input
            id={nameId}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="First name is enough"
            autoComplete="off"
            className={FIELD}
            data-testid="input-sponsor-name"
          />
        </div>
        <div>
          <label htmlFor={phoneId} className="mb-1.5 block text-sm font-medium text-muted-foreground">
            Phone
          </label>
          <input
            id={phoneId}
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="0400 000 000"
            autoComplete="off"
            className={FIELD}
            data-testid="input-sponsor-phone"
          />
        </div>
      </div>

      <div className="mt-8 space-y-2">
        <p
          className="min-h-5 text-center text-sm text-muted-foreground"
          aria-live="polite"
          data-testid="text-sponsor-needs"
        >
          {!hasName && !hasPhone && hadSponsor ? 'Saving with both empty takes them off this screen.' : (blocker ?? '')}
        </p>
        <Submit onPress={save} disabled={blocker !== null} testId="button-save">
          Save
        </Submit>
        <button type="button" onClick={close} className={TEXT_BUTTON} data-testid="button-cancel">
          Cancel
        </button>
      </div>
    </div>
  )
}
