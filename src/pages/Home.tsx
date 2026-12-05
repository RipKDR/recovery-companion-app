import { useCallback, useEffect, useMemo, useState } from 'react'
import { Clock, Sparkles } from 'lucide-react'
import { useLocation } from 'wouter'
import { MilestoneDialog } from '@/components/MilestoneDialog'
import { ChallengeCompleteDialog } from '@/components/home/ChallengeCompleteDialog'
import { CleanTimeCard } from '@/components/home/CleanTimeCard'
import { CollapsibleSection } from '@/components/home/CollapsibleSection'
import { EveningInventoryCard, type StayedCleanAnswer, type StayedConnected } from '@/components/home/EveningInventoryCard'
import { MeetingRow } from '@/components/home/MeetingRow'
import { MiddayPulseCheck } from '@/components/home/MiddayPulseCheck'
import { MorningIntentionCard } from '@/components/home/MorningIntentionCard'
import { PullToRefresh } from '@/components/home/PullToRefresh'
import { RiskSignalCard } from '@/components/home/RiskSignalCard'
import { RiskSuggestionsSheet } from '@/components/home/RiskSuggestionsSheet'
import { StepProgressCards } from '@/components/home/StepProgressCards'
import { TodayCheckIn } from '@/components/home/TodayCheckIn'
import { TodayShortcuts } from '@/components/home/TodayShortcuts'
import { getTodaysChallenge, type Challenge } from '@/components/home/challenges'
import { getMeetingsStartingSoon, getNextReminder } from '@/components/home/meetings'
import { SceneQuickAccess } from '@/components/scenes/SceneQuickAccess'
import { ShareBadge } from '@/components/share-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  checkNewAchievements,
  checkSobrietyMilestone,
  checkStreakMilestone,
  type Achievement,
  type Milestone,
} from '@/lib/achievements'
import { loadAllSteps } from '@/lib/content-loader'
import { getTodayDateKey } from '@/lib/time'
import { useRecoveryStore } from '@/store'

const MILESTONE_STREAKS = ['journaling', 'dailyCards', 'meetings', 'stepWork'] as const
const TOTAL_STEPS = 12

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
  const updateDailyCard = useRecoveryStore((state) => state.updateDailyCard)
  const setMorningIntention = useRecoveryStore((state) => state.setMorningIntention)
  const setMiddayPulseCheck = useRecoveryStore((state) => state.setMiddayPulseCheck)
  const setEveningInventory = useRecoveryStore((state) => state.setEveningInventory)
  const getStepAnswers = useRecoveryStore((state) => state.getStepAnswers)
  const stepAnswers = useRecoveryStore((state) => state.stepAnswers)
  const streaks = useRecoveryStore((state) => state.streaks)
  const checkAllStreaks = useRecoveryStore((state) => state.checkAllStreaks)
  const celebratedMilestones = useRecoveryStore((state) => state.celebratedMilestones)
  const celebrateMilestone = useRecoveryStore((state) => state.celebrateMilestone)
  const unlockAchievement = useRecoveryStore((state) => state.unlockAchievement)
  const completeChallenge = useRecoveryStore((state) => state.completeChallenge)
  const trackAnalyticsEvent = useRecoveryStore((state) => state.trackAnalyticsEvent)
  const awardPoints = useRecoveryStore((state) => state.awardPoints)
  const detectRiskSignals = useRecoveryStore((state) => state.detectRiskSignals)
  const dismissRiskSignal = useRecoveryStore((state) => state.dismissRiskSignal)
  const riskSignals = useRecoveryStore((state) => state.riskSignals)
  const meetingCache = useRecoveryStore((state) => state.meetingCache)
  const meetings = useRecoveryStore((state) => state.meetings)
  const getFavoriteMeetings = useRecoveryStore((state) => state.getFavoriteMeetings)
  const getMeetingsWithReminders = useRecoveryStore((state) => state.getMeetingsWithReminders)
  const [, navigate] = useLocation()

  const [questionCounts, setQuestionCounts] = useState<Map<number, number>>(new Map())
  const [isRiskSheetOpen, setIsRiskSheetOpen] = useState(false)
  const [milestone, setMilestone] = useState<Milestone | null>(null)
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  // The original never opens this dialog (no setter sets it true); kept wired for parity.
  const [isChallengeDialogOpen, setIsChallengeDialogOpen] = useState(false)

  const activeSignals = useMemo(
    () => Object.values(riskSignals || {}).filter((signal) => !signal.dismissedAtISO),
    [riskSignals],
  )
  const today = useMemo(() => getTodayDateKey(profile?.timezone || 'Australia/Melbourne'), [profile?.timezone])
  const dailyCard = dailyCards[today]

  useEffect(() => {
    loadAllSteps().then((steps) => {
      const counts = new Map<number, number>()
      steps.forEach((content, stepNumber) => {
        const questions = content.questions
        counts.set(stepNumber, Array.isArray(questions) ? questions.length : 0)
      })
      setQuestionCounts(counts)
    })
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
    if (!profile?.cleanDate) return
    const celebrated = celebratedMilestones || {}
    const sobriety = checkSobrietyMilestone(profile.cleanDate, celebrated)
    if (sobriety) {
      setMilestone(sobriety)
      return
    }
    for (const type of MILESTONE_STREAKS) {
      const streakMilestone = checkStreakMilestone(streaks[type].current, type, celebrated)
      if (streakMilestone) {
        setMilestone(streakMilestone)
        return
      }
    }
  }, [profile?.cleanDate, celebratedMilestones, streaks])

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
        setMilestone(
          (current) =>
            current ?? {
              id: achievement.id,
              type: 'achievement',
              milestone: achievement.id,
              title,
              message: achievementText(achievement, 'description'),
            },
        )
      })
    })
    // Re-checks when streaks, clean date or step answers change, as in the original.
  }, [streaks, profile?.cleanDate, stepAnswers, unlockAchievement, trackAnalyticsEvent, awardPoints])

  const closeMilestone = () => {
    if (!milestone) return
    celebrateMilestone({
      id: milestone.id,
      type: milestone.type,
      milestone: milestone.milestone,
      celebratedAtISO: new Date().toISOString(),
    })
    trackAnalyticsEvent('milestone_celebrated', { type: milestone.type, milestone: milestone.milestone })
    setMilestone(null)
  }

  const stepProgress = useMemo(() => {
    let currentStep = 1
    for (let step = 1; step <= TOTAL_STEPS; step++) {
      const answered = getStepAnswers(step).filter((answer) => answer.answer.trim()).length
      if (answered < (questionCounts.get(step) || 0)) {
        currentStep = step
        break
      }
      currentStep = step + 1
    }
    const stepsDone = Array.from({ length: TOTAL_STEPS }, (_, index) => index + 1).filter((step) => {
      const total = questionCounts.get(step) || 0
      return total > 0 && getStepAnswers(step).filter((answer) => answer.answer.trim()).length === total
    }).length
    return { currentStep: Math.min(currentStep, TOTAL_STEPS), stepsDone }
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

  const meetingsSoon = useMemo(
    () => getMeetingsStartingSoon(meetingCache, getFavoriteMeetings()),
    [meetingCache, getFavoriteMeetings, meetings],
  )
  const nextReminder = useMemo(() => getNextReminder(getMeetingsWithReminders()), [getMeetingsWithReminders, meetings])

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
        <main id="main-content" role="main" className="max-w-2xl mx-auto px-6 py-8 space-y-6" aria-live="polite" aria-atomic="true">
          {activeSignals.length > 0 && (
            <div className="space-y-3">
              {activeSignals.map((signal) => (
                <RiskSignalCard key={signal.id} signal={signal} onDismiss={() => dismissRiskSignal(signal.id)} />
              ))}
            </div>
          )}

          <section className="flex items-center gap-3">
            <Sparkles className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-2xl font-bold text-foreground">Welcome back</h1>
              <p className="text-sm text-muted-foreground mt-1">
                This space keeps the next right moves visible, not overwhelming.
              </p>
            </div>
          </section>

          {profile?.cleanDate && (
            <section aria-labelledby="sobriety-heading">
              <h2 id="sobriety-heading" className="sr-only">
                Your Clean Time
              </h2>
              <CleanTimeCard cleanDate={profile.cleanDate} nextMilestone={30} />
            </section>
          )}

          <section aria-labelledby="step-progress-heading">
            <h2 id="step-progress-heading" className="sr-only">
              Step Progress
            </h2>
            <StepProgressCards currentStep={stepProgress.currentStep} totalSteps={TOTAL_STEPS} stepsDone={stepProgress.stepsDone} />
          </section>

          <section aria-labelledby="shortcuts-heading">
            <h2 id="shortcuts-heading" className="sr-only">
              Today Shortcuts
            </h2>
            <TodayShortcuts currentStep={stepProgress.currentStep} />
          </section>

          {meetingsSoon.length > 0 && (
            <section aria-labelledby="meetings-soon-heading">
              <h2 id="meetings-soon-heading" className="sr-only">
                Meetings Starting Soon
              </h2>
              <Card className="border-primary/20 bg-primary/5">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Clock className="h-5 w-5 text-primary" />
                        Meetings Starting Soon
                      </CardTitle>
                      <CardDescription>
                        {meetingsSoon.length} meeting{meetingsSoon.length !== 1 ? 's' : ''} in the next hour
                      </CardDescription>
                    </div>
                    <Badge variant="secondary">{meetingsSoon.length}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {meetingsSoon.slice(0, 3).map((meeting) => (
                    <MeetingRow key={meeting.id} meeting={meeting} onClick={() => navigate('/meetings?tab=finder')} />
                  ))}
                  {meetingsSoon.length > 3 && (
                    <Button variant="ghost" size="sm" className="w-full" onClick={() => navigate('/meetings?tab=finder')}>
                      View all ({meetingsSoon.length})
                    </Button>
                  )}
                </CardContent>
              </Card>
            </section>
          )}

          {nextReminder && (
            <section aria-labelledby="next-reminder-heading">
              <h2 id="next-reminder-heading" className="sr-only">
                Next Meeting Reminder
              </h2>
              <Card className="border-primary/20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4" />
                    Next Reminder
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="font-medium">{nextReminder.meeting.name}</div>
                    <div className="text-sm text-muted-foreground">
                      Reminder in {Math.floor(nextReminder.minutesUntil / 60)}h {nextReminder.minutesUntil % 60}m
                    </div>
                    <Button variant="outline" size="sm" onClick={() => navigate('/meetings?tab=reminders')} className="w-full">
                      Manage Reminders
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </section>
          )}

          <CollapsibleSection
            title="Recovery Rhythm"
            defaultOpen
            icon={<Sparkles className="h-4 w-4" />}
            action={dailyCard && <ShareBadge itemType="daily-entry" itemId={today} size="sm" />}
          >
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Three quick check-ins to build your daily recovery habit</p>
              <MorningIntentionCard dailyCard={dailyCard} onComplete={completeMorning} />
              <MiddayPulseCheck dailyCard={dailyCard} onComplete={completeMidday} />
              <EveningInventoryCard dailyCard={dailyCard} onComplete={completeEvening} />
              {streaks.recoveryRhythm.current > 0 && (
                <div className="pt-2 border-t">
                  <div className="flex items-center gap-2 text-sm">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="font-medium">
                      {streaks.recoveryRhythm.current} day{streaks.recoveryRhythm.current !== 1 ? 's' : ''} of complete rhythm
                    </span>
                  </div>
                </div>
              )}
            </div>
          </CollapsibleSection>

          <CollapsibleSection title="Today's Check-in" icon={<Sparkles className="h-4 w-4" />}>
            <TodayCheckIn
              morningCompleted={dailyCard?.morningCompleted || false}
              eveningCompleted={dailyCard?.eveningCompleted || false}
              onMorningClick={() => updateDailyCard(today, { morningCompleted: !dailyCard?.morningCompleted })}
              onEveningClick={() => updateDailyCard(today, { eveningCompleted: !dailyCard?.eveningCompleted })}
            />
          </CollapsibleSection>
        </main>
      </PullToRefresh>

      <MilestoneDialog open={Boolean(milestone)} onOpenChange={(open) => !open && closeMilestone()} milestone={milestone} />
      <ChallengeCompleteDialog open={isChallengeDialogOpen} onOpenChange={setIsChallengeDialogOpen} onSave={saveChallenge} />
      <RiskSuggestionsSheet signals={activeSignals} open={isRiskSheetOpen} onOpenChange={setIsRiskSheetOpen} />
      <SceneQuickAccess variant="fab" />
    </div>
  )
}
