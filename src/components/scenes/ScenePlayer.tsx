import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Calendar, Check, ChevronRight, FileText, MessageCircle, Phone, Shield, Wrench } from 'lucide-react'
import { useLocation } from 'wouter'
import { Submit } from '@/components/home/check-in-kit'
import SafetyPlanSheet from '@/components/safety-plan/SafetyPlanSheet'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { OutcomeQuestion } from '@/components/ui/outcome-question'
import { Section } from '@/components/ui/section'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import type { FellowshipContact } from '@/store/types'
import { findSceneTool, toSceneView, type SceneAction, type SceneActionType, type SceneView } from './scene-data'

const LABEL = 'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground'
const ICON = 'h-[1.125rem] w-[1.125rem]'
const TITLE_SELECTOR = '[data-sheet-title]'
const NONE_DONE: string[] = []

/** Dialers accept spaces, but not every one: keep digits and a leading +. */
const dial = (phone: string) => phone.replace(/[^\d+]/g, '')

function StepIcon({ type }: { type: SceneActionType }) {
  switch (type) {
    case 'call':
      return <Phone className={ICON} aria-hidden="true" />
    case 'text':
      return <MessageCircle className={ICON} aria-hidden="true" />
    case 'tool':
      return <Wrench className={ICON} aria-hidden="true" />
    case 'meeting':
      return <Calendar className={ICON} aria-hidden="true" />
    case 'safety-plan':
      return <Shield className={ICON} aria-hidden="true" />
    default:
      return <FileText className={ICON} aria-hidden="true" />
  }
}

interface ScenePlayerProps {
  sceneId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Offers "Change this scene", which closes the player and hands the scene to the editor. */
  onEdit?: (sceneId: string) => void
}

/**
 * A scene, played back in the moment: the member's own note, the steps they set up, and what the moment looks like.
 * Each opening is one use of the scene; steps taken are kept with it, and one optional question follows Done.
 */
export function ScenePlayer({ sceneId, open, onOpenChange, onEdit }: ScenePlayerProps) {
  const contentRef = useRef<HTMLDivElement>(null)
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
        data-testid="scene-player"
      >
        <PlayerBody
          sceneId={sceneId}
          close={() => onOpenChange(false)}
          onEdit={
            onEdit &&
            (() => {
              onOpenChange(false)
              onEdit(sceneId)
            })
          }
        />
      </DrawerContent>
    </Drawer>
  )
}

/** Mounted fresh on each opening, so each opening is recorded once and starts clean. */
function PlayerBody({ sceneId, close, onEdit }: { sceneId: string; close: () => void; onEdit?: () => void }) {
  const reduceMotion = useReduceMotion()
  const storedScene = useRecoveryStore((s) => s.recoveryScenes?.[sceneId])
  const activateScene = useRecoveryStore((s) => s.activateScene)
  const recordSceneOutcome = useRecoveryStore((s) => s.recordSceneOutcome)
  const [view, setView] = useState<'play' | 'outcome'>('play')
  const [usageId, setUsageId] = useState<string | null>(null)
  // Read once per opening: recording the use bumps the scene's count, which should not re-render its steps.
  const [scene] = useState<SceneView | null>(() => (storedScene ? toSceneView(storedScene) : null))

  const openedOntoScene = useRef(Boolean(storedScene))
  const recorded = useRef(false)
  useEffect(() => {
    if (recorded.current || !openedOntoScene.current) return
    recorded.current = true
    setUsageId(activateScene(sceneId, 'manual'))
  }, [activateScene, sceneId])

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

  return (
    <div
      ref={scrollRef}
      className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5"
    >
      <motion.div
        key={view}
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
      >
        {!scene ? (
          <SceneGone close={close} />
        ) : view === 'play' ? (
          <PlayView
            scene={scene}
            usageId={usageId}
            close={close}
            onEdit={onEdit}
            onDone={() => (usageId ? setView('outcome') : close())}
          />
        ) : (
          <OutcomeQuestion
            label={scene.label || 'Scene'}
            description="Only you see this. It shows which steps to keep."
            testPrefix="scene"
            onSave={(outcome, notes) => {
              if (usageId) recordSceneOutcome(usageId, outcome, notes)
              close()
            }}
            onSkip={close}
          />
        )}
      </motion.div>
    </div>
  )
}

function SceneGone({ close }: { close: () => void }) {
  return (
    <div data-testid="scene-player-missing">
      <p className={LABEL}>Scene</p>
      <DrawerTitle
        tabIndex={-1}
        data-sheet-title=""
        className="mt-2 text-2xl font-bold tracking-[-0.02em] text-foreground focus:outline-none"
      >
        This scene is no longer here.
      </DrawerTitle>
      <DrawerDescription className="mt-1 text-base text-muted-foreground">
        It may have been deleted. Your other scenes, and people to call, are on Emergency.
      </DrawerDescription>
      <div className="mt-8">
        <Submit onPress={close} testId="button-scene-close">
          Close
        </Submit>
      </div>
    </div>
  )
}

interface PlayViewProps {
  scene: SceneView
  usageId: string | null
  close: () => void
  onEdit?: () => void
  onDone: () => void
}

function PlayView({ scene, usageId, close, onEdit, onDone }: PlayViewProps) {
  const reduceMotion = useReduceMotion()
  const baseId = useId()
  const [, navigate] = useLocation()
  const [planOpen, setPlanOpen] = useState(false)
  const fellowship = useRecoveryStore((s) => s.fellowshipContacts)
  const completeSceneAction = useRecoveryStore((s) => s.completeSceneAction)
  const done = useRecoveryStore((s) => (usageId ? s.sceneUsages?.[usageId]?.actionsCompleted : undefined)) ?? NONE_DONE

  const steps = scene.actions.filter((action) => action.label.trim()).sort((a, b) => a.order - b.order)
  const message = scene.messageFromSoberMe.trim()
  const hasSigns = scene.triggers.length > 0 || scene.earlyWarningSigns.length > 0

  const mark = (action: SceneAction, isDone = true) => {
    if (usageId) completeSceneAction(usageId, action.id, isDone)
  }
  const leaveFor = (action: SceneAction, route: string) => {
    haptics.light()
    mark(action)
    navigate(route)
    close()
  }

  // Parts arrive one after another when the sheet opens; all at once with reduced motion.
  const present = [Boolean(message), steps.length > 0, hasSigns]
  const reveal = (part: number, children: ReactNode) => {
    const position = present.slice(0, part).filter(Boolean).length
    return (
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: reduceMotion ? 0 : 0.05 + position * 0.05, ease: [0.2, 0, 0, 1] }}
      >
        {children}
      </motion.div>
    )
  }

  return (
    <div data-testid="scene-play">
      <p className={LABEL}>Scene</p>
      <DrawerTitle
        tabIndex={-1}
        data-sheet-title=""
        className="mt-2 text-2xl font-bold tracking-[-0.02em] text-foreground focus:outline-none"
      >
        {scene.label || 'Your scene'}
      </DrawerTitle>
      <DrawerDescription className="mt-1 text-base text-muted-foreground">
        {scene.description?.trim() || 'You set these steps up for this moment. Start with any of them.'}
      </DrawerDescription>

      <div className="mt-7 space-y-7">
        {message &&
          reveal(
            0,
            <figure className="border-l-2 border-foreground pl-4" data-testid="text-scene-message">
              <blockquote className="whitespace-pre-wrap text-xl font-medium leading-snug tracking-[-0.01em] text-foreground">
                {message}
              </blockquote>
              <figcaption className="mt-2 text-sm text-muted-foreground">You, on a steady day</figcaption>
            </figure>,
          )}

        {steps.length > 0 &&
          reveal(
            1,
            <Section id={`${baseId}-steps`} label="Your steps">
              <ol className="space-y-1 pt-1">
                {steps.map((action) => (
                  <li key={action.id}>
                    <SceneStep
                      action={action}
                      contact={action.contactId ? fellowship[action.contactId] : undefined}
                      done={done.includes(action.id)}
                      onReach={() => {
                        haptics.success()
                        mark(action)
                      }}
                      onToggle={() => {
                        const isDone = done.includes(action.id)
                        if (isDone) haptics.light()
                        else haptics.success()
                        mark(action, !isDone)
                      }}
                      onTool={(route) => leaveFor(action, route)}
                      onPlan={() => {
                        haptics.light()
                        mark(action)
                        setPlanOpen(true)
                      }}
                    />
                  </li>
                ))}
              </ol>
            </Section>,
          )}

        {hasSigns &&
          reveal(
            2,
            <Section id={`${baseId}-signs`} label="What it looks like">
              <div className="space-y-4 pt-2">
                {scene.triggers.length > 0 && <Chips title="What sets it off" items={scene.triggers} />}
                {scene.earlyWarningSigns.length > 0 && <Chips title="Early signs" items={scene.earlyWarningSigns} />}
              </div>
            </Section>,
          )}
      </div>

      <div className="mt-8 space-y-2">
        <Submit onPress={onDone} testId="button-scene-done">
          Done
        </Submit>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            data-testid="button-scene-edit"
          >
            Change this scene
          </button>
        )}
      </div>

      <SafetyPlanSheet open={planOpen} onOpenChange={setPlanOpen} activationType="scene" nested />
    </div>
  )
}

function Chips({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {items.map((item, index) => (
          <li key={index} className="rounded-full bg-foreground/[0.06] px-3 py-1.5 text-sm text-foreground">
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

const STEP =
  'flex min-h-16 w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition-[background-color,transform] duration-150 hover:bg-foreground/[0.04] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2'

interface SceneStepProps {
  action: SceneAction
  contact?: FellowshipContact
  done: boolean
  /** A call or a text was started. */
  onReach: () => void
  /** A step with nothing to open: marked done, or not done again. */
  onToggle: () => void
  onTool: (route: string) => void
  onPlan: () => void
}

/**
 * One step. Calls and texts are real links, so the phone opens them; tools and meetings leave the scene; the safety
 * plan opens on top; anything else is a step to mark done in place.
 */
function SceneStep({ action, contact, done, onReach, onToggle, onTool, onPlan }: SceneStepProps) {
  const reduceMotion = useReduceMotion()
  const testId = `button-scene-step-${action.id}`

  const glyph = (
    <span className="flex w-12 shrink-0 items-center" aria-hidden="true">
      <span
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-200',
          done ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-foreground',
        )}
      >
        {done ? (
          <motion.span
            initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 520, damping: 28 }}
            className="flex"
          >
            <Check className="h-4 w-4" strokeWidth={3} />
          </motion.span>
        ) : (
          <StepIcon type={action.type} />
        )}
      </span>
    </span>
  )
  const body = (detail?: string, trailing: ReactNode = null) => (
    <>
      {glyph}
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9375rem] font-semibold leading-snug text-foreground">{action.label}</span>
        {detail && <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{detail}</span>}
      </span>
      {done ? <span className="sr-only">, done</span> : trailing}
    </>
  )
  const chevron = <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />

  if (action.type === 'call' || action.type === 'text') {
    const verb = action.type === 'call' ? 'Call' : 'Text'
    const scheme = action.type === 'call' ? 'tel' : 'sms'
    const fromData = action.data.startsWith(`${scheme}:`) ? action.data.slice(scheme.length + 1) : ''
    const number = contact?.phone || fromData
    if (!number) {
      return (
        <div className={cn(STEP, 'hover:bg-transparent active:scale-100')} data-testid={testId}>
          {body(
            contact
              ? `No number saved for ${contact.name}. Add one in Contacts.`
              : 'No number saved. Change the scene to add one.',
          )}
        </div>
      )
    }
    const who = contact?.name ?? number
    return (
      <a
        href={`${scheme}:${dial(number)}`}
        onClick={onReach}
        className={STEP}
        aria-label={`${action.label}. ${verb} ${who}${done ? ', done' : ''}`}
        data-testid={testId}
      >
        {body(contact ? `${contact.name} · ${number}` : number, chevron)}
      </a>
    )
  }

  // Say where a step goes only when its own words do not already.
  const goesTo = (place: string) =>
    action.label.toLowerCase().includes(place.toLowerCase()) ? undefined : `Opens ${place}`

  if (action.type === 'tool' || action.type === 'meeting') {
    const tool = action.type === 'tool' ? (findSceneTool(action.data) ?? { route: '/emergency', label: 'Tools' }) : null
    return (
      <button
        type="button"
        onClick={() => onTool(tool ? tool.route : '/meetings')}
        className={STEP}
        data-testid={testId}
      >
        {body(goesTo(tool ? tool.label : 'Meetings'), chevron)}
      </button>
    )
  }

  if (action.type === 'safety-plan') {
    return (
      <button type="button" onClick={onPlan} className={STEP} data-testid={testId}>
        {body(goesTo('safety plan') && 'Opens your safety plan', chevron)}
      </button>
    )
  }

  return (
    <button type="button" aria-pressed={done} onClick={onToggle} className={STEP} data-testid={testId}>
      {body(action.data.trim() || undefined)}
    </button>
  )
}
