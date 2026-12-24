import { useId, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Question, Submit } from '@/components/home/check-in-kit'
import { FIELD } from '@/components/ui/field-styles'
import { contactCard, firstName, isDialable } from '@/lib/phone'
import { useRecoveryStore } from '@/store'

interface SwapNumbersSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** After they have scanned it: opens the form for their number. */
  onAddTheirs: () => void
}

/**
 * Trading numbers after a meeting without a napkin. The code is an ordinary contact card any phone camera reads, so the
 * other person needs no app and no signal, and it says nothing about recovery.
 */
export default function SwapNumbersSheet({ open, onOpenChange, onAddTheirs }: SwapNumbersSheetProps) {
  const saved = useRecoveryStore((state) => state.shareCard)
  const profileName = useRecoveryStore((state) => state.profile?.name)
  const setShareCard = useRecoveryStore((state) => state.setShareCard)
  const [editing, setEditing] = useState(!saved)
  const [name, setName] = useState(saved?.name ?? firstName(profileName ?? ''))
  const [phone, setPhone] = useState(saved?.phone ?? '')
  const nameId = useId()
  const phoneId = useId()
  const ready = name.trim() !== '' && isDialable(phone)

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="swap-sheet">
        <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <DrawerTitle className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">
            Swap numbers
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            {editing
              ? 'This becomes a code they point their camera at. Your details stay on this phone.'
              : 'They point their camera at this. It holds only the name and number below, and they need no app.'}
          </DrawerDescription>

          {editing ? (
            <div className="mt-6 space-y-6">
              <div className="space-y-2.5">
                <Question htmlFor={nameId}>Your first name</Question>
                <input id={nameId} value={name} maxLength={40} onChange={(event) => setName(event.target.value)} autoComplete="given-name" className={FIELD} data-testid="input-share-name" />
              </div>
              <div className="space-y-2.5">
                <Question htmlFor={phoneId}>Your number</Question>
                <input id={phoneId} type="tel" inputMode="tel" value={phone} maxLength={24} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" placeholder="0400 000 000" className={FIELD} data-testid="input-share-phone" />
              </div>
              <Submit
                disabled={!ready}
                onPress={() => {
                  setShareCard({ name: name.trim(), phone: phone.trim() })
                  setEditing(false)
                }}
                testId="button-show-code"
              >
                Show my code
              </Submit>
            </div>
          ) : (
            <div className="mt-6 space-y-5 text-center">
              {/* Always dark on white: some cameras cannot read a light-on-dark code. */}
              <div className="mx-auto w-full max-w-[17rem] rounded-3xl bg-white p-5">
                <QRCodeSVG value={contactCard(name, phone)} level="M" className="h-auto w-full" title={`Contact code for ${name}`} data-testid="share-code" />
              </div>
              <p className="text-foreground">
                <span className="block font-serif text-2xl [overflow-wrap:anywhere]">{name}</span>
                <span className="mt-0.5 block font-mono text-base tabular-nums">{phone}</span>
              </p>
              <div className="space-y-2">
                <Submit onPress={onAddTheirs} testId="button-add-theirs">
                  Now add theirs
                </Submit>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                  data-testid="button-edit-share"
                >
                  Change my details
                </button>
              </div>
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
