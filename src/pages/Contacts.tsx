import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { RowButton, RowGlyph, Section } from '@/components/ui/section'
import { ContactCard } from '@/components/contacts/ContactCard'
import { ContactFormDialog, emptyContactForm, type ContactFormState } from '@/components/contacts/ContactFormDialog'
import type { FellowshipContact } from '@/store/types'

export default function Contacts() {
  const getContacts = useRecoveryStore((s) => s.getContacts)
  const fellowshipContacts = useRecoveryStore((s) => s.fellowshipContacts)
  const addContact = useRecoveryStore((s) => s.addContact)
  const updateContact = useRecoveryStore((s) => s.updateContact)
  const deleteContact = useRecoveryStore((s) => s.deleteContact)
  const [formOpen, setFormOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editingContact, setEditingContact] = useState<FellowshipContact | null>(null)
  const [form, setForm] = useState<ContactFormState>(() => emptyContactForm())
  const { toast } = useToast()

  // fellowshipContacts is the dependency so the list refreshes when the store changes.
  const contacts = useMemo(() => getContacts(), [getContacts, fellowshipContacts])
  const emergencyContacts = contacts.filter((c) => c.isEmergencyContact)
  const otherContacts = contacts.filter((c) => !c.isEmergencyContact)

  const openForm = (contact?: FellowshipContact) => {
    if (contact) {
      setEditingContact(contact)
      setForm({
        name: contact.name,
        phone: contact.phone ?? '',
        email: contact.email ?? '',
        relationshipType: contact.relationshipType,
        isEmergencyContact: contact.isEmergencyContact,
        notes: contact.notes ?? '',
      })
    } else {
      setEditingContact(null)
      setForm(emptyContactForm())
    }
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingContact(null)
    setForm(emptyContactForm())
  }

  const handleSave = () => {
    if (!form.name.trim()) {
      toast({ title: 'Name required', description: 'Please enter a contact name', variant: 'destructive' })
      return
    }
    const contact = {
      ...form,
      name: form.name.trim(),
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      notes: form.notes.trim() || undefined,
    }
    if (editingContact) {
      updateContact(editingContact.id, contact)
      toast({ title: 'Contact updated', description: `${contact.name} has been updated` })
    } else {
      addContact(contact)
      toast({ title: 'Contact added', description: `${contact.name} has been added to your contacts` })
    }
    closeForm()
  }

  // Removing goes through the edit sheet, then a confirm: a contact is not something to lose by a stray tap.
  const confirmDelete = () => {
    if (!editingContact) return
    deleteContact(editingContact.id)
    toast({ title: 'Contact removed', description: `${editingContact.name} has been removed` })
    setDeleteOpen(false)
    closeForm()
  }

  const list = (people: FellowshipContact[]) => (
    <ul>
      {people.map((contact) => (
        <li key={contact.id}>
          <ContactCard contact={contact} onEdit={openForm} />
        </li>
      ))}
    </ul>
  )

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-5 flex items-baseline justify-between gap-4">
        <h1 className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Contacts</h1>
        {contacts.length > 0 && (
          <p className="font-mono text-[0.6875rem] tracking-[0.06em] text-muted-foreground">
            {contacts.length} {contacts.length === 1 ? 'person' : 'people'}
          </p>
        )}
      </header>

      {/* The empty list's own test id wraps the same row, so both ids keep working. */}
      <div data-testid={contacts.length === 0 ? 'button-add-first-contact' : undefined}>
        <RowButton
          onClick={() => openForm()}
          testId="button-add-contact"
          leading={
            <RowGlyph strong={contacts.length === 0}>
              <Plus className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
            </RowGlyph>
          }
          title={contacts.length === 0 ? 'Add your first contact' : 'Add someone'}
          detail={contacts.length === 0 ? 'Your sponsor, people from your home group, friends in the fellowship' : undefined}
        />
      </div>

      <div className="mt-6 space-y-7">
        {emergencyContacts.length > 0 && (
          <Section id="contacts-first" label="First to call" meta={emergencyContacts.length}>
            {list(emergencyContacts)}
          </Section>
        )}
        {otherContacts.length > 0 && (
          <Section id="contacts-everyone" label={emergencyContacts.length > 0 ? 'Everyone else' : 'Everyone'} meta={otherContacts.length}>
            {list(otherContacts)}
          </Section>
        )}
      </div>

      <ContactFormDialog
        open={formOpen}
        onOpenChange={(open) => (open ? setFormOpen(true) : closeForm())}
        isEditing={!!editingContact}
        form={form}
        onFormChange={setForm}
        onCancel={closeForm}
        onSave={handleSave}
        onDelete={() => setDeleteOpen(true)}
        deleteTestId={editingContact ? `button-delete-contact-${editingContact.id}` : undefined}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {editingContact?.name ?? 'this contact'}?</AlertDialogTitle>
            <AlertDialogDescription>
              Their number and notes are removed from this phone. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Keep</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} data-testid="button-confirm-delete">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
