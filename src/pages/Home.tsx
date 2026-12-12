import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'wouter'
import { ChallengeCompleteDialog } from '@/components/home/ChallengeCompleteDialog'
import type { StayedCleanAnswer, StayedConnected } from '@/components/home/check-in-data'
import { getTodaysChallenge, type Challenge } from '@/components/home/challenges'
import { KeyringHero } from '@/components/home/KeyringHero'
import { MeetingsSection } from '@/components/home/MeetingsSection'
import { getMeetingsStartingSoon, getNextReminder } from '@/components/home/meetings'
import { NoticedNote } from '@/components/home/NoticedNote'
import { PeopleSection, type SponsorLine } from '@/components/home/PeopleSection'
import { PullToRefresh } from '@/components/home/PullToRefresh'
import { RiskSuggestionsSheet } from '@/components/home/RiskSuggestionsSheet'
import { StepTrack } from '@/components/home/StepTrack'
import { TodayRhythm } from '@/components/home/TodayRhythm'
import { checkNewAchievements, type Achievement } from '@/lib/achievements'
import { loadAllSteps } from '@/lib/content-loader'
import { formatDayLabel, getHourIn, getTodayDateKey } from '@/lib/time'
import { useRecoveryStore } from '@/store'
import type { InterventionActionType } from '@/store/types'

const TOTAL_STEPS = 12
const DEFAULT_TIMEZONE = 'Australia/Melbourne'

function achievementText(achievement: Achievement, key: 'title' | 'description'): string {
  const value = achievement[key]
  return typeof value === 'string' ? value : ''
}

function achievementPoints(achievement: Achievement) {
  const points = achievement.recoveryPoints
  if (typeof points !== 'object' || points === null || !('amount' in points) || typeof points.amount !== 'number') {
    return null
  }
  return {
    amount: points.amount,
    behavior: 'behavior' in points ? points.behavior : undefined,
    trigger: 'trigger' in points ? points.trigger : undefined,
  }
}

export default function Home() {
  const profile = useRecoveryStore((state) => state.profile)
  const dailyCards = useRecoveryStore((state) => state.dailyCards)
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  const setMorningIntention = useRecoveryStore((state) => state.setMorningIntention)
  const setMiddayPulseCheck = useRecoveryStore((state) => state.setMiddayPulseCheck)
  const setEveningInventory = useRecoveryStore((state) => state.setEveningInventory)
  const getStepAnswers = useRecoveryStore((state) => state.getStepAnswers)
  const stepAnswers = useRecoveryStore((state) => state.stepAnswers)
  const streaks = useRecoveryStore((state) => state.streaks)
  const checkAllStreaks = useRecoveryStore((state) => state.checkAllStreaks)
  const unlockAchievement = useRecoveryStore((state) => state.unlockAchievement)
  const completeChallenge = useRecoveryStore((state) => state.completeChallenge)
  const trackAnalyticsEvent = useRecoveryStore((state) => state.trackAnalyticsEvent)
  const awardPoints = useRecoveryStore((state) => state.awardPoints)
  const detectRiskSignals = useRecoveryStore((state) => state.detectRiskSignals)
  const dismissRiskSignal = useRecoveryStore((state) => state.dismissRiskSignal)
  const riskSignals = useRecoveryStore((state) => state.riskSignals)
  const meetingCache = useRecoveryStore((state) => state.meetingCache)
  const meetings = useRecoveryStore((state) => state.meetings)
  const fellowshipContacts = useRecoveryStore((state) => state.fellowshipContacts)
  const getFavoriteMeetings = useRecoveryStore((state) => state.getFavoriteMeetings)
  const getMeetingsWithReminders = useRecoveryStore((state) => state.getMeetingsWithReminders)
  const [, navigate] = useLocation()

  const [questionCounts, setQuestionCounts] = useState<Map<number, number> | null>(null)
  const [isRiskSheetOpen, setIsRiskSheetOpen] = useState(false)
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  // The original never opens this dialog (no setter sets it true); kept wired for parity.
  const [isChallengeDialogOpen, setIsChallengeDialogOpen] = useState(false)

  const timezone = profile?.timezone || DEFAULT_TIMEZONE
  const activeSignals = useMemo(
    () => Object.values(riskSignals || {}).filter((signal) => !signal.dismissedAtISO),
    [riskSignals],
  )
  const today = useMemo(() => getTodayDateKey(timezone), [timezone])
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

  useEffect(() => {
    if (detectRiskSignals().filter((signal) => signal.severity >= 70).length > 0) setIsRiskSheetOpen(true)
  }, [detectRiskSignals, dailyCard?.updatedAtISO])

  useEffect(() => {
    getTodaysChallenge().then((todaysChallenge) => {
      if (todaysChallenge) setChallenge(todaysChallenge)
    })
  }, [])

  useEffect(() => {
    checkAllStreaks()
    trackAnalyticsEvent('app_opened')
  }, [checkAllStreaks, trackAnalyticsEvent])

  useEffect(() => {
    checkNewAchievements(useRecoveryStore.getState()).then((achievements) => {
      achievements.forEach((achievement) => {
        const title = achievementText(achievement, 'title')
        unlockAchievement({
          id: `unlock_${achievement.id}_${Date.now()}`,
          achievementId: achievement.id,
          unlockedAtISO: new Date().toISOString(),
        })
        trackAnalyticsEvent('achievement_unlocked', {
          achievementCategory: achievement.category,
          rarity: achievement.rarity,
        })
        const points = achievementPoints(achievement)
        if (points) {
          awardPoints({
            amount: points.amount,
            reason: `Achievement unlocked: ${title}`,
            source: 'achievement',
            relatedId: achievement.id,
            metadata: { behavior: points.behavior, trigger: points.trigger },
          })
        }
      })
    })
    // Achievements and points still record for the Achievements page in More; Home no longer announces them.
    // Re-checks when streaks, clean date or step answers change, as in the original.
  }, [streaks, profile?.cleanDate, stepAnswers, unlockAchievement, trackAnalyticsEvent, awardPoints])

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
    (intention: string, custom?: string, reminder?: string) => setMorningIntention(today, intention, custom, reminder),
    [today, setMorningIntention],
  )
  const completeMidday = useCallback(
    (mood: number, craving: number, context: string[]) => setMiddayPulseCheck(today, mood, craving, context),
    [today, setMiddayPulseCheck],
  )
  const completeEvening = useCallback(
    (stayedClean: StayedCleanAnswer, connected: StayedConnected, gratitude?: string, improvement?: string) =>
      setEveningInventory(today, stayedClean, connected, gratitude, improvement),
    [today, setEveningInventory],
  )

  const saveChallenge = (notes?: string) => {
    if (!challenge) return
    completeChallenge(challenge.id, notes)
    trackAnalyticsEvent('daily_challenge_completed', { theme: challenge.theme })
  }

  const actOnNotice = (action: InterventionActionType) => {
    if (action === 'show-safety-plan') navigate('/emergency')
    else if (action === 'suggest-meeting') navigate('/meetings?tab=finder')
    else setIsRiskSheetOpen(true)
  }

  const meetingsSoon = useMemo(
    () => getMeetingsStartingSoon(meetingCache, getFavoriteMeetings()),
    [meetingCache, getFavoriteMeetings, meetings],
  )
  const nextReminder = useMemo(() => getNextReminder(getMeetingsWithReminders()), [getMeetingsWithReminders, meetings])

  const contacts = useMemo(() => Object.values(fellowshipContacts || {}), [fellowshipContacts])
  const sponsor = useMemo((): SponsorLine | null => {
    const saved = contacts.find((contact) => contact.relationshipType === 'sponsor' && contact.phone?.trim())
    if (saved?.phone) return { name: saved.name.trim() || undefined, phone: saved.phone.trim() }
    const phone = profile?.sponsorPhone?.trim()
    return phone ? { name: profile?.sponsorName?.trim() || undefined, phone } : null
  }, [contacts, profile?.sponsorPhone, profile?.sponsorName])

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
              <KeyringHero cleanDate={profile.cleanDate} />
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
                  />
                ))}
              </div>
            )}

            <TodayRhythm
              dailyCard={dailyCard}
              dateLabel={formatDayLabel(timezone)}
              hour={getHourIn(timezone)}
              discreet={discreet}
              onMorning={completeMorning}
              onMidday={completeMidday}
              onEvening={completeEvening}
            />

            <MeetingsSection soon={meetingsSoon} nextReminder={nextReminder} />

            <PeopleSection sponsor={sponsor} contactCount={contacts.length} discreet={discreet} />

            <StepTrack
              currentStep={stepProgress.currentStep}
              done={stepProgress.done}
              answered={stepProgress.answered}
              questions={stepProgress.questions}
              loading={questionCounts === null}
            />
          </div>
        </main>
      </PullToRefresh>

      <ChallengeCompleteDialog open={isChallengeDialogOpen} onOpenChange={setIsChallengeDialogOpen} onSave={saveChallenge} />
      <RiskSuggestionsSheet signals={activeSignals} open={isRiskSheetOpen} onOpenChange={setIsRiskSheetOpen} />
    </div>
  )
}
