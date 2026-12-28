import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { Phone, Plus, QrCode } from 'lucide-react'
import { canReach, inOrder } from '@/lib/people'
import { stopVoiceLinksFor } from '@/lib/voice-link/collect'
import { useRecoveryStore } from '@/store'
import { Lure } from '@/components/garden/Lure'
import { RowButton, RowGlyph, Section } from '@/components/ui/section'
import { useFriends } from '@/components/avatar/useFriends'
import { ContactCard, FeaturedContactCard } from '@/components/contacts/ContactCard'
import { ContactFormDialog } from '@/components/contacts/ContactFormDialog'
import { emptyContactForm, type ContactFormState } from '@/components/contacts/contact-form'
import { TalkCard } from '@/components/contacts/TalkCard'
import { OpenerSheet } from '@/components/contacts/OpenerSheet'
import type { FellowshipContact } from '@/store/types'

const SwapNumbersSheet = lazy(() => import('@/components/contacts/SwapNumbersSheet'))
const AskVoiceSheet = lazy(() => import('@/components/voices/AskVoiceSheet'))

export default function Contacts() {
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const talkContactId = useRecoveryStore((s) => s.settings.talkContactId)
  const [arrangingTalk, setArrangingTalk] = useState(false)
  const fellowshipContacts = useRecoveryStore((s) => s.fellowshipContacts)
  const addContact = useRecoveryStore((s) => s.addContact)
  const updateContact = useRecoveryStore((s) => s.updateContact)
  const deleteContact = useRecoveryStore((s) => s.deleteContact)
  const { lookOfContact } = useFriends()
  const [formOpen, setFormOpen] = useState(false)
  const [editingContact, setEditingContact] = useState<FellowshipContact | null>(null)
  const [form, setForm] = useState<ContactFormState>(() => emptyContactForm())
  const [status, setStatus] = useState('')
  const [texting, setTexting] = useState<{ name: string; phone: string } | null>(null)
  // null until first opened, so the code only loads when it is wanted.
  const [swapping, setSwapping] = useState<boolean | null>(null)
  const addRowRef = useRef<HTMLDivElement>(null)
  const removedRef = useRef(false)
  const [voice, setVoice] = useState<{ contactId: string; open: boolean; n: number } | null>(null)
  const voiceFromForm = useRef(false)
  const askVoice = (contact: FellowshipContact) => setVoice((was) => ({ contactId: contact.id, open: true, n: (was?.n ?? 0) + 1 }))

  // The order Talk uses. Whoever it calls first gets the card at the top; everyone else follows in one list.
  const contacts = useMemo(
    () => inOrder(Object.values(fellowshipContacts).filter((person) => typeof person?.id === 'string' && typeof person.name === 'string'), talkContactId),
    [fellowshipContacts, talkContactId],
  )
  const first = contacts.find(canReach) ?? contacts[0]
  const others = contacts.filter((person) => person.id !== first?.id)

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
    // Save is disabled until there is a name; this only guards a stray submit.
    if (!form.name.trim()) return
    const contact = {
      ...form,
      name: form.name.trim(),
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      notes: form.notes.trim() || undefined,
    }
    if (editingContact) {
      updateContact(editingContact.id, contact)
      setStatus(`Saved changes to ${contact.name}.`)
    } else {
      addContact(contact)
      setStatus(`Added ${contact.name}.`)
    }
    closeForm()
  }

  // Removing goes through the edit sheet, then its own "Remove?" step: a contact is not something to lose by a stray tap.
  const confirmDelete = () => {
    if (!editingContact) return
    deleteContact(editingContact.id)
    // Their link stops working with them. Voices already here stay.
    stopVoiceLinksFor(editingContact.id)
    setStatus(`Removed ${editingContact.name}.`)
    removedRef.current = true
    closeForm()
  }

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="font-serif text-[min(2.5rem,14vw)] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]">Contacts</h1>
        {contacts.length > 0 && (
          <p className="text-[0.8125rem] text-muted-foreground">
            {contacts.length} {contacts.length === 1 ? 'person' : 'people'}
          </p>
        )}
      </header>

      {first && (
        <section aria-label="First to call" className="mb-4">
          <FeaturedContactCard contact={first} look={lookOfContact(first.id)} onEdit={openForm} onText={setTexting} onVoice={discreet ? undefined : askVoice} />
        </section>
      )}

      {/* The empty list's own test id wraps the same row, so both ids keep working. */}
      <div ref={addRowRef} className="plate rows" data-testid={contacts.length === 0 ? 'button-add-first-contact' : undefined}>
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
      <Lure by="people" className="my-4" />
      {!discreet && (
        <div className="plate rows mt-4">
          <RowButton
            onClick={() => setArrangingTalk(true)}
            testId="button-talk-card"
            leading={<RowGlyph><Phone className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" /></RowGlyph>}
            title="My Talk card"
            detail="Choose who comes first and what to say"
          />
          <RowButton
            onClick={() => setSwapping(true)}
            testId="button-swap-numbers"
            leading={
              <RowGlyph>
                <QrCode className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
              </RowGlyph>
            }
            title="Swap numbers"
            detail="Show a code they can scan with their camera"
          />
        </div>
      )}
      {!discreet && <TalkCard contacts={fellowshipContacts} open={arrangingTalk} onOpenChange={setArrangingTalk} />}

      <p className="mt-1 min-h-5 text-sm text-muted-foreground" role="status" data-testid="text-contacts-status">
        {status}
      </p>

      {others.length > 0 && (
        <Section id="contacts-everyone" label="Everyone else" meta={others.length} className="mt-5">
          <ul className="plate rows">
            {others.map((contact) => (
              <li key={contact.id}>
                <ContactCard contact={contact} look={lookOfContact(contact.id)} onEdit={openForm} onText={setTexting} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <OpenerSheet person={texting} onClose={() => setTexting(null)} />
      {!discreet && swapping !== null && (
        <Suspense fallback={null}>
          <SwapNumbersSheet
            open={swapping}
            onOpenChange={setSwapping}
            onAddTheirs={() => {
              setSwapping(false)
              openForm()
            }}
          />
        </Suspense>
      )}

      <ContactFormDialog
        open={formOpen}
        onOpenChange={(open) => (open ? setFormOpen(true) : closeForm())}
        isEditing={!!editingContact}
        form={form}
        onFormChange={setForm}
        onCancel={closeForm}
        onSave={handleSave}
        onDelete={confirmDelete}
        onAskVoice={() => {
          if (!editingContact) return
          const contact = editingContact
          voiceFromForm.current = true
          // Anything just changed in the form is kept, not thrown away by moving on.
          handleSave()
          askVoice(contact)
        }}
        deleteTestId={editingContact ? `button-delete-contact-${editingContact.id}` : undefined}
        onCloseAutoFocus={(event) => {
          // The voice sheet is opening; focus belongs to it.
          if (voiceFromForm.current) {
            event.preventDefault()
            return
          }
          // The removed person's row is gone, so focus goes to Add someone rather than the top of the page.
          if (!removedRef.current) return
          removedRef.current = false
          event.preventDefault()
          addRowRef.current?.querySelector('button')?.focus()
        }}
      />
      {voice && (
        <Suspense fallback={null}>
          <AskVoiceSheet
            key={voice.n}
            open={voice.open}
            onOpenChange={(open) => setVoice((was) => was && { ...was, open })}
            contactId={voice.contactId}
            onCloseAutoFocus={(event) => {
              if (!voiceFromForm.current) return
              voiceFromForm.current = false
              event.preventDefault()
              document.querySelector<HTMLElement>(`[data-testid="button-edit-contact-${voice.contactId}"]`)?.focus()
            }}
          />
        </Suspense>
      )}
    </div>
  )
}