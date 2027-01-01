import { useEffect, useId, useRef, useState } from 'react'
import { isDialable } from '@/lib/phone'
import { Mic, Trash2 } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Switch } from '@/components/ui/switch'
import { Choice, Question, Submit } from '@/components/home/check-in-kit'
import type { ContactFormState } from './contact-form'

const RELATIONSHIPS = [
  { value: 'sponsor', label: 'Sponsor' },
  { value: 'sponsee', label: 'Sponsee' },
  { value: 'friend', label: 'Friend' },
  { value: 'home-group', label: 'Home group' },
  { value: 'other', label: 'Other' },
]

const FIELD =
  'h-12 w-full rounded-2xl border-0 bg-foreground/[0.06] px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'

interface ContactFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isEditing: boolean
  form: ContactFormState
  onFormChange: (form: ContactFormState) => void
  onCancel: () => void
  onSave: () => void
  /** Editing only: removes the contact. Called after the sheet's own "Remove?" step. */
  onDelete?: () => void
  deleteTestId?: string
  /** Where focus goes when the sheet closes; preventDefault keeps it from returning to a row that is gone. */
  onCloseAutoFocus?: (event: Event) => void
  /** Editing only: ask this person for their voice on a keytag. */
  onAskVoice?: () => void
}

/** Add or edit a person, on the same bottom sheet as the check-ins. */
export function ContactFormDialog({
  open,
  onOpenChange,
  isEditing,
  form,
  onFormChange,
  onCancel,
  onSave,
  onDelete,
  deleteTestId,
  onCloseAutoFocus,
  onAskVoice,
}: ContactFormDialogProps) {
  // Asked in place, not in a second dialog on top of this one.
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const removeTitleRef = useRef<HTMLParagraphElement>(null)
  const removeButtonRef = useRef<HTMLButtonElement>(null)
  const askedRef = useRef(false)
  // Focus follows the question: onto it when asked, back to Remove from contacts after Keep.
  useEffect(() => {
    if (confirmingDelete) {
      askedRef.current = true
      removeTitleRef.current?.focus()
    } else if (askedRef.current) {
      askedRef.current = false
      removeButtonRef.current?.focus()
    }
  }, [confirmingDelete])
  const nameId = useId()
  const phoneId = useId()
  const invalidPhone = Boolean(form.phone.trim()) && !isDialable(form.phone)
  const emailId = useId()
  const notesId = useId()
  const emergencyId = useId()
  const relationshipLabelId = useId()
  const removeTitleId = useId()

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          askedRef.current = false
          setConfirmingDelete(false)
        }
        onOpenChange(next)
      }}
    >
      <DrawerContent
        className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background"
        onCloseAutoFocus={(event) => {
          askedRef.current = false
          setConfirmingDelete(false)
          onCloseAutoFocus?.(event)
        }}
      >
        <div className="scroll-pb-24 overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <p className="text-[0.8125rem] font-semibold text-muted-foreground">
            {isEditing ? 'Edit contact' : 'New contact'}
          </p>
          <DrawerTitle className="mt-1 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">
            {isEditing ? form.name || 'Contact' : 'Add someone'}
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            {isEditing ? 'Change their details.' : 'Someone you can call when it gets hard.'}
          </DrawerDescription>

          <div className="mt-6 space-y-6">
            {isEditing && onAskVoice && (
              <button
                type="button"
                onClick={onAskVoice}
                disabled={!form.name.trim() || invalidPhone}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground/[0.07] px-5 py-3 text-center text-base font-semibold text-foreground hover:bg-foreground/[0.11] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                data-testid="button-contact-voice"
              >
                <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
                Ask for their voice
              </button>
            )}
            <div className="space-y-2.5">
              <Question htmlFor={nameId}>Name</Question>
              <input
                id={nameId}
                value={form.name}
                onChange={(event) => onFormChange({ ...form, name: event.target.value })}
                placeholder="First name is enough"
                autoComplete="off"
                className={FIELD}
                data-testid="input-contact-name"
              />
            </div>

            <div className="space-y-2.5">
              <Question id={relationshipLabelId}>Who are they to you?</Question>
              <div className="flex flex-wrap gap-2" role="group" aria-labelledby={relationshipLabelId} data-testid="select-relationship-type">
                {RELATIONSHIPS.map((relationship) => (
                  <Choice
                    key={relationship.value}
                    shape="chip"
                    pressed={form.relationshipType === relationship.value}
                    onPress={() => onFormChange({ ...form, relationshipType: relationship.value })}
                    testId={`relationship-${relationship.value}`}
                  >
                    {relationship.label}
                  </Choice>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <Question htmlFor={phoneId}>Phone</Question>
              <input
                id={phoneId}
                type="tel"
                inputMode="tel"
                aria-invalid={invalidPhone}
                aria-describedby={invalidPhone ? `${phoneId}-problem` : undefined}
                value={form.phone}
                onChange={(event) => onFormChange({ ...form, phone: event.target.value })}
                placeholder="0400 000 000"
                className={FIELD}
                data-testid="input-contact-phone"
              />
              {invalidPhone && (
                <p id={`${phoneId}-problem`} className="text-sm text-foreground">
                  Enter 3 to 15 digits, with an optional + at the start. Leave it blank to save without a number.
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              <Question htmlFor={emailId}>Email</Question>
              <input
                id={emailId}
                type="email"
                inputMode="email"
                autoCapitalize="off"
                value={form.email}
                onChange={(event) => onFormChange({ ...form, email: event.target.value })}
                placeholder="Optional"
                className={FIELD}
                data-testid="input-contact-email"
              />
            </div>

            <div className="space-y-2.5">
              <Question htmlFor={notesId}>Notes</Question>
              <textarea
                id={notesId}
                value={form.notes}
                onChange={(event) => onFormChange({ ...form, notes: event.target.value })}
                placeholder="Best time to call, where you met"
                rows={2}
                className="block min-h-20 w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base text-foreground [field-sizing:content] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
                data-testid="textarea-contact-notes"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl bg-foreground/[0.04] px-4 py-3.5">
              <label htmlFor={emergencyId} className="cursor-pointer">
                <span className="block text-[0.9375rem] font-semibold text-foreground">First to call</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">Comes straight after your sponsor, here and in Talk</span>
              </label>
              <Switch
                id={emergencyId}
                checked={form.isEmergencyContact}
                onCheckedChange={(checked) => onFormChange({ ...form, isEmergencyContact: checked })}
                data-testid="switch-emergency-contact"
              />
            </div>

            {/* A direct child of the long form, so it can stick to the foot of the sheet while the fields scroll. */}
            <div className="sticky bottom-[calc(-1.5rem-env(safe-area-inset-bottom))] -mx-6 border-t border-border/80 bg-background px-6 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
              <Submit onPress={onSave} disabled={!form.name.trim() || invalidPhone} testId="button-save-contact">
                {isEditing ? 'Save changes' : 'Add contact'}
              </Submit>
            </div>

            <div className="!mt-0 space-y-2">
              <button
                type="button"
                onClick={onCancel}
                className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="button-cancel-contact"
              >
                Cancel
              </button>
              {isEditing && onDelete && !confirmingDelete && (
                <button
                  ref={removeButtonRef}
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-[0.9375rem] font-medium text-destructive-text transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-testid={deleteTestId}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Remove from contacts
                </button>
              )}
              {isEditing && onDelete && confirmingDelete && (
                <div
                  role="group"
                  aria-labelledby={removeTitleId}
                  className="mt-2 border-l-2 border-destructive pl-4"
                  data-testid="contact-remove-confirm"
                >
                  <p
                    id={removeTitleId}
                    ref={removeTitleRef}
                    tabIndex={-1}
                    className="text-[0.9375rem] font-semibold text-foreground focus:outline-none"
                  >
                    Remove {form.name.trim() || 'this contact'}?
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Their number and notes leave this phone. This can't be undone.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={onDelete}
                      className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-destructive px-5 text-[0.9375rem] font-semibold text-destructive-foreground transition-[opacity,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      data-testid="button-confirm-delete"
                    >
                      Remove
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-foreground/[0.07] px-5 text-[0.9375rem] font-semibold text-foreground transition-colors hover:bg-foreground/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      data-testid="button-cancel-delete"
                    >
                      Keep
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}