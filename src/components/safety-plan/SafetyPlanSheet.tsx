import { useEffect, useId, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Choice, Question, Submit } from '@/components/home/check-in-kit'
import { useReduceMotion } from '@/lib/motion'
import { useRecoveryStore } from '@/store'
import SafetyPlanBuilder from './SafetyPlanBuilder'
import SafetyPlanViewer from './SafetyPlanViewer'

type View = 'plan' | 'build' | 'edit' | 'outcome'

const LABEL = 'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground'
const TEXT_BUTTON =
  'flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/** Each view marks its title with this, so focus can start there. */
const TITLE_SELECTOR = '[data-sheet-title]'

const OUTCOMES = [
  { value: 'helped', label: 'It helped' },
  { value: 'partial', label: 'A little' },
  { value: 'didnt-help', label: 'Not this time' },
]

export interface SafetyPlanSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** How the member got here, kept with the opening: "manual", "jitai", "scene". */
  activationType?: string
  /** After a new plan is saved: called, and the sheet closes, instead of the plan being shown. */
  onSaved?: () => void
}

/**
 * The safety plan, everywhere it opens: Emergency, the risk sheet, a scene, onboarding. Opening it onto a saved plan
 * counts as using the plan, once per opening. With no plan yet, it starts on making one.
 */
export default function SafetyPlanSheet({
  open,
  onOpenChange,
  activationType = 'manual',
  onSaved,
}: SafetyPlanSheetProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        ref={contentRef}
        className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background"
        onOpenAutoFocus={(event) => {
          // Start on the title, so it is read first, rather than on the first button.
          const title = contentRef.current?.querySelector<HTMLElement>(TITLE_SELECTOR)
          if (!title) return
          event.preventDefault()
          title.focus({ preventScroll: true })
        }}
        data-testid="safety-plan-sheet"
      >
        <SheetBody activationType={activationType} onSaved={onSaved} close={() => onOpenChange(false)} />
      </DrawerContent>
    </Drawer>
  )
}

interface SheetBodyProps {
  activationType: string
  onSaved?: () => void
  close: () => void
}

/** Mounted fresh on each opening, so every opening starts clean and is recorded once. */
function SheetBody({ activationType, onSaved, close }: SheetBodyProps) {
  const reduceMotion = useReduceMotion()
  const plan = useRecoveryStore((s) => s.safetyPlan)
  const activateSafetyPlan = useRecoveryStore((s) => s.activateSafetyPlan)
  const recordSafetyPlanOutcome = useRecoveryStore((s) => s.recordSafetyPlanOutcome)
  const [view, setView] = useState<View>(() => (plan ? 'plan' : 'build'))
  const [usageId, setUsageId] = useState<string | null>(null)

  // Opening onto a saved plan is one use of it. Making a plan, then reading it back, is not.
  const openedOntoPlan = useRef(Boolean(plan))
  const recorded = useRef(false)
  useEffect(() => {
    if (recorded.current || !openedOntoPlan.current) return
    recorded.current = true
    setUsageId(activateSafetyPlan(activationType))
  }, [activateSafetyPlan, activationType])

  // A new view starts at its top, with focus on its title.
  const scrollRef = useRef<HTMLDivElement>(null)
  const firstView = useRef(true)
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false
      return
    }
    scrollRef.current?.scrollTo({ top: 0 })
    scrollRef.current?.querySelector<HTMLElement>(TITLE_SELECTOR)?.focus({ preventScroll: true })
  }, [view])

  const shown: View = view === 'plan' && !plan ? 'build' : view

  return (
    <div
      ref={scrollRef}
      className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5"
    >
      <motion.div
        key={shown}
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
      >
        {shown === 'plan' && plan && (
          <SafetyPlanViewer
            plan={plan}
            usageId={usageId}
            onEdit={() => setView('edit')}
            onDone={() => (usageId ? setView('outcome') : close())}
          />
        )}
        {shown === 'build' && (
          <SafetyPlanBuilder
            onSaved={() => {
              if (onSaved) {
                onSaved()
                close()
                return
              }
              setView('plan')
            }}
            onCancel={close}
          />
        )}
        {shown === 'edit' && plan && (
          <SafetyPlanBuilder existing={plan} onSaved={() => setView('plan')} onCancel={() => setView('plan')} />
        )}
        {shown === 'outcome' && (
          <OutcomeView
            onSave={(outcome, notes) => {
              if (usageId) recordSafetyPlanOutcome(usageId, outcome, notes)
              close()
            }}
            onSkip={close}
          />
        )}
      </motion.div>
    </div>
  )
}

interface OutcomeViewProps {
  onSave: (outcome: string, notes?: string) => void
  onSkip: () => void
}

/** One optional question after using the plan. Skipping is as easy as answering. */
function OutcomeView({ onSave, onSkip }: OutcomeViewProps) {
  const [outcome, setOutcome] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const groupId = useId()
  const notesId = useId()

  return (
    <div data-testid="safety-plan-outcome">
      <p className={LABEL}>Safety plan</p>
      <DrawerTitle
        tabIndex={-1}
        data-sheet-title=""
        className="mt-2 text-2xl font-bold tracking-[-0.02em] text-foreground focus:outline-none"
      >
        Did it help?
      </DrawerTitle>
      <DrawerDescription className="mt-1 text-base text-muted-foreground">
        Only you see this. It shows what to keep in the plan.
      </DrawerDescription>

      <p id={groupId} className="sr-only">
        How it went
      </p>
      <div className="mt-6 space-y-2" role="group" aria-labelledby={groupId}>
        {OUTCOMES.map((option) => (
          <Choice
            key={option.value}
            pressed={outcome === option.value}
            onPress={() => setOutcome(option.value)}
            testId={`button-plan-outcome-${option.value}`}
          >
            {option.label}
          </Choice>
        ))}
      </div>

      <div className="mt-6 space-y-2">
        <Question htmlFor={notesId}>What helped, or what was missing?</Question>
        <textarea
          id={notesId}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Optional"
          rows={3}
          className="block min-h-24 w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base text-foreground [field-sizing:content] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
          data-testid="input-plan-outcome-notes"
        />
      </div>

      <div className="mt-8 space-y-2">
        <Submit
          onPress={() => outcome && onSave(outcome, notes.trim() || undefined)}
          disabled={outcome === null}
          testId="button-safety-plan-outcome-save"
        >
          Save
        </Submit>
        <button type="button" onClick={onSkip} className={TEXT_BUTTON} data-testid="button-safety-plan-outcome-skip">
          Skip
        </button>
      </div>
    </div>
  )
}
