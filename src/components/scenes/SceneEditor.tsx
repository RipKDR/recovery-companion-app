import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type KeyboardEvent,
  type ReactNode,
  type SetStateAction,
} from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus, X } from 'lucide-react'
import { useLocation } from 'wouter'
import { Choice, Submit } from '@/components/home/check-in-kit'
import { samePhone } from '@/components/safety-plan/plan-fields'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import type { FellowshipContact } from '@/store/types'
import {
  SCENE_TOOLS,
  findSceneTool,
  type SceneAction,
  type SceneActionType,
  type SceneDraft,
  type SceneView,
} from './scene-data'

const TOTAL_STEPS = 6
const MAX_STEPS = 3
const MIN_NAME = 3
const MIN_MESSAGE = 10
const TITLE_SELECTOR = '[data-sheet-title]'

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
const ADD_PILL =
  'flex min-h-11 items-center gap-1.5 rounded-full bg-foreground/[0.06] pl-3 pr-4 text-sm font-medium text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.1] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/** Common ones, in plain words. Tapping adds or removes; the member's own words go in the field above. */
const TRIGGER_IDEAS = [
  'Alone at night',
  'Payday',
  'After an argument',
  'Tired and hungry',
  'Bored, nothing on',
  'Passing old places',
  'Stress at work',
  'A celebration',
]
const SIGN_IDEAS = [
  "Can't sit still",
  'Not sleeping',
  'Skipping meals',
  'Dodging calls',
  'Short with people',
  'Missing the old days',
  'Making excuses to be alone',
]

const STEP_TYPES: { value: SceneActionType; label: string }[] = [
  { value: 'call', label: 'Call' },
  { value: 'text', label: 'Text' },
  { value: 'tool', label: 'A tool' },
  { value: 'meeting', label: 'A meeting' },
  { value: 'safety-plan', label: 'Safety plan' },
  { value: 'custom', label: 'Something else' },
]

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]

const STEP_COPY: { title: string; description: string }[] = [
  {
    title: 'Name the scene',
    description: 'One situation you know is risky for you, named so you will recognise it when you are in it.',
  },
  { title: 'What sets it off?', description: 'Places, people, times, feelings. Add as many as fit.' },
  { title: 'How does it start?', description: 'The early signs, in your body or your head, that it is coming.' },
  { title: 'What will you do?', description: 'Up to three steps, in the order you want to take them.' },
  {
    title: 'A note from a steady day',
    description: 'Written now, read in the moment. It is the first thing the scene shows you.',
  },
  {
    title: 'When does it happen?',
    description: 'Optional. At those times the scene shows first when you open your scenes.',
  },
]

// type aliases (not interfaces), so the draft can be compared and copied as plain data
type StepDraft = {
  id: string
  type: SceneActionType
  label: string
  /** Who a call or text goes to: "sponsor", a contact id, or "" for a number typed in. */
  person: string
  phone: string
  tool: string
  details: string
  /** The idea it was added from, so that idea is not offered again. */
  idea?: string
}

type EditorDraft = {
  name: string
  description: string
  triggers: string[]
  signs: string[]
  pendingTrigger: string
  pendingSign: string
  steps: StepDraft[]
  message: string
  days: number[]
  start: string
  end: string
}

type ListKind = 'trigger' | 'sign'

interface PersonOption {
  key: string
  name: string
}

interface StepIdea {
  key: string
  label: string
  changes: Partial<StepDraft>
}

let draftCounter = 0
const draftId = () => `action-${Date.now()}-${++draftCounter}`

const blankStep = (changes: Partial<StepDraft> = {}): StepDraft => ({
  id: draftId(),
  type: 'custom',
  label: '',
  person: '',
  phone: '',
  tool: '',
  details: '',
  ...changes,
})

function emptyDraft(): EditorDraft {
  return {
    name: '',
    description: '',
    triggers: [],
    signs: [],
    pendingTrigger: '',
    pendingSign: '',
    steps: [],
    message: '',
    days: [],
    start: '',
    end: '',
  }
}

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
const isReach = (type: SceneActionType) => type === 'call' || type === 'text'
const isOwnWords = (type: SceneActionType) => type === 'custom' || type === 'reminder'

function fromScene(
  scene: SceneView,
  fellowship: Record<string, FellowshipContact>,
  sponsor: { name?: string; phone?: string },
): EditorDraft {
  const sponsorPhone = sponsor.phone?.trim()
  const steps = [...scene.actions]
    .sort((a, b) => a.order - b.order)
    .map((action): StepDraft => {
      const number = isReach(action.type) ? action.data.replace(/^(tel|sms):/, '') : ''
      const contact = action.contactId ? fellowship[action.contactId] : undefined
      const isSponsor = !contact && Boolean(number) && Boolean(sponsorPhone) && samePhone(number, sponsorPhone ?? '')
      const step: StepDraft = {
        id: action.id,
        type: action.type,
        label: action.label,
        // A contact with no number left can't be called from the scene, so the step asks again.
        person: contact?.phone?.trim() ? contact.id : isSponsor ? 'sponsor' : '',
        phone: contact || isSponsor ? '' : number,
        tool: action.type === 'tool' ? action.data : '',
        details: isOwnWords(action.type) ? action.data : '',
      }
      // Words that were only the suggestion stay a suggestion, so they follow a change of person or tool.
      const personName = contact?.name ?? (isSponsor ? sponsor.name?.trim() || 'my sponsor' : undefined)
      return action.label === suggestedLabel(step, personName) ? { ...step, label: '' } : step
    })
  return {
    ...emptyDraft(),
    name: scene.label,
    description: scene.description ?? '',
    triggers: [...scene.triggers],
    signs: [...scene.earlyWarningSigns],
    steps,
    message: scene.messageFromSoberMe,
    days: scene.timeTriggers?.dayOfWeek ?? [],
    start: scene.timeTriggers?.timeRange?.start ?? '',
    end: scene.timeTriggers?.timeRange?.end ?? '',
  }
}

/** The words a step gets when the member writes none. Empty where only their own words will do. */
function suggestedLabel(step: StepDraft, personName: string | undefined): string {
  switch (step.type) {
    case 'call':
      return personName ? `Call ${personName}` : 'Call someone'
    case 'text':
      return personName ? `Text ${personName}` : 'Text someone'
    case 'tool':
      return findSceneTool(step.tool)?.stepLabel ?? ''
    case 'meeting':
      return 'Find a meeting'
    case 'safety-plan':
      return 'Open my safety plan'
    default:
      return ''
  }
}

function stepProblem(step: StepDraft): string | null {
  if (isReach(step.type) && !step.person && !step.phone.trim()) {
    return `Choose who to ${step.type === 'call' ? 'call' : 'text'}, or type a number.`
  }
  if (step.type === 'tool' && !findSceneTool(step.tool)) return 'Choose a tool for that step.'
  if (isOwnWords(step.type) && !step.label.trim()) return 'Say what you will do in that step.'
  return null
}

export interface SceneEditorProps {
  /** The saved scene, when changing it. Give each change its own key: the editor reads the scene once. */
  scene?: SceneView
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: (sceneId: string) => void
}

/**
 * Six short steps on a sheet: a name, what sets it off, the early signs, what to do, a note, and when it happens.
 * A new scene's draft is kept while the sheet is closed, so a swipe away loses nothing; saving clears it.
 */
export function SceneEditor({ scene, open, onOpenChange, onSaved }: SceneEditorProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const fellowship = useRecoveryStore((s) => s.fellowshipContacts)
  const sponsorName = useRecoveryStore((s) => s.profile?.sponsorName)
  const sponsorPhone = useRecoveryStore((s) => s.profile?.sponsorPhone)
  const [initial] = useState<EditorDraft>(() =>
    scene ? fromScene(scene, fellowship, { name: sponsorName, phone: sponsorPhone }) : emptyDraft(),
  )
  const [draft, setDraft] = useState<EditorDraft>(initial)
  const [step, setStep] = useState(1)

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        ref={contentRef}
        className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background"
        onOpenAutoFocus={(event) => {
          const title = contentRef.current?.querySelector<HTMLElement>(TITLE_SELECTOR)
          if (!title) return
          event.preventDefault()
          title.focus({ preventScroll: true })
        }}
      >
        <EditorBody
          scene={scene}
          draft={draft}
          setDraft={setDraft}
          step={step}
          setStep={setStep}
          resumable={!scene && JSON.stringify(draft) !== JSON.stringify(initial)}
          onStartOver={() => {
            setDraft(emptyDraft())
            setStep(1)
          }}
          onSaved={(sceneId) => {
            setDraft(scene ? initial : emptyDraft())
            setStep(1)
            onOpenChange(false)
            onSaved?.(sceneId)
          }}
          close={() => onOpenChange(false)}
        />
      </DrawerContent>
    </Drawer>
  )
}

interface EditorBodyProps {
  scene?: SceneView
  draft: EditorDraft
  setDraft: Dispatch<SetStateAction<EditorDraft>>
  step: number
  setStep: (step: number) => void
  /** True when there is an unsaved new scene from an earlier opening. */
  resumable: boolean
  onStartOver: () => void
  onSaved: (sceneId: string) => void
  close: () => void
}

/** Mounted fresh on each opening; the draft itself lives a level up. */
function EditorBody({
  scene,
  draft,
  setDraft,
  step,
  setStep,
  resumable,
  onStartOver,
  onSaved,
  close,
}: EditorBodyProps) {
  const reduceMotion = useReduceMotion()
  const [, navigate] = useLocation()
  const [direction, setDirection] = useState(1)
  const [resumed, setResumed] = useState(resumable)
  const fellowship = useRecoveryStore((s) => s.fellowshipContacts)
  const sponsorName = useRecoveryStore((s) => s.profile?.sponsorName?.trim())
  const sponsorPhone = useRecoveryStore((s) => s.profile?.sponsorPhone?.trim())
  const createRecoveryScene = useRecoveryStore((s) => s.createRecoveryScene)
  const updateRecoveryScene = useRecoveryStore((s) => s.updateRecoveryScene)

  const update = (changes: Partial<EditorDraft>) => setDraft((current) => ({ ...current, ...changes }))

  // People a call or text can go to: the sponsor, then saved contacts with a number, without the sponsor twice.
  const people = useMemo<PersonOption[]>(() => {
    const options: PersonOption[] = []
    if (sponsorPhone) options.push({ key: 'sponsor', name: sponsorName || 'My sponsor' })
    const contacts = Object.values(fellowship)
      .filter((contact) => contact.phone?.trim())
      .filter((contact) => !sponsorPhone || !samePhone(contact.phone ?? '', sponsorPhone))
      .sort((a, b) => a.name.localeCompare(b.name))
    for (const contact of contacts) options.push({ key: contact.id, name: contact.name })
    return options
  }, [fellowship, sponsorName, sponsorPhone])

  const nameFor = (person: string): string | undefined => {
    if (person === 'sponsor') return sponsorName || 'my sponsor'
    return person ? fellowship[person]?.name : undefined
  }

  const ideas = useMemo<StepIdea[]>(() => {
    const list: StepIdea[] = []
    if (sponsorPhone) {
      list.push({
        key: 'call-sponsor',
        label: `Call ${sponsorName || 'my sponsor'}`,
        changes: { type: 'call', person: 'sponsor' },
      })
    }
    list.push(
      { key: 'breathing', label: 'Slow my breathing', changes: { type: 'tool', tool: 'breathing' } },
      { key: 'meeting', label: 'Find a meeting', changes: { type: 'meeting' } },
      { key: 'safety-plan', label: 'Open my safety plan', changes: { type: 'safety-plan' } },
      { key: 'leave', label: 'Leave where I am', changes: { type: 'custom', label: 'Leave where I am' } },
    )
    return list
  }, [sponsorName, sponsorPhone])

  // Each step starts at its title, for eyes and for screen readers. Not on the first render: the sheet places focus then.
  const headerRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    headerRef.current?.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' })
    titleRef.current?.focus({ preventScroll: true })
  }, [step, reduceMotion])

  const addToList = (kind: ListKind, value: string) => {
    const text = value.trim()
    setDraft((current) => {
      const list = kind === 'trigger' ? current.triggers : current.signs
      const next = !text || list.some((item) => sameText(item, text)) ? list : [...list, text]
      return kind === 'trigger'
        ? { ...current, triggers: next, pendingTrigger: '' }
        : { ...current, signs: next, pendingSign: '' }
    })
  }
  const toggleIdea = (kind: ListKind, idea: string) =>
    setDraft((current) => {
      const list = kind === 'trigger' ? current.triggers : current.signs
      const next = list.some((item) => sameText(item, idea))
        ? list.filter((item) => !sameText(item, idea))
        : [...list, idea]
      return kind === 'trigger' ? { ...current, triggers: next } : { ...current, signs: next }
    })
  const removeFromList = (kind: ListKind, index: number) =>
    setDraft((current) =>
      kind === 'trigger'
        ? { ...current, triggers: current.triggers.filter((_, i) => i !== index) }
        : { ...current, signs: current.signs.filter((_, i) => i !== index) },
    )

  const addStep = (changes?: Partial<StepDraft>) =>
    setDraft((current) =>
      current.steps.length >= MAX_STEPS ? current : { ...current, steps: [...current.steps, blankStep(changes)] },
    )
  const updateStep = (id: string, changes: Partial<StepDraft>) =>
    setDraft((current) => ({
      ...current,
      steps: current.steps.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    }))
  const removeStep = (id: string) =>
    setDraft((current) => ({ ...current, steps: current.steps.filter((item) => item.id !== id) }))

  const nameLength = draft.name.trim().length
  const messageLength = draft.message.trim().length

  /** What the step still needs before Next works, in words; null when it can go on. */
  const blocker = ((): string | null => {
    switch (step) {
      case 1:
        if (nameLength === 0) return 'Give it a name to go on.'
        if (nameLength < MIN_NAME) return 'A few more letters.'
        return null
      case 2:
        return draft.triggers.length > 0 || draft.pendingTrigger.trim() ? null : 'Add at least one to go on.'
      case 3:
        return draft.signs.length > 0 || draft.pendingSign.trim() ? null : 'Add at least one to go on.'
      case 4:
        if (draft.steps.length === 0) return 'Add at least one step to go on.'
        return draft.steps.map(stepProblem).find((problem) => problem !== null) ?? null
      case 5:
        if (messageLength === 0) return 'Write a sentence or two to go on.'
        if (messageLength < MIN_MESSAGE) return 'A little more. A sentence or two is plenty.'
        return null
      case 6:
        return Boolean(draft.start) !== Boolean(draft.end) ? 'Add both times, or clear them.' : null
      default:
        return null
    }
  })()

  const go = (to: number) => {
    // Words typed but not added yet still count: Next adds them.
    if (step === 2 && to > step) addToList('trigger', draft.pendingTrigger)
    if (step === 3 && to > step) addToList('sign', draft.pendingSign)
    setDirection(to > step ? 1 : -1)
    setStep(to)
  }

  const startOver = () => {
    onStartOver()
    setResumed(false)
    titleRef.current?.focus({ preventScroll: true })
  }

  const askFirst = () => {
    const name = draft.name.trim()
    const message = name
      ? `I'm setting up a recovery scene called "${name}". Can you help me think through what sets it off, the early signs, and what I could do?`
      : "I'd like to set up a recovery scene for a situation that's risky for me. Can you help me think it through?"
    try {
      sessionStorage.setItem('copilot_initial_message', message)
    } catch {
      // Storage can be off in private browsing; the AI sponsor then opens without the note.
    }
    close()
    navigate('/ai-sponsor')
  }

  const save = () => {
    const actions: SceneAction[] = draft.steps.map((item, index) => {
      const label = item.label.trim() || suggestedLabel(item, nameFor(item.person))
      const action: SceneAction = { id: item.id, type: item.type, label, data: '', order: index + 1 }
      if (isReach(item.type)) {
        if (item.person && item.person !== 'sponsor') return { ...action, contactId: item.person }
        const number = item.person === 'sponsor' ? (sponsorPhone ?? '') : item.phone.trim()
        return { ...action, data: number ? `${item.type === 'call' ? 'tel' : 'sms'}:${number}` : '' }
      }
      if (item.type === 'tool') return { ...action, data: item.tool }
      if (isOwnWords(item.type)) return { ...action, data: item.details.trim() }
      return action
    })
    const hasTimes = Boolean(draft.start && draft.end)
    const timeTriggers =
      draft.days.length > 0 || hasTimes
        ? {
            dayOfWeek: draft.days.length > 0 ? [...draft.days].sort((a, b) => a - b) : undefined,
            timeRange: hasTimes ? { start: draft.start, end: draft.end } : undefined,
          }
        : undefined
    const name = draft.name.trim()
    const fields: SceneDraft = {
      name,
      label: name,
      description: draft.description.trim() || undefined,
      triggers: draft.triggers,
      earlyWarningSigns: draft.signs,
      actions,
      messageFromSoberMe: draft.message.trim(),
      active: scene?.active ?? true,
      timeTriggers,
    }
    haptics.success()
    if (scene) {
      updateRecoveryScene(scene.id, fields)
      onSaved(scene.id)
    } else {
      onSaved(createRecoveryScene(fields))
    }
  }

  const header = STEP_COPY[step - 1]
  const offset = reduceMotion ? 0 : 20

  return (
    <div
      className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5"
      data-testid="scene-editor"
    >
      <div ref={headerRef} className="scroll-mt-6">
        <p className={LABEL} data-testid="text-scene-editor-step">
          {scene ? 'Changing your scene' : 'New scene'} · {step} of {TOTAL_STEPS}
        </p>
        <div className="mt-3 grid grid-cols-6 gap-1.5" aria-hidden="true">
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
        <DrawerDescription className="mt-1 text-base text-muted-foreground">{header.description}</DrawerDescription>
        {resumed && (
          <p
            className="mt-2 flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground"
            data-testid="text-scene-editor-resumed"
          >
            Picking up where you left off.
            <button
              type="button"
              onClick={startOver}
              className="min-h-11 font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="button-scene-editor-start-over"
            >
              Start over
            </button>
          </p>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <motion.div
          key={step}
          custom={direction}
          initial={{ opacity: 0, x: direction * offset }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -direction * offset }}
          transition={{ duration: reduceMotion ? 0 : 0.18, ease: [0.2, 0, 0, 1] }}
          className="mt-6"
        >
          {step === 1 && (
            <NameStep
              name={draft.name}
              description={draft.description}
              onChange={update}
              onAskFirst={scene ? undefined : askFirst}
            />
          )}
          {step === 2 && (
            <ListStep
              kind="trigger"
              items={draft.triggers}
              ideas={TRIGGER_IDEAS}
              pending={draft.pendingTrigger}
              placeholder="Sunday afternoons"
              onPendingChange={(value) => update({ pendingTrigger: value })}
              onAdd={() => addToList('trigger', draft.pendingTrigger)}
              onToggleIdea={(idea) => toggleIdea('trigger', idea)}
              onRemove={(index) => removeFromList('trigger', index)}
            />
          )}
          {step === 3 && (
            <ListStep
              kind="sign"
              items={draft.signs}
              ideas={SIGN_IDEAS}
              pending={draft.pendingSign}
              placeholder="Tight chest"
              onPendingChange={(value) => update({ pendingSign: value })}
              onAdd={() => addToList('sign', draft.pendingSign)}
              onToggleIdea={(idea) => toggleIdea('sign', idea)}
              onRemove={(index) => removeFromList('sign', index)}
            />
          )}
          {step === 4 && (
            <StepsStep
              steps={draft.steps}
              ideas={ideas.filter((idea) => !draft.steps.some((item) => item.idea === idea.key))}
              people={people}
              nameFor={nameFor}
              onAddIdea={(idea) => addStep({ ...idea.changes, idea: idea.key })}
              onAddOwn={() => addStep()}
              onUpdate={updateStep}
              onRemove={removeStep}
            />
          )}
          {step === 5 && <MessageStep message={draft.message} onChange={(message) => update({ message })} />}
          {step === 6 && <WhenStep days={draft.days} start={draft.start} end={draft.end} onChange={update} />}
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 space-y-2">
        <p
          className="min-h-5 text-center text-sm text-muted-foreground"
          aria-live="polite"
          data-testid="text-scene-editor-needs"
        >
          {blocker ?? ''}
        </p>
        {step < TOTAL_STEPS ? (
          <Submit onPress={() => go(step + 1)} disabled={blocker !== null} testId="button-scene-editor-next">
            Next
          </Submit>
        ) : (
          <Submit onPress={save} disabled={blocker !== null} testId="button-scene-editor-save">
            {scene ? 'Save changes' : 'Save scene'}
          </Submit>
        )}
        {step > 1 ? (
          <button
            type="button"
            onClick={() => go(step - 1)}
            className={TEXT_BUTTON}
            data-testid="button-scene-editor-back"
          >
            Back
          </button>
        ) : (
          <button type="button" onClick={close} className={TEXT_BUTTON} data-testid="button-scene-editor-cancel">
            {scene ? 'Keep it as it was' : 'Not now'}
          </button>
        )}
      </div>
    </div>
  )
}

function SmallLabel({ htmlFor, id, children }: { htmlFor?: string; id?: string; children: ReactNode }) {
  const className = 'mb-1.5 block text-sm font-medium text-muted-foreground'
  return htmlFor ? (
    <label htmlFor={htmlFor} id={id} className={className}>
      {children}
    </label>
  ) : (
    <p id={id} className={className}>
      {children}
    </p>
  )
}

interface NameStepProps {
  name: string
  description: string
  onChange: (changes: Partial<EditorDraft>) => void
  /** Left out when changing a saved scene: leaving would drop the change. */
  onAskFirst?: () => void
}

function NameStep({ name, description, onChange, onAskFirst }: NameStepProps) {
  const baseId = useId()
  return (
    <div className="space-y-5">
      <div>
        <SmallLabel htmlFor={`${baseId}-name`}>Name</SmallLabel>
        <input
          id={`${baseId}-name`}
          value={name}
          onChange={(event) => onChange({ name: event.target.value })}
          placeholder="Home alone after ten"
          autoComplete="off"
          className={FIELD}
          data-testid="input-scene-name"
        />
      </div>
      <div>
        <SmallLabel htmlFor={`${baseId}-description`}>A line about it (optional)</SmallLabel>
        <textarea
          id={`${baseId}-description`}
          value={description}
          onChange={(event) => onChange({ description: event.target.value })}
          placeholder="Friday nights, when the house is empty"
          rows={2}
          className={cn(AREA, 'min-h-20')}
          data-testid="input-scene-description"
        />
      </div>
      {onAskFirst && (
        <button
          type="button"
          onClick={onAskFirst}
          className="min-h-11 text-left text-sm font-medium text-muted-foreground underline decoration-foreground/25 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid="button-scene-ask-ai"
        >
          Not sure where to start? Talk it through with the AI sponsor.
        </button>
      )}
    </div>
  )
}

interface ListStepProps {
  kind: ListKind
  items: string[]
  ideas: string[]
  pending: string
  placeholder: string
  onPendingChange: (value: string) => void
  onAdd: () => void
  onToggleIdea: (idea: string) => void
  onRemove: (index: number) => void
}

/** Words of the member's own, added one at a time, beside a few common ones to tap. */
function ListStep({
  kind,
  items,
  ideas,
  pending,
  placeholder,
  onPendingChange,
  onAdd,
  onToggleIdea,
  onRemove,
}: ListStepProps) {
  const baseId = useId()
  const own = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => !ideas.some((idea) => sameText(idea, item)))
  const noun = kind === 'trigger' ? 'what sets it off' : 'early sign'
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    onAdd()
  }
  return (
    <div className="space-y-6">
      <div>
        <SmallLabel htmlFor={`${baseId}-input`}>In your own words</SmallLabel>
        <div className="flex items-center gap-2">
          <input
            id={`${baseId}-input`}
            value={pending}
            onChange={(event) => onPendingChange(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            autoComplete="off"
            enterKeyHint="done"
            className={FIELD}
            data-testid={`input-scene-${kind}`}
          />
          <button
            type="button"
            onClick={onAdd}
            disabled={!pending.trim()}
            aria-label={`Add ${noun}`}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-[opacity,transform] duration-150 active:scale-95 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            data-testid={`button-add-scene-${kind}`}
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {own.length > 0 && (
        <div>
          <p className={LABEL} id={`${baseId}-own`}>
            Yours
          </p>
          <ul className="mt-2.5 flex flex-wrap gap-2" aria-labelledby={`${baseId}-own`}>
            {own.map(({ item, index }) => (
              <li key={`${index}-${item}`}>
                <button
                  type="button"
                  onClick={() => {
                    haptics.light()
                    onRemove(index)
                  }}
                  aria-label={`Remove ${item}`}
                  className="flex min-h-11 items-center gap-1.5 rounded-full bg-foreground pl-4 pr-3 text-left text-sm font-medium text-background transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2"
                  data-testid={`button-remove-scene-${kind}-${index}`}
                >
                  {item}
                  <X className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <p className={LABEL} id={`${baseId}-ideas`}>
          Ideas
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-labelledby={`${baseId}-ideas`}>
          {ideas.map((idea, index) => (
            <Choice
              key={idea}
              shape="chip"
              pressed={items.some((item) => sameText(item, idea))}
              onPress={() => onToggleIdea(idea)}
              testId={`button-scene-${kind}-idea-${index}`}
            >
              {idea}
            </Choice>
          ))}
        </div>
      </div>
    </div>
  )
}

interface StepsStepProps {
  steps: StepDraft[]
  ideas: StepIdea[]
  people: PersonOption[]
  nameFor: (person: string) => string | undefined
  onAddIdea: (idea: StepIdea) => void
  onAddOwn: () => void
  onUpdate: (id: string, changes: Partial<StepDraft>) => void
  onRemove: (id: string) => void
}

function StepsStep({ steps, ideas, people, nameFor, onAddIdea, onAddOwn, onUpdate, onRemove }: StepsStepProps) {
  const baseId = useId()
  const full = steps.length >= MAX_STEPS
  return (
    <div className="space-y-6">
      {!full && ideas.length > 0 && (
        <div>
          <p className={LABEL} id={`${baseId}-ideas`}>
            Quick to add
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-labelledby={`${baseId}-ideas`}>
            {ideas.map((idea) => (
              <button
                key={idea.key}
                type="button"
                onClick={() => {
                  haptics.light()
                  onAddIdea(idea)
                }}
                aria-label={`Add ${idea.label}`}
                className={ADD_PILL}
                data-testid={`button-scene-step-idea-${idea.key}`}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {idea.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {steps.length > 0 && (
        <ol className="divide-y divide-border/80 border-y border-border/80">
          {steps.map((item, index) => (
            <StepFields
              key={item.id}
              step={item}
              index={index}
              people={people}
              personName={nameFor(item.person)}
              onUpdate={(changes) => onUpdate(item.id, changes)}
              onRemove={() => onRemove(item.id)}
            />
          ))}
        </ol>
      )}

      {full ? (
        <p className="text-sm text-muted-foreground">Three is the most. Remove one to add another.</p>
      ) : (
        <button type="button" onClick={onAddOwn} className={QUIET} data-testid="button-add-scene-step">
          <Plus className="h-4 w-4" aria-hidden="true" />
          {steps.length === 0 ? 'Add a step' : 'Add another step'}
        </button>
      )}
    </div>
  )
}

interface StepFieldsProps {
  step: StepDraft
  index: number
  people: PersonOption[]
  personName?: string
  onUpdate: (changes: Partial<StepDraft>) => void
  onRemove: () => void
}

function StepFields({ step, index, people, personName, onUpdate, onRemove }: StepFieldsProps) {
  const baseId = useId()
  const suggestion = suggestedLabel(step, personName)
  const ownWords = isOwnWords(step.type)
  return (
    <li className="py-4" data-testid={`scene-step-draft-${index}`}>
      <div className="flex items-center justify-between">
        <p className={LABEL}>Step {index + 1}</p>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove step ${index + 1}`}
          className={cn(REMOVE, '-mr-2.5')}
          data-testid={`button-remove-scene-step-${index}`}
        >
          <X className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-1 space-y-4">
        <div>
          <SmallLabel id={`${baseId}-type`}>What kind of step?</SmallLabel>
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby={`${baseId}-type`}>
            {STEP_TYPES.map((option) => (
              <Choice
                key={option.value}
                shape="chip"
                pressed={step.type === option.value || (option.value === 'custom' && step.type === 'reminder')}
                onPress={() => onUpdate({ type: option.value })}
                testId={`scene-step-type-${index}-${option.value}`}
              >
                {option.label}
              </Choice>
            ))}
          </div>
        </div>

        {isReach(step.type) && (
          <div className="space-y-3">
            {people.length > 0 && (
              <div>
                <SmallLabel id={`${baseId}-who`}>Who?</SmallLabel>
                <div className="flex flex-wrap gap-2" role="group" aria-labelledby={`${baseId}-who`}>
                  {people.map((person) => (
                    <Choice
                      key={person.key}
                      shape="chip"
                      pressed={step.person === person.key}
                      onPress={() => onUpdate({ person: step.person === person.key ? '' : person.key })}
                      testId={`scene-step-person-${index}-${person.key}`}
                    >
                      {person.name}
                    </Choice>
                  ))}
                </div>
              </div>
            )}
            <div>
              <SmallLabel htmlFor={`${baseId}-phone`}>
                {people.length > 0 ? 'Or type a number' : 'Their number'}
              </SmallLabel>
              <input
                id={`${baseId}-phone`}
                type="tel"
                inputMode="tel"
                value={step.person ? '' : step.phone}
                onChange={(event) => onUpdate({ person: '', phone: event.target.value })}
                placeholder="0400 000 000"
                autoComplete="off"
                className={FIELD}
                data-testid={`input-scene-step-number-${index}`}
              />
            </div>
          </div>
        )}

        {step.type === 'tool' && (
          <div>
            <SmallLabel id={`${baseId}-tool`}>Which tool?</SmallLabel>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby={`${baseId}-tool`}>
              {SCENE_TOOLS.map((tool) => (
                <Choice
                  key={tool.id}
                  shape="chip"
                  pressed={step.tool === tool.id}
                  onPress={() => onUpdate({ tool: tool.id })}
                  testId={`scene-step-tool-${index}-${tool.id}`}
                >
                  {tool.label}
                </Choice>
              ))}
            </div>
          </div>
        )}

        {step.type === 'meeting' && <p className="text-sm text-muted-foreground">Opens the meetings list.</p>}
        {step.type === 'safety-plan' && (
          <p className="text-sm text-muted-foreground">Opens your safety plan on top of the scene.</p>
        )}

        <div>
          <SmallLabel htmlFor={`${baseId}-label`}>
            {ownWords ? 'What will you do?' : 'In your words (optional)'}
          </SmallLabel>
          <input
            id={`${baseId}-label`}
            value={step.label}
            onChange={(event) => onUpdate({ label: event.target.value })}
            placeholder={ownWords ? 'Make tea and sit outside' : suggestion}
            autoComplete="off"
            className={FIELD}
            data-testid={`input-scene-step-label-${index}`}
          />
        </div>

        {ownWords && (
          <div>
            <SmallLabel htmlFor={`${baseId}-details`}>Anything to remember? (optional)</SmallLabel>
            <input
              id={`${baseId}-details`}
              value={step.details}
              onChange={(event) => onUpdate({ details: event.target.value })}
              placeholder="Ten minutes, phone in my pocket"
              autoComplete="off"
              className={FIELD}
              data-testid={`input-scene-step-details-${index}`}
            />
          </div>
        )}
      </div>
    </li>
  )
}

function MessageStep({ message, onChange }: { message: string; onChange: (value: string) => void }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="sr-only">
        A note from a steady day
      </label>
      <textarea
        id={id}
        value={message}
        onChange={(event) => onChange(event.target.value)}
        placeholder="You have been here before and got through it. Make the call first, then decide."
        rows={6}
        className={cn(AREA, 'min-h-44 text-[1.0625rem]')}
        data-testid="input-scene-message"
      />
    </div>
  )
}

interface WhenStepProps {
  days: number[]
  start: string
  end: string
  onChange: (changes: Partial<EditorDraft>) => void
}

function WhenStep({ days, start, end, onChange }: WhenStepProps) {
  const baseId = useId()
  const overnight = Boolean(start && end && start > end)
  const TIME = cn(FIELD, '[color-scheme:light] dark:[color-scheme:dark]')
  return (
    <div className="space-y-7">
      <div>
        <p className={LABEL} id={`${baseId}-days`}>
          Days
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-labelledby={`${baseId}-days`}>
          {DAY_ORDER.map((day) => (
            <Choice
              key={day}
              shape="chip"
              pressed={days.includes(day)}
              onPress={() =>
                onChange({ days: days.includes(day) ? days.filter((value) => value !== day) : [...days, day] })
              }
              testId={`scene-day-${day}`}
            >
              <span aria-hidden="true">{DAY_NAMES[day].slice(0, 3)}</span>
              <span className="sr-only">{DAY_NAMES[day]}</span>
            </Choice>
          ))}
        </div>
        {days.length === 0 && <p className="mt-2 text-sm text-muted-foreground">No days picked means every day.</p>}
      </div>

      <div>
        <p className={LABEL}>Times</p>
        <div className="mt-2.5 grid grid-cols-2 gap-3">
          <div>
            <SmallLabel htmlFor={`${baseId}-start`}>From</SmallLabel>
            <input
              id={`${baseId}-start`}
              type="time"
              value={start}
              onChange={(event) => onChange({ start: event.target.value })}
              className={TIME}
              data-testid="input-scene-time-start"
            />
          </div>
          <div>
            <SmallLabel htmlFor={`${baseId}-end`}>Until</SmallLabel>
            <input
              id={`${baseId}-end`}
              type="time"
              value={end}
              onChange={(event) => onChange({ end: event.target.value })}
              className={TIME}
              data-testid="input-scene-time-end"
            />
          </div>
        </div>
        <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
          {overnight ? 'Runs past midnight, into the next morning.' : 'Late nights work too, like 10 pm until 2 am.'}
        </p>
        {(start || end) && (
          <button
            type="button"
            onClick={() => onChange({ start: '', end: '' })}
            className={cn(TEXT_BUTTON, 'mt-2')}
            data-testid="button-scene-any-time"
          >
            Any time of day
          </button>
        )}
      </div>
    </div>
  )
}

export default SceneEditor
