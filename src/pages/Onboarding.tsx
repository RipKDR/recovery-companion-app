import { useLocalClock } from '@/hooks/use-local-clock'
import { lazy, Suspense, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowLeft, CloudOff, Ellipsis, House, Lock, MapPin } from 'lucide-react'
import { useLocation, useSearch } from 'wouter'
import { Choice, Question } from '@/components/home/check-in-kit'
import { RowGlyph, RowLink } from '@/components/ui/section'
import { FIELD, FIELD_MULTILINE } from '@/components/ui/field-styles'
import { PAGE_TITLE } from '@/components/ui/page-title'
import { hasProtection, protectionStatus, stopBackups } from '@/lib/device-protection'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { buildCleanDateISO, detectTimezone, formatDateTime, getCleanDays, getTodayDateKey } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import type { Profile } from '@/store/types'

const Restore = lazy(() => import('@/components/settings/ImportDataDialog').then(({ ImportDataDialog }) => ({ default: ImportDataDialog })))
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
const PRIMARY =
  'flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-6 text-base font-semibold text-background transition-[opacity,transform] duration-150 active:scale-[0.98] disabled:opacity-35 disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
const QUIET_LINK =
  'flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const ICON = 'h-[1.125rem] w-[1.125rem]'

const STEP_COPY: { title: string; description: string }[] = [
  { title: "Glad you're here", description: 'Start with your name and clean date.' },
  { title: "One thing you're grateful for", description: 'Today, right now. Big or small.' },
  { title: "You're set", description: 'Here’s where to find things.' },
]

/** Called when setting up finishes, never during render. */
function newProfileId(): string {
  return `user_${Date.now()}`
}

/** A line of the list on the first and last steps: a glyph, a name and a sentence. Not a link. */
function InfoRow({ glyph, title, detail }: { glyph: ReactNode; title: string; detail: string }) {
  return (
    <li className="flex items-start gap-[min(0.875rem,4vw)] py-2">
      <span className="flex shrink-0 items-center justify-center" aria-hidden="true">
        {glyph}
      </span>
      <span className="min-w-0 flex-1 text-pretty [overflow-wrap:anywhere]">
        <span className="block text-[0.9375rem] font-semibold leading-snug text-foreground">{title}</span>
        <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{detail}</span>
      </span>
    </li>
  )
}

// WebView can lose its database while Android still holds a backup key and folder grant.
// Never let another profile inherit that destination, even if the member skips restore.
export default function Onboarding() {
  const [prior, setPrior] = useState<'checking' | 'found' | 'none' | 'error'>(hasProtection ? 'checking' : 'none')
  const [restore, setRestore] = useState(false)
  const [, navigate] = useLocation()
  useEffect(() => {
    if (!hasProtection) return
    let active = true
    void protectionStatus().then(
      (status) => { if (active) setPrior(status.enabled ? 'found' : 'none') },
      () => { if (active) setPrior('error') },
    )
    return () => { active = false }
  }, [])

  const startNew = async () => {
    setPrior('checking')
    try {
      await stopBackups()
      setPrior('none')
    } catch {
      setPrior('error')
    }
  }

  return (
    <>
      {prior === 'none' ? <Setup onRestore={hasProtection ? () => setRestore(true) : undefined} /> : (
        <div className="mx-auto max-w-md space-y-5 px-6 py-8 [overflow-wrap:anywhere]">
          {prior === 'checking' ? <p role="status">Checking for an earlier backup…</p> : prior === 'error' ? (
            <>
              <p role="alert">Couldn’t check your backup settings. Keep your files and try again.</p>
              <button className={PRIMARY} type="button" onClick={() => window.location.reload()}>Try again</button>
            </>
          ) : (
            <>
              <h1 className={PAGE_TITLE}>Your profile didn’t open</h1>
              <p>This phone was set to make encrypted backups. Try your most recent .enc file before starting again.</p>
              <p className="text-sm text-muted-foreground">Either choice turns off automatic backups. The files in your folder stay there.</p>
              <button className={PRIMARY} type="button" onClick={() => setRestore(true)} data-testid="button-restore-setup">Bring data back</button>
              <button className={cn(QUIET_LINK, 'mx-auto')} type="button" onClick={() => void startNew()} data-testid="button-setup-new">Start a new profile</button>
            </>
          )}
        </div>
      )}
      {restore && (
        <Suspense fallback={<p role="status">Opening restore…</p>}>
          <Restore open onOpenChange={setRestore} onRecovered={() => navigate('/', { replace: true })} />
        </Suspense>
      )}
    </>
  )
}

/** First run: two required details, optional gratitude, then a tour. Back keeps what was typed. */
function Setup({ onRestore }: { onRestore?: () => void }) {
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
        className="setup-form mx-auto flex min-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] w-full max-w-md flex-col px-[min(1.5rem,6vw)] pb-[calc(1rem+env(safe-area-inset-bottom))] [overflow-wrap:anywhere]"
        data-testid="onboarding"
      >
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          {step > 1 && (
            <button type="button" onClick={() => go(step - 1)} className={cn(QUIET_LINK, '-ml-2')} data-testid="button-onboarding-back">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
          )}
          <p className={LABEL} data-testid="text-onboarding-step">Step {step} of {TOTAL_STEPS}</p>
          <div className="grid min-w-[64px] flex-1 grid-cols-3 gap-1.5" aria-hidden="true">
            {Array.from({ length: TOTAL_STEPS }, (_, index) => (
              <span key={index} className={cn('h-1 rounded-full transition-colors duration-150', index < step ? 'bg-primary' : 'bg-foreground/10')} />
            ))}
          </div>
        </div>
        <h1
          ref={titleRef}
          tabIndex={-1}
          className={cn(PAGE_TITLE, 'mt-3 focus:outline-none')}
          data-testid="text-onboarding-title"
        >
          {title}
        </h1>
        <p className="mt-1 text-pretty text-base leading-snug text-muted-foreground">{header.description}</p>

        <div key={step} className={cn('mt-4', !reduceMotion && 'page-enter')}>
          {step === 1 && (
            <div className="space-y-3">
              <div className="space-y-2">
                <Question htmlFor={`${baseId}-name`}>What should we call you?</Question>
                <input
                  id={`${baseId}-name`}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  placeholder="First name"
                  autoComplete="given-name"
                  enterKeyHint="next"
                  className={FIELD}
                  data-testid="input-name"
                />
              </div>

              <fieldset className="min-w-0 space-y-2">
                <legend className="block text-[0.9375rem] font-semibold leading-snug text-foreground">
                  When did your clean time start?
                </legend>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.25rem),1fr))] gap-2.5">
                  <div className="space-y-1.5">
                    <label htmlFor={`${baseId}-date`} className="block text-sm text-muted-foreground">
                      Date
                    </label>
                    <input
                      id={`${baseId}-date`}
                      type="date"
                      required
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
                    role="alert"
                    className="text-sm font-medium text-destructive-text"
                    data-testid="text-clean-date-problem"
                  >
                    {dateProblem}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Choice
                    shape="chip"
                    pressed={cleanDate === todayKey}
                    onPress={() => setCleanDate(cleanDate === todayKey ? '' : todayKey)}
                    testId="button-clean-date-today"
                  >
                    Today
                  </Choice>
                  <p className="text-sm text-muted-foreground">{cleanDate === todayKey ? 'Using today’s date.' : 'Use today’s date.'}</p>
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
                className={cn(FIELD_MULTILINE, 'block min-h-[clamp(8rem,28dvh,13rem)] resize-none [field-sizing:content]')}
                data-testid="input-gratitude"
              />
              <p className="text-sm text-muted-foreground">Optional. If you write something, it’ll be your first journal entry.</p>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div data-testid="onboarding-clean-time">
                {days === 0 ? (
                  <p className="font-serif text-[min(3.25rem,15vw)] font-medium leading-none tracking-[-0.035em] text-primary">
                    Day one
                  </p>
                ) : (
                  <p className="flex flex-wrap items-baseline gap-x-3 text-foreground">
                    <span className="font-serif text-[min(3.5rem,16vw)] font-medium leading-none tracking-[-0.035em] text-primary">
                      {days.toLocaleString()}
                    </span>
                    <span className="text-xl font-semibold tracking-[-0.01em]">
                      {days === 1 ? 'day clean' : 'days clean'}
                    </span>
                  </p>
                )}
                <p className="text-sm text-muted-foreground">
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
                    detail="Your keyring, clean time and check-ins."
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
                        ? 'Find Steps and Journal here. Tap Start to save your first entry.'
                        : 'Steps, Journal and your contacts.'
                    }
                  />
                </ul>
              </section>
            </div>
          )}
        </div>

        {/* Keep Continue in flow, next to the questions. It must never cover the meeting shortcut. */}
        <div className={cn('space-y-2 pt-3', step === 3 && 'mt-auto')}>
          <p
            className={cn('text-balance text-center text-sm leading-snug text-muted-foreground', step === 1 && 'min-h-5')}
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
        {step === 1 && (
          <>
            <div className="plate rows mt-4">
              <RowLink
                href="/meetings"
                leading={<RowGlyph><MapPin className={ICON} aria-hidden="true" /></RowGlyph>}
                title="Find a meeting first"
                detail="See NA meetings near you without setting up"
                testId="link-guest-meetings"
              />
            </div>

            {onRestore && (
              <button className={cn(QUIET_LINK, '-mx-2')} type="button" onClick={onRestore} data-testid="button-restore-setup">
                Bring data back from a backup
              </button>
            )}
            <ul aria-label="About this app" className="mt-5 space-y-1 border-t border-border pt-3">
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
          </>
        )}
      </form>

    </>
  )
}