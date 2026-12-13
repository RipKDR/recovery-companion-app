import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Drawer, DrawerContent, DrawerNested } from '@/components/ui/drawer'
import { OutcomeQuestion } from '@/components/ui/outcome-question'
import { useReduceMotion } from '@/lib/motion'
import { useRecoveryStore } from '@/store'
import SafetyPlanBuilder from './SafetyPlanBuilder'
import SafetyPlanViewer from './SafetyPlanViewer'

type View = 'plan' | 'build' | 'edit' | 'outcome'

/** Each view marks its title with this, so focus can start there. */
const TITLE_SELECTOR = '[data-sheet-title]'

export interface SafetyPlanSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** How the member got here, kept with the opening: "manual", "jitai", "scene". */
  activationType?: string
  /** After a new plan is saved: called, and the sheet closes, instead of the plan being shown. */
  onSaved?: () => void
  /** Set when opened from inside another drawer, such as a scene; render it inside that drawer's content. */
  nested?: boolean
  /** Once it has closed: call event.preventDefault() to put focus somewhere other than where it was at opening. */
  onCloseAutoFocus?: (event: Event) => void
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
  nested = false,
  onCloseAutoFocus,
}: SafetyPlanSheetProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const content = (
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
      onCloseAutoFocus={onCloseAutoFocus}
      data-testid="safety-plan-sheet"
    >
      <SheetBody activationType={activationType} onSaved={onSaved} close={() => onOpenChange(false)} />
    </DrawerContent>
  )
  return nested ? (
    <DrawerNested open={open} onOpenChange={onOpenChange}>
      {content}
    </DrawerNested>
  ) : (
    <Drawer open={open} onOpenChange={onOpenChange}>
      {content}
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
          <OutcomeQuestion
            label="Safety plan"
            description="Only you see this. It shows what to keep in the plan."
            testPrefix="safety-plan"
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
