import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Phone, Plus, X } from 'lucide-react'
import { DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Choice, Submit } from '@/components/home/check-in-kit'
import { RowButton, RowGlyph } from '@/components/ui/section'
import { useReduceMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import type { SafetyPlan } from '@/store/types'
import { getCrisisResources, regionFromTimezone, type CrisisResource, type Region } from './crisis-resources'
import {
  RELATIONSHIPS,
  readActions,
  readContacts,
  readCrisisResources,
  samePhone,
  formatLineNumber,
} from './plan-fields'

const TOTAL_STEPS = 5
const MAX_ITEMS = 3
const MIN_MESSAGE = 20

const LABEL = 'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground'
const FIELD =
  'h-12 w-full rounded-2xl border-0 bg-foreground/[0.06] px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'
const AREA =
  'block w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base leading-relaxed text-foreground [field-sizing:content] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'
const QUIET =
  'flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground/[0.07] px-5 text-[0.9375rem] font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.11] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const TEXT_BUTTON =
  'flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const REMOVE =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

const REGION_NAMES: Record<Region, string> = {
  AU: 'Australia',
  NZ: 'New Zealand',
  UK: 'the UK',
  IE: 'Ireland',
  EU: 'Europe',
  US: 'the US',
}

interface ActionIdea {
  label: string
  type: string
}

/** Things people often try first. Tapping one adds it; the member can reword it after. */
const ACTION_IDEAS: ActionIdea[] = [
  { label: 'Ride it out for five minutes', type: 'tool' },
  { label: 'Call my sponsor', type: 'call' },
  { label: 'Go to a meeting', type: 'meeting' },
  { label: 'Go for a walk', type: 'custom' },
  { label: 'Have a shower', type: 'custom' },
  { label: 'Eat something', type: 'custom' },
]

// type aliases (not interfaces) so they fit the store's index-signature field types
type DraftContact = {
  id: string
  name: string
  phone: string
  relationship: string
  order: number
}

type DraftAction = {
  id: string
  label: string
  type: string
  order: number
}

interface SavedPerson {
  key: string
  name: string
  phone: string
  relationship: string
}

let draftCounter = 0
const draftId = (prefix: string) => `${prefix}-${Date.now()}-${++draftCounter}`

const renumber = <T extends { order: number }>(items: T[]): T[] =>
  items.map((item, index) => ({ ...item, order: index + 1 }))

function fellowshipRelationship(type: string): string {
  if (type === 'sponsor') return 'sponsor'
  if (type === 'sponsee' || type === 'friend' || type === 'home-group') return 'recovery-friend'
  return 'other'
}

export interface SafetyPlanBuilderProps {
  /** The saved plan, when changing it. Leave it out to make a new one. */
  existing?: SafetyPlan
  onSaved: () => void
  onCancel: () => void
}

/**
 * Five short steps on the plan's sheet: people, reasons, things to try first, a note from a steady day, crisis lines.
 * Each step says what it needs before Next works, and Back never loses what was typed.
 */
export default function SafetyPlanBuilder({ existing, onSaved, onCancel }: SafetyPlanBuilderProps) {
  const reduceMotion = useReduceMotion()
  const [step, setStep] = useState(1)
  const [direction, setDirection] = useState(1)
  const timezone = useRecoveryStore((s) => s.profile?.timezone)
  const sponsorName = useRecoveryStore((s) => s.profile?.sponsorName)
  const sponsorPhone = useRecoveryStore((s) => s.profile?.sponsorPhone)
  const fellowship = useRecoveryStore((s) => s.fellowshipContacts)
  const createSafetyPlan = useRecoveryStore((s) => s.createSafetyPlan)
  const updateSafetyPlan = useRecoveryStore((s) => s.updateSafetyPlan)

  const region = regionFromTimezone(timezone)
  const resources = useMemo<CrisisResource[]>(() => {
    const regional = getCrisisResources(region)
    if (!existing) return regional
    // Lines saved from another region stay listed, so changing the plan never drops one silently.
    const elsewhere = readCrisisResources(existing).filter((saved) => !regional.some((line) => line.id === saved.id))
    return [...regional, ...elsewhere]
  }, [region, existing])

  const [contacts, setContacts] = useState<DraftContact[]>(() =>
    existing
      ? readContacts(existing).map((contact, index) => ({
          id: contact.id,
          name: contact.name,
          phone: contact.phone ?? '',
          relationship: contact.relationship || 'other',
          order: index + 1,
        }))
      : [],
  )
  const [reasons, setReasons] = useState<string[]>(() =>
    existing?.reasonsNotToUse?.length ? existing.reasonsNotToUse.slice(0, MAX_ITEMS) : [''],
  )
  const [actions, setActions] = useState<DraftAction[]>(() =>
    existing
      ? readActions(existing).map((action, index) => ({
          ...action,
          type: action.type || 'custom',
          order: index + 1,
        }))
      : [],
  )
  const [message, setMessage] = useState(existing?.messageFromSoberMe ?? '')
  const [selectedResourceIds, setSelectedResourceIds] = useState<string[]>(() =>
    existing
      ? readCrisisResources(existing).map((resource) => resource.id)
      : getCrisisResources(region).map((r) => r.id),
  )

  const savedPeople = useMemo<SavedPerson[]>(() => {
    const people: SavedPerson[] = []
    if (sponsorName?.trim() && sponsorPhone?.trim()) {
      people.push({
        key: 'sponsor',
        name: sponsorName.trim(),
        phone: sponsorPhone.trim(),
        relationship: 'sponsor',
      })
    }
    for (const contact of Object.values(fellowship)) {
      if (!contact.phone?.trim()) continue
      if (people.some((person) => samePhone(person.phone, contact.phone ?? ''))) continue
      people.push({
        key: contact.id,
        name: contact.name,
        phone: contact.phone.trim(),
        relationship: fellowshipRelationship(contact.relationshipType),
      })
    }
    return people
  }, [sponsorName, sponsorPhone, fellowship])
  const peopleToOffer = savedPeople
    .filter((person) => !contacts.some((contact) => samePhone(contact.phone, person.phone)))
    .slice(0, 6)

  // Each step starts at its title, for eyes and for screen readers. Not on the first render: the sheet places focus then.
  const headerRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    headerRef.current?.scrollIntoView({
      block: 'start',
      behavior: reduceMotion ? 'auto' : 'smooth',
    })
    titleRef.current?.focus({ preventScroll: true })
  }, [step, reduceMotion])

  const addPerson = (person?: SavedPerson) => {
    if (contacts.length >= MAX_ITEMS) return
    setContacts(
      renumber([
        ...contacts,
        {
          id: draftId('contact'),
          name: person?.name ?? '',
          phone: person?.phone ?? '',
          relationship: person?.relationship ?? (contacts.length === 0 ? 'sponsor' : 'recovery-friend'),
          order: 0,
        },
      ]),
    )
  }
  const updatePerson = (id: string, updates: Partial<DraftContact>) =>
    setContacts(contacts.map((contact) => (contact.id === id ? { ...contact, ...updates } : contact)))
  const removePerson = (id: string) => setContacts(renumber(contacts.filter((contact) => contact.id !== id)))

  const updateReason = (index: number, value: string) =>
    setReasons(reasons.map((reason, i) => (i === index ? value : reason)))
  const removeReason = (index: number) => setReasons(reasons.filter((_, i) => i !== index))

  const hasAction = (label: string) =>
    actions.some((action) => action.label.trim().toLowerCase() === label.toLowerCase())
  const toggleIdea = (idea: ActionIdea) => {
    if (hasAction(idea.label)) {
      setActions(renumber(actions.filter((action) => action.label.trim().toLowerCase() !== idea.label.toLowerCase())))
      return
    }
    if (actions.length >= MAX_ITEMS) return
    setActions(renumber([...actions, { id: draftId('action'), label: idea.label, type: idea.type, order: 0 }]))
  }
  const addOwnAction = () => {
    if (actions.length >= MAX_ITEMS) return
    setActions(renumber([...actions, { id: draftId('action'), label: '', type: 'custom', order: 0 }]))
  }
  const updateAction = (id: string, label: string) =>
    setActions(actions.map((action) => (action.id === id ? { ...action, label } : action)))
  const removeAction = (id: string) => setActions(renumber(actions.filter((action) => action.id !== id)))

  const toggleResource = (id: string) =>
    setSelectedResourceIds((current) => (current.includes(id) ? current.filter((r) => r !== id) : [...current, id]))

  const messageLength = message.trim().length

  /** What the step still needs before Next works, in words; null when it can go on. */
  const blocker = ((): string | null => {
    switch (step) {
      case 1:
        if (contacts.length === 0) return 'Add at least one person to go on.'
        if (contacts.some((c) => !c.name.trim() || !c.phone.trim())) return 'Each person needs a name and a number.'
        return null
      case 2:
        return reasons.some((r) => r.trim()) ? null : 'Write at least one reason to go on.'
      case 3:
        if (actions.length === 0) return 'Add at least one thing to try.'
        if (actions.some((a) => !a.label.trim())) return 'Fill in the empty one, or remove it.'
        return null
      case 4:
        if (messageLength === 0) return 'Write a sentence or two to go on.'
        if (messageLength < MIN_MESSAGE) return 'A little more. A sentence or two is plenty.'
        return null
      default:
        return null
    }
  })()

  const go = (to: number) => {
    setDirection(to > step ? 1 : -1)
    setStep(to)
  }

  const save = () => {
    const plan = {
      contacts: contacts.map((c) => ({
        ...c,
        name: c.name.trim(),
        phone: c.phone.trim(),
      })),
      reasonsNotToUse: reasons.map((r) => r.trim()).filter(Boolean),
      actionsBeforeUsing: renumber(actions.map((a) => ({ ...a, label: a.label.trim() })).filter((a) => a.label)),
      messageFromSoberMe: message.trim(),
      crisisResources: resources.filter((r) => selectedResourceIds.includes(r.id)),
    }
    if (existing) updateSafetyPlan(plan)
    else createSafetyPlan({ ...plan, active: true })
    onSaved()
  }

  const header = STEP_COPY[step - 1]
  const offset = reduceMotion ? 0 : 20

  return (
    <div data-testid="safety-plan-builder">
      <div ref={headerRef} className="scroll-mt-6">
        <p className={LABEL} data-testid="text-safety-plan-step">
          {existing ? 'Changing your plan' : 'Safety plan'} · {step} of {TOTAL_STEPS}
        </p>
        <div className="mt-3 grid grid-cols-5 gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL_STEPS }, (_, index) => (
            <span
              key={index}
              className={cn(
                'h-1 rounded-full transition-colors duration-300',
                index < step ? 'bg-foreground' : 'bg-foreground/[0.1]',
              )}
            />
          ))}
        </div>
        <DrawerTitle
          ref={titleRef}
          tabIndex={-1}
          data-sheet-title=""
          className="mt-5 text-2xl font-bold tracking-[-0.02em] text-foreground focus:outline-none"
        >
          {header.title}
        </DrawerTitle>
        <DrawerDescription className="mt-1 text-base text-muted-foreground">
          {step === 5
            ? `Free and confidential, in ${REGION_NAMES[region]}. Untick any you would rather leave off.`
            : header.description}
        </DrawerDescription>
      </div>

      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <motion.div
          key={step}
          custom={direction}
          initial={{ opacity: 0, x: direction * offset }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -direction * offset }}
          transition={{
            duration: reduceMotion ? 0 : 0.18,
            ease: [0.2, 0, 0, 1],
          }}
          className="mt-6"
        >
          {step === 1 && (
            <PeopleStep
              contacts={contacts}
              peopleToOffer={peopleToOffer}
              onAdd={addPerson}
              onUpdate={updatePerson}
              onRemove={removePerson}
            />
          )}
          {step === 2 && (
            <ReasonsStep
              reasons={reasons}
              onChange={updateReason}
              onAdd={() => reasons.length < MAX_ITEMS && setReasons([...reasons, ''])}
              onRemove={removeReason}
            />
          )}
          {step === 3 && (
            <ActionsStep
              actions={actions}
              hasAction={hasAction}
              onToggleIdea={toggleIdea}
              onAddOwn={addOwnAction}
              onUpdate={updateAction}
              onRemove={removeAction}
            />
          )}
          {step === 4 && <MessageStep message={message} onChange={setMessage} />}
          {step === 5 && (
            <ResourcesStep resources={resources} selectedIds={selectedResourceIds} onToggle={toggleResource} />
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 space-y-2">
        <p
          className="min-h-5 text-center text-sm text-muted-foreground"
          aria-live="polite"
          data-testid="text-safety-plan-needs"
        >
          {blocker ?? ''}
        </p>
        {step < TOTAL_STEPS ? (
          <Submit onPress={() => go(step + 1)} disabled={blocker !== null} testId="button-safety-plan-next">
            Next
          </Submit>
        ) : (
          <Submit onPress={save} testId="button-safety-plan-save">
            {existing ? 'Save changes' : 'Save my plan'}
          </Submit>
        )}
        {step > 1 ? (
          <button
            type="button"
            onClick={() => go(step - 1)}
            className={TEXT_BUTTON}
            data-testid="button-safety-plan-back"
          >
            Back
          </button>
        ) : (
          <button type="button" onClick={onCancel} className={TEXT_BUTTON} data-testid="button-safety-plan-cancel">
            {existing ? 'Keep it as it was' : 'Not now'}
          </button>
        )}
      </div>
    </div>
  )
}

const STEP_COPY: { title: string; description: string }[] = [
  {
    title: 'Who can you call?',
    description: 'Up to three people who will pick up. Your sponsor, someone from your home group, family.',
  },
  {
    title: 'Why do you stay clean?',
    description: 'In your own words. Up to three reasons.',
  },
  {
    title: 'What can you try first?',
    description: 'Things to do before picking up. Pick some or write your own, up to three.',
  },
  {
    title: 'A note for a hard day',
    description: 'Written now, read later. What would you want to hear when it gets hard?',
  },
  { title: 'Lines that answer any time', description: '' },
]

function SmallLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-muted-foreground">
      {children}
    </label>
  )
}

interface PeopleStepProps {
  contacts: DraftContact[]
  peopleToOffer: SavedPerson[]
  onAdd: (person?: SavedPerson) => void
  onUpdate: (id: string, updates: Partial<DraftContact>) => void
  onRemove: (id: string) => void
}

function PeopleStep({ contacts, peopleToOffer, onAdd, onUpdate, onRemove }: PeopleStepProps) {
  const baseId = useId()
  const full = contacts.length >= MAX_ITEMS
  return (
    <div className="space-y-6">
      {!full && peopleToOffer.length > 0 && (
        <div>
          <p className={LABEL} id={`${baseId}-saved`}>
            From your people
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-labelledby={`${baseId}-saved`}>
            {peopleToOffer.map((person) => (
              <button
                key={person.key}
                type="button"
                onClick={() => onAdd(person)}
                aria-label={`Add ${person.name}`}
                className="flex min-h-11 items-center gap-1.5 rounded-full bg-foreground/[0.06] pl-3 pr-4 text-sm font-medium text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.1] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid={`button-plan-person-suggestion-${person.key}`}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {person.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {contacts.length > 0 && (
        <ol className="divide-y divide-border/80 border-y border-border/80">
          {contacts.map((contact, index) => {
            const nameId = `${baseId}-name-${contact.id}`
            const phoneId = `${baseId}-phone-${contact.id}`
            const relationshipId = `${baseId}-relationship-${contact.id}`
            return (
              <li key={contact.id} className="py-4">
                <div className="flex items-center justify-between">
                  <p className={LABEL}>Person {index + 1}</p>
                  <button
                    type="button"
                    onClick={() => onRemove(contact.id)}
                    aria-label={`Remove ${contact.name.trim() || `person ${index + 1}`}`}
                    className={cn(REMOVE, '-mr-2.5')}
                    data-testid={`button-remove-plan-person-${index}`}
                  >
                    <X className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-1 space-y-3">
                  <div>
                    <SmallLabel htmlFor={nameId}>Name</SmallLabel>
                    <input
                      id={nameId}
                      value={contact.name}
                      onChange={(event) => onUpdate(contact.id, { name: event.target.value })}
                      placeholder="First name is enough"
                      autoComplete="off"
                      className={FIELD}
                      data-testid={`input-plan-person-name-${index}`}
                    />
                  </div>
                  <div>
                    <SmallLabel htmlFor={phoneId}>Phone</SmallLabel>
                    <input
                      id={phoneId}
                      type="tel"
                      inputMode="tel"
                      value={contact.phone}
                      onChange={(event) => onUpdate(contact.id, { phone: event.target.value })}
                      placeholder="0400 000 000"
                      autoComplete="off"
                      className={FIELD}
                      data-testid={`input-plan-person-phone-${index}`}
                    />
                  </div>
                  <div>
                    <p id={relationshipId} className="mb-1.5 text-sm font-medium text-muted-foreground">
                      Who are they to you?
                    </p>
                    <div className="flex flex-wrap gap-2" role="group" aria-labelledby={relationshipId}>
                      {RELATIONSHIPS.map((relationship) => (
                        <Choice
                          key={relationship.value}
                          shape="chip"
                          pressed={contact.relationship === relationship.value}
                          onPress={() =>
                            onUpdate(contact.id, {
                              relationship: relationship.value,
                            })
                          }
                          testId={`plan-person-relationship-${index}-${relationship.value}`}
                        >
                          {relationship.label}
                        </Choice>
                      ))}
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {!full && (
        <button type="button" onClick={() => onAdd()} className={QUIET} data-testid="button-add-plan-person">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {contacts.length === 0 ? 'Add someone' : 'Add someone else'}
        </button>
      )}
    </div>
  )
}

interface ReasonsStepProps {
  reasons: string[]
  onChange: (index: number, value: string) => void
  onAdd: () => void
  onRemove: (index: number) => void
}

function ReasonsStep({ reasons, onChange, onAdd, onRemove }: ReasonsStepProps) {
  const baseId = useId()
  return (
    <div className="space-y-5">
      <ol className="space-y-4">
        {reasons.map((reason, index) => (
          <li key={index}>
            <div className="flex items-end justify-between">
              <SmallLabel htmlFor={`${baseId}-${index}`}>Reason {index + 1}</SmallLabel>
              {reasons.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(index)}
                  aria-label={`Remove reason ${index + 1}`}
                  className={cn(REMOVE, '-mr-2.5 -mt-2')}
                  data-testid={`button-remove-plan-reason-${index}`}
                >
                  <X className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                </button>
              )}
            </div>
            <textarea
              id={`${baseId}-${index}`}
              value={reason}
              onChange={(event) => onChange(index, event.target.value)}
              placeholder={index === 0 ? 'The people who trust me again' : 'Another reason'}
              rows={2}
              className={cn(AREA, 'min-h-20')}
              data-testid={`input-plan-reason-${index}`}
            />
          </li>
        ))}
      </ol>
      {reasons.length < MAX_ITEMS && (
        <button type="button" onClick={onAdd} className={QUIET} data-testid="button-add-plan-reason">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add another reason
        </button>
      )}
    </div>
  )
}

interface ActionsStepProps {
  actions: DraftAction[]
  hasAction: (label: string) => boolean
  onToggleIdea: (idea: ActionIdea) => void
  onAddOwn: () => void
  onUpdate: (id: string, label: string) => void
  onRemove: (id: string) => void
}

function ActionsStep({ actions, hasAction, onToggleIdea, onAddOwn, onUpdate, onRemove }: ActionsStepProps) {
  const baseId = useId()
  const full = actions.length >= MAX_ITEMS
  return (
    <div className="space-y-6">
      <div>
        <p className={LABEL} id={`${baseId}-ideas`}>
          Ideas
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-labelledby={`${baseId}-ideas`}>
          {ACTION_IDEAS.map((idea, index) => (
            <Choice
              key={idea.label}
              shape="chip"
              pressed={hasAction(idea.label)}
              onPress={() => onToggleIdea(idea)}
              testId={`button-plan-action-idea-${index}`}
            >
              {idea.label}
            </Choice>
          ))}
        </div>
        {full && <p className="mt-2.5 text-sm text-muted-foreground">Three is the most. Remove one to add another.</p>}
      </div>

      {actions.length > 0 && (
        <ol className="space-y-3">
          {actions.map((action, index) => (
            <li key={action.id}>
              <SmallLabel htmlFor={`${baseId}-${action.id}`}>Try {index + 1}</SmallLabel>
              <div className="flex items-center gap-1">
                <input
                  id={`${baseId}-${action.id}`}
                  value={action.label}
                  onChange={(event) => onUpdate(action.id, event.target.value)}
                  placeholder="Something that works for you"
                  autoComplete="off"
                  className={FIELD}
                  data-testid={`input-plan-action-${index}`}
                />
                <button
                  type="button"
                  onClick={() => onRemove(action.id)}
                  aria-label={`Remove ${action.label.trim() || `thing ${index + 1}`}`}
                  className={cn(REMOVE, '-mr-2.5')}
                  data-testid={`button-remove-plan-action-${index}`}
                >
                  <X className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}

      {!full && (
        <button type="button" onClick={onAddOwn} className={QUIET} data-testid="button-add-plan-action">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Write your own
        </button>
      )}
    </div>
  )
}

function MessageStep({ message, onChange }: { message: string; onChange: (value: string) => void }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        A note for a hard day
      </label>
      <textarea
        id={id}
        value={message}
        onChange={(event) => onChange(event.target.value)}
        placeholder="This feeling passes. You have got through worse. Call someone before you decide anything."
        rows={6}
        className={cn(AREA, 'min-h-44 text-[1.0625rem]')}
        data-testid="input-plan-message"
      />
    </div>
  )
}

interface ResourcesStepProps {
  resources: CrisisResource[]
  selectedIds: string[]
  onToggle: (id: string) => void
}

function ResourcesStep({ resources, selectedIds, onToggle }: ResourcesStepProps) {
  return (
    <ul className="border-y border-border/80">
      {resources.map((resource) => {
        const checked = selectedIds.includes(resource.id)
        const numbers = [
          resource.phone && `Call ${formatLineNumber(resource.phone, resource.region)}`,
          resource.text && `Text ${formatLineNumber(resource.text, resource.region)}`,
        ].filter(Boolean)
        return (
          <li key={resource.id}>
            <RowButton
              role="checkbox"
              aria-checked={checked}
              onClick={() => onToggle(resource.id)}
              testId={`plan-resource-${resource.id}`}
              leading={
                <RowGlyph>
                  <Phone className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                </RowGlyph>
              }
              title={resource.name}
              detail={[resource.description, numbers.join(' · ')].filter(Boolean).join('. ')}
              trailing={
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-150',
                    checked ? 'border-foreground bg-foreground text-background' : 'border-foreground/25',
                  )}
                >
                  {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
              }
            />
          </li>
        )
      })}
    </ul>
  )
}
