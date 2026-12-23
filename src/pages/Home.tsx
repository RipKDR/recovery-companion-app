import { useLocalClock } from '@/hooks/use-local-clock'
import { Fragment, lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { useLocation, useSearch } from 'wouter'
import type { StayedCleanAnswer, StayedConnected } from '@/components/home/check-in-data'
import { KeyringHero } from '@/components/home/KeyringHero'
import { MeetingsSection } from '@/components/home/MeetingsSection'
import { getMeetingsStartingSoon, getNextReminder } from '@/components/home/meetings'
import { meetingCacheAge } from '@/components/meetings/bmlt-client'
import { toSearchCache } from '@/components/meetings/types'
import { NoticedNote } from '@/components/home/NoticedNote'
import { PeopleSection } from '@/components/home/PeopleSection'
import { PullToRefresh } from '@/components/home/PullToRefresh'
import { RiskSuggestionsSheet } from '@/components/home/RiskSuggestionsSheet'
import { StepTrack } from '@/components/home/StepTrack'
import { homeLayout, type HomeSectionId } from '@/components/home/home-layout'
import { TodayRhythm, type Part } from '@/components/home/TodayRhythm'
import { useAchievementUnlocks } from '@/hooks/use-achievement-unlocks'
import { loadAllSteps } from '@/lib/content-loader'
import { formatDayLabel, getHourIn, getTodayDateKey } from '@/lib/time'
import { useRecoveryStore } from '@/store'
import type { InterventionActionType } from '@/store/types'

const ArrangeHomeSheet = lazy(() => import('@/components/home/ArrangeHomeSheet'))

const readPart = (value: string | null): Part | undefined =>
  value === 'morning' || value === 'midday' || value === 'evening' ? value : undefined

const TOTAL_STEPS = 12
const DEFAULT_TIMEZONE = 'Australia/Melbourne'

export default function Home() {
  const profile = useRecoveryStore((state) => state.profile)
  const dailyCards = useRecoveryStore((state) => state.dailyCards)
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  const setMorningIntention = useRecoveryStore((state) => state.setMorningIntention)
  const setMiddayPulseCheck = useRecoveryStore((state) => state.setMiddayPulseCheck)
  const setEveningInventory = useRecoveryStore((state) => state.setEveningInventory)
  const getStepAnswers = useRecoveryStore((state) => state.getStepAnswers)
  const stepAnswers = useRecoveryStore((state) => state.stepAnswers)
  const checkAllStreaks = useRecoveryStore((state) => state.checkAllStreaks)
  const trackAnalyticsEvent = useRecoveryStore((state) => state.trackAnalyticsEvent)
  const detectRiskSignals = useRecoveryStore((state) => state.detectRiskSignals)
  const dismissRiskSignal = useRecoveryStore((state) => state.dismissRiskSignal)
  const riskSignals = useRecoveryStore((state) => state.riskSignals)
  const meetingCache = useRecoveryStore((state) => state.meetingCache)
  const meetings = useRecoveryStore((state) => state.meetings)
  const fellowshipContacts = useRecoveryStore((state) => state.fellowshipContacts)
  const getFavoriteMeetings = useRecoveryStore((state) => state.getFavoriteMeetings)
  const getMeetingsWithReminders = useRecoveryStore((state) => state.getMeetingsWithReminders)
  const [, navigate] = useLocation()
  const homeSections = useRecoveryStore((state) => state.settings.homeSections)
  const homeWords = useRecoveryStore((state) => state.homeWords)
  // null until first opened, so its code only loads when it is wanted.
  const [arranging, setArranging] = useState<boolean | null>(null)
  // A reminder links to /?checkin=evening. The address is cleaned once the sheet opens, so going back does not reopen it.
  const requestedPart = readPart(new URLSearchParams(useSearch()).get('checkin'))
  // A reminder still opens its check-in when Today is hidden; it stays on Home for this visit.
  const [askedForToday, setAskedForToday] = useState(false)
  const clearRequest = useCallback(() => {
    setAskedForToday(true)
    navigate('/', { replace: true })
  }, [navigate])

  const [questionCounts, setQuestionCounts] = useState<Map<number, number> | null>(null)
  const [isRiskSheetOpen, setIsRiskSheetOpen] = useState(false)
  // The original never opens this dialog (no setter sets it true); kept wired for parity.

  const timezone = profile?.timezone || DEFAULT_TIMEZONE
  const activeSignals = useMemo(
    () => Object.values(riskSignals || {}).filter((signal) => !signal.dismissedAtISO),
    [riskSignals],
  )
  const now = useLocalClock()
  const today = getTodayDateKey(timezone, now)
  const dailyCard = dailyCards[today]

  useEffect(() => {
    let cancelled = false
    loadAllSteps()
      .then((steps) => {
        const counts = new Map<number, number>()
        steps.forEach((content, stepNumber) => {
          const questions = content.questions
          counts.set(stepNumber, Array.isArray(questions) ? questions.length : 0)
        })
        if (!cancelled) setQuestionCounts(counts)
      })
      .catch(() => {
        // Step content failed to load: show the track without counts rather than "loading" forever.
        if (!cancelled) setQuestionCounts(new Map())
      })
    return () => {
      cancelled = true
    }
  }, [])

  // On a shared phone the sheet would show what was noticed to whoever holds it, so it waits for the member to open it.
  useEffect(() => {
    const serious = detectRiskSignals().filter((signal) => signal.severity >= 70).length > 0
    if (serious && !discreet) setIsRiskSheetOpen(true)
  }, [detectRiskSignals, dailyCard?.updatedAtISO, discreet])

  useEffect(() => {
    checkAllStreaks()
    trackAnalyticsEvent('app_opened')
  }, [checkAllStreaks, trackAnalyticsEvent])

  // Achievements and points still record for the Achievements page in More; Home doesn't announce them.
  useAchievementUnlocks()

  const stepProgress = useMemo(() => {
    const counts = questionCounts ?? new Map<number, number>()
    const answeredIn = (step: number) => getStepAnswers(step).filter((answer) => answer.answer.trim()).length
    const done = Array.from({ length: TOTAL_STEPS }, (_, index) => {
      const total = counts.get(index + 1) || 0
      return total > 0 && answeredIn(index + 1) >= total
    })
    const firstOpen = done.findIndex((isDone) => !isDone)
    const currentStep = firstOpen === -1 ? TOTAL_STEPS : firstOpen + 1
    return {
      done,
      currentStep,
      answered: answeredIn(currentStep),
      questions: counts.get(currentStep) || 0,
    }
    // stepAnswers is a dependency so progress refreshes when answers change; getStepAnswers reads the latest state.
  }, [getStepAnswers, questionCounts, stepAnswers])

  const completeMorning = useCallback(
    (date: string, intention: string, custom?: string, reminder?: string) => setMorningIntention(date, intention, custom, reminder),
    [setMorningIntention],
  )
  const completeMidday = useCallback(
    (date: string, mood: number, craving: number, context: string[]) => setMiddayPulseCheck(date, mood, craving, context),
    [setMiddayPulseCheck],
  )
  const completeEvening = useCallback(
    (date: string, stayedClean: StayedCleanAnswer, connected: StayedConnected, gratitude?: string, improvement?: string) =>
      setEveningInventory(date, stayedClean, connected, gratitude, improvement),
    [setEveningInventory],
  )

  const actOnNotice = (action: InterventionActionType) => {
    navigate(action === 'suggest-meeting' ? '/meetings?tab=finder' : '/contacts')
  }

  const cacheAge = meetingCache ? meetingCacheAge(toSearchCache(meetingCache), now) : null
  const meetingsSoon = useMemo(
    () => getMeetingsStartingSoon(meetingCache, getFavoriteMeetings(), now),
    [meetingCache, getFavoriteMeetings, meetings, now],
  )
  const nextReminder = useMemo(() => getNextReminder(getMeetingsWithReminders(), now), [getMeetingsWithReminders, meetings, now])

  const contacts = useMemo(() => Object.values(fellowshipContacts || {}), [fellowshipContacts])

  const layout = homeLayout(homeSections)
  const sections: Record<HomeSectionId, ReactNode> = {
    words:
      homeWords.trim() && !discreet ? (
        <blockquote className="whitespace-pre-line border-l-2 border-foreground/25 py-1 pl-4 font-serif text-2xl leading-snug text-foreground [overflow-wrap:anywhere]" data-testid="home-words">
          {homeWords.trim()}
        </blockquote>
      ) : null,
    today: (
      <TodayRhythm
        dailyCard={dailyCard}
        today={today}
        requested={requestedPart}
        onRequestDone={clearRequest}
        dateLabel={formatDayLabel(timezone, now)}
        hour={getHourIn(timezone, now)}
        discreet={discreet}
        onMorning={completeMorning}
        onMidday={completeMidday}
        onEvening={completeEvening}
      />
    ),
    meetings: (
      <MeetingsSection
        soon={meetingsSoon}
        nextReminder={nextReminder}
        now={now}
        cacheNote={meetingsSoon.length > 0 && cacheAge ? `${cacheAge}. Check before you go.` : null}
        discreet={discreet}
      />
    ),
    people: <PeopleSection contacts={contacts} today={today} />,
    steps: (
      <StepTrack
        currentStep={stepProgress.currentStep}
        done={stepProgress.done}
        answered={stepProgress.answered}
        questions={stepProgress.questions}
        loading={questionCounts === null}
      />
    ),
  }

  return (
    <div className="min-h-screen pb-[calc(6rem+env(safe-area-inset-bottom))]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-lg"
      >
        Skip to main content
      </a>
      <PullToRefresh
        onRefresh={async () => {
          checkAllStreaks()
          await new Promise((resolve) => setTimeout(resolve, 500))
        }}
      >
        <main id="main-content" role="main" className="mx-auto max-w-2xl px-6 py-8">
          {profile?.cleanDate ? (
            <section aria-labelledby="sobriety-heading" className="-mt-8">
              <h1 className="sr-only">Home</h1>
              <KeyringHero cleanDate={profile.cleanDate} now={now} />
            </section>
          ) : (
            <h1 className="sr-only">Home</h1>
          )}

          <div className="mt-6 space-y-9">
            {activeSignals.length > 0 && (
              <div className="space-y-6">
                {activeSignals.map((signal) => (
                  <NoticedNote
                    key={signal.id}
                    signal={signal}
                    onDismiss={() => dismissRiskSignal(signal.id)}
                    onAction={actOnNotice}
                    discreet={discreet}
                  />
                ))}
              </div>
            )}

            {layout.map(({ id, shown }) => (shown || (id === 'today' && (askedForToday || requestedPart))) && <Fragment key={id}>{sections[id]}</Fragment>)}

            <button
              type="button"
              onClick={() => setArranging(true)}
              className="mx-auto flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              data-testid="button-arrange-home"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Arrange Home
            </button>
          </div>
        </main>
      </PullToRefresh>

      {arranging !== null && (
        <Suspense fallback={null}>
          <ArrangeHomeSheet open={arranging} onOpenChange={setArranging} />
        </Suspense>
      )}

      <RiskSuggestionsSheet signals={activeSignals} open={isRiskSheetOpen} onOpenChange={setIsRiskSheetOpen} />
    </div>
  )
}