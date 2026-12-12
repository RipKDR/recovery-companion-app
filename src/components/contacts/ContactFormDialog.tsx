import { useId } from 'react'
import { Trash2 } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Switch } from '@/components/ui/switch'
import { Choice, Question, Submit } from '@/components/home/check-in-kit'

export interface ContactFormState {
  name: string
  phone: string
  email: string
  relationshipType: string
  isEmergencyContact: boolean
  notes: string
}

export const emptyContactForm = (): ContactFormState => ({
  name: '',
  phone: '',
  email: '',
  relationshipType: 'friend',
  isEmergencyContact: false,
  notes: '',
})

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
  /** Editing only: removing the contact (the page asks to confirm). */
  onDelete?: () => void
  deleteTestId?: string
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
}: ContactFormDialogProps) {
  const nameId = useId()
  const phoneId = useId()
  const emailId = useId()
  const notesId = useId()
  const emergencyId = useId()
  const relationshipLabelId = useId()

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background">
        <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            {isEditing ? 'Edit contact' : 'New contact'}
          </p>
          <DrawerTitle className="mt-1 text-2xl font-bold tracking-[-0.02em] text-foreground">
            {isEditing ? form.name || 'Contact' : 'Add someone'}
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            {isEditing ? 'Change their details.' : 'Someone you can call when it gets hard.'}
          </DrawerDescription>

          <div className="mt-6 space-y-6">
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
                value={form.phone}
                onChange={(event) => onFormChange({ ...form, phone: event.target.value })}
                placeholder="0400 000 000"
                className={FIELD}
                data-testid="input-contact-phone"
              />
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
                <span className="mt-0.5 block text-sm text-muted-foreground">Shown at the top of your contacts</span>
              </label>
              <Switch
                id={emergencyId}
                checked={form.isEmergencyContact}
                onCheckedChange={(checked) => onFormChange({ ...form, isEmergencyContact: checked })}
                data-testid="switch-emergency-contact"
              />
            </div>

            <div className="space-y-2 pt-1">
              <Submit onPress={onSave} disabled={!form.name.trim()} testId="button-save-contact">
                {isEditing ? 'Save changes' : 'Add contact'}
              </Submit>
              <button
                type="button"
                onClick={onCancel}
                className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="button-cancel-contact"
              >
                Cancel
              </button>
              {isEditing && onDelete && (
                <button
                  type="button"
                  onClick={onDelete}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-[0.9375rem] font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-testid={deleteTestId}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Remove from contacts
                </button>
              )}
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
