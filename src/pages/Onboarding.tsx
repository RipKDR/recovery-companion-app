import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, BookMarked, BookOpen, CloudOff, House, Lock, MessageCircle, Phone } from 'lucide-react'
import { useLocation } from 'wouter'
import { crisisLinesFor, emergencyLineFor, naHelplineFor } from '@/components/emergency/emergency-content'
import { deviceRegion } from '@/components/safety-plan/crisis-resources'
import { Choice, Question } from '@/components/home/check-in-kit'
import SafetyPlanSheet from '@/components/safety-plan/SafetyPlanSheet'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { RowAnchor, RowGlyph } from '@/components/ui/section'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { buildCleanDateISO, detectTimezone, formatDateTime, getCleanDays, getTodayDateKey } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import type { Profile } from '@/store/types'

const TOTAL_STEPS = 4

const LABEL = 'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground'
const FIELD =
  'h-12 w-full min-w-0 rounded-2xl border-0 bg-foreground/[0.06] px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring aria-[invalid=true]:outline-2 aria-[invalid=true]:outline-destructive'
const AREA =
  'block min-h-28 w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base leading-relaxed text-foreground [field-sizing:content] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'
const PRIMARY =
  'flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-6 text-base font-semibold text-background transition-[opacity,transform] duration-150 active:scale-[0.98] disabled:opacity-35 disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
const TEXT_BUTTON =
  'flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const QUIET_LINK =
  'flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const ICON = 'h-[1.125rem] w-[1.125rem]'

const STEP_COPY: { title: string; description: string }[] = [
  { title: "Glad you're here", description: 'Two questions, and you are in.' },
  { title: "One thing you're grateful for", description: 'Today, right now. Big or small.' },
  {
    title: 'A plan for a hard day',
    description: 'Made on a steadier day, so it is ready on a hard one. You can make it now or later.',
  },
  { title: "You're set", description: 'What is where, before you start.' },
]

const PLAN_PARTS = [
  'Who you can call',
  'Why you stay clean, in your own words',
  'What to try first when a craving hits',
  'A note to yourself for a hard day',
]

/** Called when setting up finishes, never during render. */
function newProfileId(): string {
  return `user_${Date.now()}`
}

/** A phone number at the end of a row: mono, so the digits line up down the list. */
function PhoneNumber({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 font-mono text-[0.875rem] font-semibold tracking-[0.02em] text-foreground">
      {children}
    </span>
  )
}

/** A line of the list on the first and last steps: a glyph, a name and a sentence. Not a link. */
function InfoRow({ glyph, title, detail }: { glyph: ReactNode; title: string; detail: string }) {
  return (
    <li className="flex items-center gap-3.5 py-2">
      <span className="flex shrink-0 items-center justify-center" aria-hidden="true">
        {glyph}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9375rem] font-semibold leading-snug text-foreground">{title}</span>
        <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{detail}</span>
      </span>
    </li>
  )
}

/**
 * The crisis lines, reachable from every step: the rest of the app, Emergency included, only opens once setting up
 * is finished, and someone may open it for the first time on their worst night.
 */
function HelpSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const contentRef = useRef<HTMLDivElement>(null)
  // No profile yet, so the phone's zone picks the country.
  const [lines] = useState(() => {
    const region = deviceRegion()
    const na = naHelplineFor(region)
    return [...crisisLinesFor(region), ...(na ? [na] : []), emergencyLineFor(region)]
  })
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        ref={contentRef}
        className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background"
        onOpenAutoFocus={(event) => {
          const title = contentRef.current?.querySelector<HTMLElement>('[data-sheet-title]')
          if (!title) return
          event.preventDefault()
          title.focus({ preventScroll: true })
        }}
        data-testid="onboarding-help-sheet"
      >
        <div className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <p className={LABEL}>Right now</p>
          <DrawerTitle
            tabIndex={-1}
            data-sheet-title=""
            className="mt-2 text-2xl font-bold tracking-[-0.02em] text-foreground focus:outline-none"
          >
            Someone will pick up
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            These lines answer at any hour. Setting up can wait.
          </DrawerDescription>
          <ul className="mt-4">
            {lines.map((line) => (
              <li key={line.testId}>
                <RowAnchor
                  href={line.href}
                  ariaLabel={line.ariaLabel}
                  testId={line.testId}
                  leading={
                    <RowGlyph>
                      {line.verb === 'Call' ? (
                        <Phone className={ICON} aria-hidden="true" />
                      ) : (
                        <MessageCircle className={ICON} aria-hidden="true" />
                      )}
                    </RowGlyph>
                  }
                  title={line.name}
                  detail={line.description}
                  trailing={<PhoneNumber>{line.number}</PhoneNumber>}
                />
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className={cn(TEXT_BUTTON, 'mt-4')}
            data-testid="button-onboarding-help-close"
          >
            Back to setting up
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

/**
 * First run: a name and a clean date, one thing to be grateful for, the offer of a safety plan, then where things
 * are. Steps two and three can be skipped; Back keeps what was typed.
 */
export default function Onboarding() {
  const [, navigate] = useLocation()
  const reduceMotion = useReduceMotion()
  const [step, setStep] = useState(1)
  const [direction, setDirection] = useState(1)
  const [name, setName] = useState('')
  const [cleanDate, setCleanDate] = useState('')
  const [cleanTime, setCleanTime] = useState('00:00')
  const [timezone] = useState(detectTimezone)
  const [todayKey] = useState(() => getTodayDateKey(timezone))
  const [gratitude, setGratitude] = useState('')
  const [isPlanOpen, setIsPlanOpen] = useState(false)
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const plan = useRecoveryStore((state) => state.safetyPlan)
  const setProfile = useRecoveryStore((state) => state.setProfile)
  const addJournalEntry = useRecoveryStore((state) => state.addJournalEntry)
  const completeOnboarding = useRecoveryStore((state) => state.completeOnboarding)
  const titleRef = useRef<HTMLHeadingElement>(null)
  // Set when a saved plan moves things on: focus waits until the sheet has closed, then goes to the title.
  const titleAfterPlan = useRef(false)
  const baseId = useId()

  const cleanDateISO = buildCleanDateISO(cleanDate, cleanTime, timezone)
  const hasName = Boolean(name.trim())
  const dateProblem =
    cleanDate && !cleanDateISO
      ? cleanDate > todayKey
        ? 'That date is after today. Pick today or an earlier day.'
        : 'That date does not look right. Check the year.'
      : null
  const needs =
    step !== 1
      ? null
      : !hasName && !cleanDate
        ? 'Add a name and your clean date to go on.'
        : !hasName
          ? 'Add a name to go on. A nickname is fine.'
          : !cleanDate
            ? 'Add your clean date to go on.'
            : null

  // Each new step starts at the top, with focus on its title. Not on the first, where the member starts reading.
  const firstStep = useRef(true)
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false
      return
    }
    window.scrollTo({ top: 0 })
    if (titleAfterPlan.current) return
    titleRef.current?.focus({ preventScroll: true })
  }, [step])

  const go = (to: number) => {
    setDirection(to > step ? 1 : -1)
    setStep(to)
  }

  const finish = () => {
    if (!cleanDateISO) return
    const profile: Profile = {
      id: newProfileId(),
      name: name.trim(),
      cleanDate: cleanDateISO,
      timezone,
      hasPasscode: false,
    }
    setProfile(profile)
    if (gratitude.trim()) {
      addJournalEntry({ date: new Date().toISOString(), content: gratitude.trim(), tags: ['gratitude'] })
    }
    haptics.success()
    completeOnboarding()
    navigate('/')
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (step === 1) {
      if (hasName && cleanDateISO) go(2)
      return
    }
    if (step === 2) go(3)
    else if (step === 3) {
      if (plan) go(4)
      else setIsPlanOpen(true)
    } else finish()
  }

  const header = STEP_COPY[step - 1]
  const title = step === 4 && hasName ? `You're set, ${name.trim()}` : header.title
  const offset = reduceMotion ? 0 : 20
  const days = cleanDateISO ? (getCleanDays(cleanDateISO) ?? 0) : 0
  const countingFrom = cleanDateISO
    ? formatDateTime(cleanDateISO, timezone, {
        weekday: undefined,
        hour: cleanTime === '00:00' ? undefined : '2-digit',
        minute: cleanTime === '00:00' ? undefined : '2-digit',
      })
    : ''

  return (
    <>
      <form
        onSubmit={submit}
        noValidate
        className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(0.75rem+env(safe-area-inset-top))]"
        data-testid="onboarding"
      >
        <div className="-mx-2 flex min-h-11 items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => go(step - 1)}
              className={QUIET_LINK}
              data-testid="button-onboarding-back"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
          ) : (
            <p className={cn(LABEL, 'px-2')}>Recovery Companion</p>
          )}
          <button
            type="button"
            onClick={() => setIsHelpOpen(true)}
            className={cn(QUIET_LINK, 'text-foreground')}
            data-testid="button-onboarding-help"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            Need someone now?
          </button>
        </div>

        <p className={cn(LABEL, 'mt-6')} data-testid="text-onboarding-step">
          Getting started · {step} of {TOTAL_STEPS}
        </p>
        <div className="mt-3 grid grid-cols-4 gap-1.5" aria-hidden="true">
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
        <h1
          ref={titleRef}
          tabIndex={-1}
          className="mt-6 text-[1.75rem] font-bold leading-tight tracking-[-0.02em] text-foreground focus:outline-none"
          data-testid="text-onboarding-title"
        >
          {title}
        </h1>
        <p className="mt-1 text-base text-muted-foreground">{header.description}</p>

        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            initial={{ opacity: 0, x: direction * offset }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -direction * offset }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: [0.2, 0, 0, 1] }}
            className="mt-7"
          >
            {step === 1 && (
              <div className="space-y-7">
                <ul aria-label="About this app">
                  <InfoRow
                    glyph={
                      <RowGlyph>
                        <Lock className={ICON} />
                      </RowGlyph>
                    }
                    title="Stays on this phone"
                    detail="No account. Nothing is sent anywhere unless you share with your sponsor or use the AI Sponsor."
                  />
                  <InfoRow
                    glyph={
                      <RowGlyph>
                        <CloudOff className={ICON} />
                      </RowGlyph>
                    }
                    title="Works offline"
                    detail="Finding meetings and the AI Sponsor need a connection. The rest does not."
                  />
                </ul>

                <div className="space-y-2.5">
                  <Question htmlFor={`${baseId}-name`}>What should we call you?</Question>
                  <input
                    id={`${baseId}-name`}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="First name or nickname"
                    autoComplete="given-name"
                    enterKeyHint="next"
                    className={FIELD}
                    data-testid="input-name"
                  />
                </div>

                <fieldset className="space-y-2.5">
                  <legend className="block text-[0.9375rem] font-semibold leading-snug text-foreground">
                    When did your clean time start?
                  </legend>
                  <div className="grid grid-cols-[minmax(0,1fr)_9rem] gap-2.5">
                    <div className="space-y-1.5">
                      <label htmlFor={`${baseId}-date`} className="block text-sm text-muted-foreground">
                        Date
                      </label>
                      <input
                        id={`${baseId}-date`}
                        type="date"
                        value={cleanDate}
                        onChange={(event) => setCleanDate(event.target.value)}
                        min="1900-01-01"
                        max={todayKey}
                        aria-invalid={dateProblem !== null}
                        aria-describedby={dateProblem ? `${baseId}-date-problem` : undefined}
                        className={FIELD}
                        data-testid="input-clean-date"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor={`${baseId}-time`} className="block text-sm text-muted-foreground">
                        Time, if known
                      </label>
                      <input
                        id={`${baseId}-time`}
                        type="time"
                        value={cleanTime}
                        onChange={(event) => setCleanTime(event.target.value || '00:00')}
                        className={FIELD}
                        data-testid="input-clean-time"
                      />
                    </div>
                  </div>
                  {dateProblem && (
                    <p
                      id={`${baseId}-date-problem`}
                      className="text-sm font-medium text-destructive"
                      data-testid="text-clean-date-problem"
                    >
                      {dateProblem}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-1">
                    <Choice
                      shape="chip"
                      pressed={cleanDate === todayKey}
                      onPress={() => setCleanDate(cleanDate === todayKey ? '' : todayKey)}
                      testId="button-clean-date-today"
                    >
                      Today
                    </Choice>
                    <p className="text-sm text-muted-foreground">If today is day one, that counts.</p>
                  </div>
                </fieldset>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-2.5">
                <label htmlFor={`${baseId}-gratitude`} className="sr-only">
                  One thing you're grateful for
                </label>
                <textarea
                  id={`${baseId}-gratitude`}
                  value={gratitude}
                  onChange={(event) => setGratitude(event.target.value)}
                  placeholder="A warm coffee, a call from a friend, getting here"
                  rows={3}
                  className={AREA}
                  data-testid="input-gratitude"
                />
                <p className="text-sm text-muted-foreground">It goes in your journal, as the first entry there.</p>
              </div>
            )}

            {step === 3 && (
              <div>
                <p className={LABEL}>What goes in it</p>
                <ol className="mt-3 space-y-2.5">
                  {PLAN_PARTS.map((part, index) => (
                    <li key={part} className="flex gap-3 text-[0.9375rem] leading-snug text-foreground">
                      <span className="w-4 shrink-0 font-mono text-[0.8125rem] text-muted-foreground">{index + 1}</span>
                      <span>{part}</span>
                    </li>
                  ))}
                </ol>
                {plan ? (
                  <p
                    className="mt-6 text-[0.9375rem] font-medium text-foreground"
                    data-testid="text-onboarding-plan-saved"
                  >
                    Your plan is saved. You can change it from SOS whenever you like.
                  </p>
                ) : (
                  <p className="mt-6 text-sm text-muted-foreground">
                    Lines that answer at any hour are added for you. It is under SOS whenever you want it.
                  </p>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="space-y-8">
                <div data-testid="onboarding-clean-time">
                  {days === 0 ? (
                    <p className="text-[3.25rem] font-extrabold leading-none tracking-[-0.035em] text-foreground">
                      Day one
                    </p>
                  ) : (
                    <p className="text-foreground">
                      <span className="block text-[4.5rem] font-extrabold leading-[0.9] tracking-[-0.035em]">
                        {days.toLocaleString()}
                      </span>
                      <span className="mt-2 block text-xl font-semibold tracking-[-0.01em]">
                        {days === 1 ? 'day clean' : 'days clean'}
                      </span>
                    </p>
                  )}
                  <p className="mt-2 text-base text-muted-foreground">
                    Counting from {cleanDate === todayKey ? 'today' : countingFrom}
                  </p>
                </div>
                <section aria-labelledby={`${baseId}-where`} className="border-t border-border/80 pt-4">
                  <h2 id={`${baseId}-where`} className={LABEL}>
                    Along the bottom
                  </h2>
                  <ul className="mt-1">
                    <InfoRow
                      glyph={
                        <RowGlyph>
                          <House className={ICON} />
                        </RowGlyph>
                      }
                      title="Home"
                      detail="Your keyring and clean time, and a short check-in through the day."
                    />
                    <InfoRow
                      glyph={
                        <RowGlyph>
                          <BookOpen className={ICON} />
                        </RowGlyph>
                      }
                      title="Steps"
                      detail="Work them in your own words, at your own pace."
                    />
                    <InfoRow
                      glyph={
                        <RowGlyph>
                          <BookMarked className={ICON} />
                        </RowGlyph>
                      }
                      title="Journal"
                      detail={
                        gratitude.trim()
                          ? 'What you are grateful for today is already in it.'
                          : 'Write whenever you need to.'
                      }
                    />
                    <InfoRow
                      glyph={
                        <span className="flex w-12 items-center">
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-destructive font-mono text-[0.625rem] font-bold tracking-[0.04em] text-destructive-foreground">
                            SOS
                          </span>
                        </span>
                      }
                      title="SOS"
                      detail="People to call and ways through a craving, from any screen."
                    />
                  </ul>
                </section>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-auto space-y-2 pt-8">
          <p
            className="min-h-5 text-center text-sm text-muted-foreground"
            aria-live="polite"
            data-testid="text-onboarding-needs"
          >
            {needs}
          </p>
          {step === 1 && (
            <button
              type="submit"
              disabled={!hasName || !cleanDateISO}
              className={PRIMARY}
              data-testid="button-continue-step-1"
            >
              Continue
            </button>
          )}
          {step === 2 && (
            <button type="submit" className={PRIMARY} data-testid="button-continue-step-2">
              {gratitude.trim() ? 'Continue' : 'Skip for now'}
            </button>
          )}
          {step === 3 &&
            (plan ? (
              <button type="submit" className={PRIMARY} data-testid="button-continue-step-3">
                Continue
              </button>
            ) : (
              <>
                <button type="submit" className={PRIMARY} data-testid="button-create-safety-plan">
                  Make my plan
                </button>
                <button
                  type="button"
                  onClick={() => go(4)}
                  className={TEXT_BUTTON}
                  data-testid="button-skip-safety-plan"
                >
                  Later
                </button>
              </>
            ))}
          {step === 4 && (
            <button type="submit" className={PRIMARY} data-testid="button-finish-onboarding">
              Start
            </button>
          )}
        </div>
      </form>

      {/* Outside the form: React passes events up through portals, so a sheet's own submit would reach it. */}
      {/* Saving moves on; closing without saving stays here, so making it or leaving it for later is still a choice. */}
      <SafetyPlanSheet
        open={isPlanOpen}
        onOpenChange={setIsPlanOpen}
        activationType="onboarding"
        onSaved={() => {
          titleAfterPlan.current = true
          go(4)
        }}
        onCloseAutoFocus={(event) => {
          if (!titleAfterPlan.current) return
          titleAfterPlan.current = false
          event.preventDefault()
          titleRef.current?.focus({ preventScroll: true })
        }}
      />
      <HelpSheet open={isHelpOpen} onOpenChange={setIsHelpOpen} />
    </>
  )
}
