import { useMemo, useState } from 'react'
import { Plus, Star, Users } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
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
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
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
      phone: form.phone || undefined,
      email: form.email || undefined,
      notes: form.notes || undefined,
    }
    if (editingContact) {
      updateContact(editingContact.id, contact)
      toast({ title: 'Contact updated', description: `${form.name} has been updated` })
    } else {
      addContact(contact)
      toast({ title: 'Contact added', description: `${form.name} has been added to your contacts` })
    }
    closeForm()
  }

  const requestDelete = (id: string) => {
    setPendingDeleteId(id)
    setDeleteOpen(true)
  }

  const confirmDelete = () => {
    if (!pendingDeleteId) return
    const contact = contacts.find((c) => c.id === pendingDeleteId)
    deleteContact(pendingDeleteId)
    toast({ title: 'Contact deleted', description: contact ? `${contact.name} has been removed` : 'Contact removed' })
    setPendingDeleteId(null)
    setDeleteOpen(false)
  }

  return (
    <div className="max-w-4xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold text-foreground mb-2">Fellowship Contacts</h1>
        <p className="text-base text-muted-foreground">Keep track of your support network</p>
      </header>

      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="h-4 w-4" />
          <span>
            {contacts.length} contact{contacts.length !== 1 ? 's' : ''}
          </span>
        </div>
        <Button onClick={() => openForm()} data-testid="button-add-contact">
          <Plus className="h-4 w-4 mr-2" />
          Add Contact
        </Button>
      </div>

      <div className="space-y-6">
        {emergencyContacts.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
              <Star className="h-5 w-5 text-primary" />
              Emergency Contacts
            </h2>
            <div className="grid gap-4">
              {emergencyContacts.map((contact) => (
                <ContactCard
                  key={contact.id}
                  contact={contact}
                  className="relative"
                  onEdit={openForm}
                  onDelete={requestDelete}
                />
              ))}
            </div>
          </div>
        )}

        {otherContacts.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-3">All Contacts</h2>
            <div className="grid gap-4">
              {otherContacts.map((contact) => (
                <ContactCard key={contact.id} contact={contact} onEdit={openForm} onDelete={requestDelete} />
              ))}
            </div>
          </div>
        )}

        {contacts.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No contacts yet</h3>
              <p className="text-sm text-muted-foreground mb-4">Add your sponsor, fellowship friends, and support network</p>
              <Button onClick={() => openForm()} data-testid="button-add-first-contact">
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Contact
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      <ContactFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        isEditing={!!editingContact}
        form={form}
        onFormChange={setForm}
        onCancel={closeForm}
        onSave={handleSave}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Contact?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove this contact from your list. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} data-testid="button-confirm-delete">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
