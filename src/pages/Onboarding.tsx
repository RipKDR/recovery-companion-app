import { useLocalClock } from '@/hooks/use-local-clock'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, CloudOff, Ellipsis, House, Lock, MapPin } from 'lucide-react'
import { useLocation, useSearch } from 'wouter'
import { Choice, Question } from '@/components/home/check-in-kit'
import { RowGlyph, RowLink } from '@/components/ui/section'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { buildCleanDateISO, detectTimezone, formatDateTime, getCleanDays, getTodayDateKey } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import type { Profile } from '@/store/types'

const TOTAL_STEPS = 3

/**
 * Member screens an onboarding link may open. Settings, sponsor sharing, Writing Helper, usage controls, emergency
 * and onboarding itself stay out: those need a deliberate choice or carry sensitive actions.
 */
const SAFE_NEXT_PATHS = new Set([
  '/',
  '/steps',
  '/journal',
  '/more',
  '/worksheets',
  '/meetings',
  '/resources',
  '/contacts',
  '/achievements',
  '/analytics',
])
const NEXT_ORIGIN = 'https://recovery-companion.invalid'

/** Accepts "meetings" or "/meetings". Returns "/" unless the destination is a known safe member screen. */
function safeNextPath(value: string | null): string {
  const raw = value?.trim()
  if (!raw || raw.length > 200) return '/'
  const candidate = raw.startsWith('/') ? raw : `/${raw}`
  const hasControlCharacters = Array.from(candidate).some((char) => {
    const code = char.charCodeAt(0)
    return code < 0x20 || code === 0x7f
  })
  if (candidate.startsWith('//') || candidate.includes('\\') || hasControlCharacters) return '/'
  try {
    const url = new URL(candidate, NEXT_ORIGIN)
    if (url.origin !== NEXT_ORIGIN || !SAFE_NEXT_PATHS.has(url.pathname)) return '/'
    return `${url.pathname}${url.search}`
  } catch {
    return '/'
  }
}

const LABEL = 'text-[0.8125rem] font-semibold text-muted-foreground'
const FIELD =
  'h-12 w-full min-w-0 rounded-2xl border-0 bg-foreground/[0.06] px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring aria-[invalid=true]:outline-2 aria-[invalid=true]:outline-destructive'
const AREA =
  'block min-h-28 w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base leading-relaxed text-foreground [field-sizing:content] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'
const PRIMARY =
  'flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-6 text-base font-semibold text-background transition-[opacity,transform] duration-150 active:scale-[0.98] disabled:opacity-35 disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
const QUIET_LINK =
  'flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const ICON = 'h-[1.125rem] w-[1.125rem]'

const STEP_COPY: { title: string; description: string }[] = [
  { title: "Glad you're here", description: 'Two questions, and you are in.' },
  { title: "One thing you're grateful for", description: 'Today, right now. Big or small.' },
  { title: "You're set", description: 'What is where, before you start.' },
]

/** Called when setting up finishes, never during render. */
function newProfileId(): string {
  return `user_${Date.now()}`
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
 * First run: a name and a clean date, one thing to be grateful for, then where things are. Step two can be skipped;
 * Back keeps what was typed.
 */
export default function Onboarding() {
  const [, navigate] = useLocation()
  const search = useSearch()
  // Read once: the guest entry carries ?next=meetings, and steps must not drop the chosen destination.
  const [next] = useState(() => safeNextPath(new URLSearchParams(search).get('next')))
  const reduceMotion = useReduceMotion()
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [cleanDate, setCleanDate] = useState('')
  const [cleanTime, setCleanTime] = useState('')
  const [timezone] = useState(detectTimezone)
  const todayKey = getTodayDateKey(timezone, useLocalClock())
  const [gratitude, setGratitude] = useState('')
  const setProfile = useRecoveryStore((state) => state.setProfile)
  const addJournalEntry = useRecoveryStore((state) => state.addJournalEntry)
  const completeOnboarding = useRecoveryStore((state) => state.completeOnboarding)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const baseId = useId()

  const cleanDateISO = buildCleanDateISO(cleanDate, cleanTime, timezone)
  const hasName = Boolean(name.trim())
  const dateProblem =
    cleanDate && !cleanDateISO
      ? cleanDate > todayKey
        ? 'That date is after today. Pick today or an earlier day.'
        : 'Check the date and time. When clocks jump forward, some times don’t exist.'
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
    titleRef.current?.focus({ preventScroll: true })
  }, [step])

  const go = (to: number) => {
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
    navigate(next, { replace: true })
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (step === 1) {
      if (hasName && cleanDateISO) go(2)
      return
    }
    if (step === 2) go(3)
    else finish()
  }

  const header = STEP_COPY[step - 1]
  const title = step === 3 && hasName ? `You're set, ${name.trim()}` : header.title
  const days = cleanDateISO ? (getCleanDays(cleanDateISO) ?? 0) : 0
  const countingFrom = cleanDateISO
    ? formatDateTime(cleanDateISO, timezone, {
        weekday: undefined,
        hour: !cleanTime || cleanTime === '00:00' ? undefined : '2-digit',
        minute: !cleanTime || cleanTime === '00:00' ? undefined : '2-digit',
      })
    : ''

  return (
    <>
      <form
        onSubmit={submit}
        noValidate
        className="mx-auto flex min-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] w-full max-w-md flex-col px-6 pb-[calc(1rem+env(safe-area-inset-bottom))]"
        data-testid="onboarding"
      >
        {step > 1 && (
          <button
            type="button"
            onClick={() => go(step - 1)}
            className={cn(QUIET_LINK, '-mx-2 self-start')}
            data-testid="button-onboarding-back"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>
        )}

        <p className={cn(LABEL, 'mt-4')} data-testid="text-onboarding-step">
          Step {step} of {TOTAL_STEPS}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-1.5" aria-hidden="true">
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

        <div key={step} className={cn('mt-7', !reduceMotion && 'page-enter')}>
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
                  detail="No account. Your notes are private unless you choose to share them."
                />
                <InfoRow
                  glyph={
                    <RowGlyph>
                      <CloudOff className={ICON} />
                    </RowGlyph>
                  }
                  title="Works offline"
                  detail="After setup, your journal, check-ins and saved numbers work offline. New searches, sponsor updates and AI need a connection."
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
                <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-[minmax(0,1fr)_9rem]">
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
                      onChange={(event) => setCleanTime(event.target.value)}
                      className={FIELD}
                      data-testid="input-clean-time"
                    />
                  </div>
                </div>
                {dateProblem && (
                  <p
                    id={`${baseId}-date-problem`}
                    className="text-sm font-medium text-destructive-text"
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

              <RowLink
                href="/meetings"
                title="Find a meeting first"
                detail="See NA meetings near you without setting up"
                testId="link-guest-meetings"
              />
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
                        <MapPin className={ICON} />
                      </RowGlyph>
                    }
                    title="Meetings"
                    detail="Find one near you or online."
                  />
                  <InfoRow
                    glyph={
                      <RowGlyph>
                        <Ellipsis className={ICON} />
                      </RowGlyph>
                    }
                    title="More"
                    detail={
                      gratitude.trim()
                        ? 'Steps and Journal live here. Your gratitude is already in the journal.'
                        : 'Steps, Journal and your contacts live here.'
                    }
                  />
                </ul>
              </section>
            </div>
          )}
        </div>

        <div className="mt-auto space-y-2 bg-background pt-3 [@media(min-height:36rem)]:sticky [@media(min-height:36rem)]:bottom-0 [@media(min-height:36rem)]:border-t [@media(min-height:36rem)]:border-border/80 [@media(min-height:36rem)]:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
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
          {step === 3 && (
            <button type="submit" className={PRIMARY} data-testid="button-finish-onboarding">
              Start
            </button>
          )}
        </div>
      </form>

    </>
  )
}