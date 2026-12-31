import { RideButton } from '@/components/ride/RideButton'
import { useLocalClock } from '@/hooks/use-local-clock'
import { Fragment, lazy, Suspense, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { BookOpen, MapPin, Phone, SlidersHorizontal } from 'lucide-react'
import { Link, useLocation, useSearch } from 'wouter'
import type { StayedCleanAnswer, StayedConnected } from '@/components/home/check-in-data'
import { comingBack, newlyUsed } from '@/components/coming-back/coming-back'
import { DEFAULT_AVATAR } from '@/components/avatar/catalogue'
import { LazyStillPerson } from '@/components/avatar/lazy'
import { PlanDetails } from '@/components/home/PlanDetails'
import { GardenCard } from '@/components/home/GardenCard'
import { JftCard } from '@/components/home/JftCard'
import { KeyringHero } from '@/components/home/KeyringHero'
import { MeetingsSection } from '@/components/home/MeetingsSection'
import { getMeetingsStartingSoon, getNextReminder } from '@/components/home/meetings'
import { callName, toCall } from '@/lib/people'
import { dial } from '@/lib/phone'
import { meetingCacheAge } from '@/components/meetings/bmlt-client'
import { toSearchCache } from '@/components/meetings/types'
import { NoticedNote } from '@/components/home/NoticedNote'
import { UpdateRow } from '@/components/layout/UpdateRow'
import { VoiceInvite } from '@/components/voices/VoiceInvite'
import { DailyCall, PeopleSection } from '@/components/home/PeopleSection'
import { StepTrack } from '@/components/home/StepTrack'
import { homeLayout, type HomeSectionId } from '@/components/home/home-layout'
import { partOfDay } from '@/components/home/check-in-data'
import { TodayRhythm, type Part } from '@/components/home/TodayRhythm'
import { useAchievementUnlocks } from '@/hooks/use-achievement-unlocks'
import { useStepProgress } from '@/components/steps/use-step-progress'
import { formatDayLabel, getCleanDays, getHourIn, getTodayDateKey, parseCleanDate } from '@/lib/time'
import { useRecoveryStore } from '@/store'
import type { InterventionActionType } from '@/store/types'

const RiskSuggestionsSheet = lazy(() => import('@/components/home/RiskSuggestionsSheet').then(({ RiskSuggestionsSheet }) => ({ default: RiskSuggestionsSheet })))
const ArrangeHomeSheet = lazy(() => import('@/components/home/ArrangeHomeSheet'))

const readPart = (value: string | null): Part | undefined =>
  value === 'morning' || value === 'midday' || value === 'evening' ? value : undefined

const DEFAULT_TIMEZONE = 'Australia/Melbourne'

export default function Home() {
  const profile = useRecoveryStore((state) => state.profile)
  const dailyCards = useRecoveryStore((state) => state.dailyCards)
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  const setMorningIntention = useRecoveryStore((state) => state.setMorningIntention)
  const setMiddayPulseCheck = useRecoveryStore((state) => state.setMiddayPulseCheck)
  const setEveningInventory = useRecoveryStore((state) => state.setEveningInventory)
  const { steps, current } = useStepProgress()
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
  const homeSections = useRecoveryStore((state) => discreet ? state.settings.discreetSections : state.settings.homeSections)
  const cover = useRecoveryStore((state) => discreet ? 'keyring' : state.settings.homeCover)
  const storedHomeWords = useRecoveryStore((state) => state.homeWords)
  const homeWords = typeof storedHomeWords === 'string' ? storedHomeWords : ''
  const avatar = useRecoveryStore((state) => (state.settings.avatarOnHome && !discreet ? (state.avatar ?? DEFAULT_AVATAR) : null))
  const homeAction = useRecoveryStore((state) => state.settings.homeAction)
  const talkContactId = useRecoveryStore((state) => state.settings.talkContactId)
  const callable = useMemo(() => toCall(fellowshipContacts, talkContactId), [fellowshipContacts, talkContactId])
  const pinnedContact = callable[0]
  // null until first opened, so its code only loads when it is wanted.
  const [arranging, setArranging] = useState<boolean | null>(null)
  // A reminder links to /?checkin=evening. The address is cleaned once the sheet opens, so going back does not reopen it.
  const checkin = new URLSearchParams(useSearch()).get('checkin')
  // A reminder still opens its check-in when Today is hidden; it stays on Home for this visit.
  const [askedForToday, setAskedForToday] = useState(false)
  const clearRequest = useCallback(() => {
    setAskedForToday(true)
    navigate('/', { replace: true })
  }, [navigate])

  const [openSuggestions, setOpenSuggestions] = useState<boolean | null>(null)

  const timezone = profile?.timezone || DEFAULT_TIMEZONE
  const activeSignals = useMemo(
    () => Object.values(riskSignals || {}).filter((signal) => !signal.dismissedAtISO),
    [riskSignals],
  )
  const now = useLocalClock()
  const hour = getHourIn(timezone, now)
  const requestedPart = checkin === 'now' ? partOfDay(hour) : readPart(checkin)
  const today = getTodayDateKey(timezone, now)
  const plans = useRecoveryStore((state) => state.hardDayPlans)
  // Step between calendar labels, independent of daylight saving in the profile's zone.
  const tomorrow = Date.parse(today) + 86_400_000
  const dailyCard = dailyCards[today]

  // Keep Talk and the member's current check-in available. Suggestions never open over either one.
  useEffect(() => {
    detectRiskSignals()
  }, [detectRiskSignals, dailyCard?.updatedAtISO])

  useEffect(() => {
    checkAllStreaks()
    trackAnalyticsEvent('app_opened')
  }, [checkAllStreaks, trackAnalyticsEvent])

  // Achievements and points still record for the Achievements page in More; Home doesn't announce them.
  useAchievementUnlocks()

  const completeMorning = useCallback(
    (date: string, intention: string, custom?: string, reminder?: string) => setMorningIntention(date, intention, custom, reminder),
    [setMorningIntention],
  )
  const completeEvening = useCallback(
    (date: string, stayedClean: StayedCleanAnswer, connected: StayedConnected, gratitude?: string, improvement?: string) => {
      const used = newlyUsed(useRecoveryStore.getState().dailyCards[date], stayedClean)
      setEveningInventory(date, stayedClean, connected, gratitude, improvement)
      if (used) navigate(comingBack('day'))
    },
    [setEveningInventory, navigate],
  )

  const actOnNotice = (action: InterventionActionType) => {
    navigate(action === 'suggest-meeting' ? '/meetings?tab=finder' : '/contacts')
  }

  const cacheAge = meetingCache ? meetingCacheAge(toSearchCache(meetingCache), now) : null
  const meetingsSoon = useMemo(
    () => getMeetingsStartingSoon(meetingCache, getFavoriteMeetings(), now),
    // The Zustand getter reads meetings at call time; include it so edits recompute the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [meetingCache, getFavoriteMeetings, meetings, now],
  )
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const nextReminder = useMemo(() => getNextReminder(getMeetingsWithReminders(), now), [getMeetingsWithReminders, meetings, now])

  const contacts = useMemo(() => Object.values(fellowshipContacts || {}), [fellowshipContacts])

  const figure = avatar && (
    <Link
      href="/avatar"
      aria-label="Your avatar"
      className="grid min-h-14 w-16 shrink-0 place-items-center rounded-2xl transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      data-testid="home-avatar"
    >
      <LazyStillPerson look={avatar} wearing={avatar.wearing} view="50 -30 332 332" className="face-disc aspect-square w-full rounded-full" instead={<span className="face-disc block aspect-square w-full rounded-full" />} />
    </Link>
  )
  const layout = homeLayout(homeSections)
  // Where Meetings and People lead together, put the one call above the list, not below all the results.
  const shown = layout.filter((entry) => entry.shown)
  const callFirst = !discreet && shown[0]?.id === 'meetings' && shown[1]?.id === 'people' && homeAction !== 'contacts'
  const clean = parseCleanDate(profile?.cleanDate, now.getTime())
  const sections: Record<HomeSectionId, ReactNode> = {
    words:
      homeWords.trim() && !discreet ? (
        <blockquote className="whitespace-pre-line py-1 font-serif text-[1.7rem] leading-[1.22] tracking-tight text-primary [overflow-wrap:anywhere]" data-testid="home-words">
          {homeWords.trim()}
        </blockquote>
      ) : null,
    jft: discreet ? null : <JftCard today={today} />,
    garden: clean && !discreet ? <GardenCard clean={clean} days={getCleanDays(profile?.cleanDate, now.getTime()) ?? 0} hour={hour} now={now} /> : null,
    today: (
      <TodayRhythm
        dailyCard={dailyCard}
        today={today}
        requested={requestedPart}
        onRequestDone={clearRequest}
        dateLabel={cover === 'today' ? '' : formatDayLabel(timezone, now)}
        hour={hour}
        discreet={discreet}
        onMorning={completeMorning}
        onMidday={setMiddayPulseCheck}
        onEvening={completeEvening}
      />
    ),
    meetings: (
      <div className="space-y-2">
        {callFirst && <DailyCall contacts={contacts} today={today} />}
        <MeetingsSection
          soon={meetingsSoon}
          nextReminder={nextReminder}
          now={now}
          cacheNote={meetingsSoon.length > 0 && cacheAge ? `${cacheAge}. Check before you go.` : null}
          discreet={discreet}
        />
      </div>
    ),
    people: (
      <div className="space-y-3">
        <PeopleSection contacts={contacts} today={today} callFirst={callFirst} />
        <VoiceInvite />
      </div>
    ),
    steps: discreet ? (
      <Link href="/steps" className="flex min-h-14 items-center gap-3 border-t border-border py-3 font-semibold">
        <BookOpen className="size-5" aria-hidden="true" /> Continue writing
      </Link>
    ) : (
      <StepTrack
        currentStep={current.number}
        done={steps.map((step) => step.completed)}
        answered={current.answered}
        questions={current.total}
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
      <main id="main-content" className="relative mx-auto max-w-2xl px-[min(1.5rem,6vw)] pb-8 pt-[env(safe-area-inset-top)]">
          <button
            type="button"
            onClick={() => setArranging(true)}
            aria-label="Arrange Home"
            className="absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-10 grid size-11 place-items-center rounded-full border border-card-border bg-card text-foreground shadow-sm transition-colors hover:bg-muted active:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
            data-testid="button-arrange-top"
          >
            <SlidersHorizontal className="size-[1.125rem]" aria-hidden="true" />
          </button>
          {profile?.cleanDate && cover !== 'today' ? (
            <section aria-labelledby="sobriety-heading" className={cover === 'pocket' ? 'pr-10' : undefined}>
              <h1 className="sr-only">Home</h1>
              <KeyringHero cleanDate={profile.cleanDate} now={now} timezone={timezone} figure={figure} />
            </section>
          ) : (
            <>
              <h1 className="pr-12 pt-5 font-serif text-[min(2.5rem,11vw)] font-medium leading-[1.08] tracking-[-0.025em] text-primary [text-wrap:balance] [overflow-wrap:anywhere]" data-testid="today-cover">
                {new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: timezone }).format(now)}
              </h1>
              {figure && <div className="mt-4">{figure}</div>}
            </>
          )}

          <div className={callFirst ? 'mt-2 space-y-9' : 'mt-6 space-y-9'}>
            <UpdateRow />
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
                {!discreet && activeSignals.some((signal) => signal.severity >= 70) && (
                  <button type="button" onClick={() => setOpenSuggestions(true)} className="min-h-11 font-semibold underline underline-offset-4">
                    See support options
                  </button>
                )}
              </div>
            )}

            {!discreet && homeAction && homeAction !== 'none' && (
              <section aria-label="Pinned next action" data-testid="pinned-action">
                {homeAction === 'contacts' ? (
                  pinnedContact ? (
                    <a href={`tel:${dial(pinnedContact.phone)}`} className="flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-foreground px-5 py-3 text-center font-semibold text-background transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                      <Phone size={19} aria-hidden="true" /> Call {callName(pinnedContact, callable)}
                    </a>
                  ) : (
                    <Link href="/contacts" className="flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-foreground px-5 py-3 text-center font-semibold text-background transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                      <Phone size={19} aria-hidden="true" /> {discreet ? 'Add a contact' : 'Add someone you can call'}
                    </Link>
                  )
                ) : (
                  <Link href="/meetings?tab=finder" className="flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-foreground px-5 py-3 text-center font-semibold text-background transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                    <MapPin size={19} aria-hidden="true" /> {discreet ? 'Open groups' : 'Find a meeting'}
                  </Link>
                )}
              </section>
            )}
            {!discreet && plans.map((plan, i) => (plan.date === today || Date.parse(plan.date) === tomorrow) && (
              <Link key={i} href="/plans" data-testid="home-plan" className="block rounded-3xl bg-card p-5 focus-visible:ring-2 focus-visible:ring-ring">
                <PlanDetails plan={plan} home when={plan.date === today ? 'Today' : 'Tomorrow'} />
              </Link>
            ))}
            {layout.map(({ id, shown }) => (shown || (id === 'today' && (askedForToday || requestedPart))) && <Fragment key={id}>{sections[id]}</Fragment>)}
            <RideButton />

          </div>
      </main>

      {arranging !== null && (
        <Suspense fallback={null}>
          <ArrangeHomeSheet open={arranging} onOpenChange={setArranging} />
        </Suspense>
      )}

      {!discreet && openSuggestions !== null && (
        <Suspense fallback={null}>
          <RiskSuggestionsSheet signals={activeSignals} open={openSuggestions} onOpenChange={setOpenSuggestions} />
        </Suspense>
      )}
    </div>
  )
}
