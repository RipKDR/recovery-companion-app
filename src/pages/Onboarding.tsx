import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Calendar, CircleCheckBig, Globe, Heart, Lock, Shield, Sparkles } from 'lucide-react'
import { useLocation } from 'wouter'
import { FeatureRow } from '@/components/onboarding/FeatureRow'
import SafetyPlanBuilder from '@/components/safety-plan/SafetyPlanBuilder'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { buildCleanDateISO, detectTimezone, getTodayDateKey } from '@/lib/time'
import { useRecoveryStore } from '@/store'
import type { Profile } from '@/store/types'

const TOTAL_STEPS = 4

function StepShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 pb-[calc(5rem+env(safe-area-inset-bottom))] bg-background">
      <Card className="w-full max-w-md">{children}</Card>
    </div>
  )
}

function StepProgress({ step, progress }: { step: number; progress: number }) {
  return (
    <>
      <Progress value={progress} className="h-2" />
      <p className="text-center text-sm text-muted-foreground">
        Step {step} of {TOTAL_STEPS}
      </p>
    </>
  )
}

export default function Onboarding() {
  const [, navigate] = useLocation()
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [cleanDate, setCleanDate] = useState('')
  const [cleanTime, setCleanTime] = useState('00:00')
  const [timezone] = useState(detectTimezone)
  const [todayKey] = useState(() => getTodayDateKey(timezone))
  const [gratitude, setGratitude] = useState('')
  const [isSafetyPlanOpen, setIsSafetyPlanOpen] = useState(false)
  const setProfile = useRecoveryStore((state) => state.setProfile)
  const completeOnboarding = useRecoveryStore((state) => state.completeOnboarding)
  const updateDailyCard = useRecoveryStore((state) => state.updateDailyCard)

  const progress = useMemo(() => ((step - 1) / (TOTAL_STEPS - 1)) * 100, [step])
  const validCleanDateISO = buildCleanDateISO(cleanDate, cleanTime, timezone)

  const finish = () => {
    const builtCleanDate = buildCleanDateISO(cleanDate, cleanTime, timezone)
    if (!builtCleanDate) return
    const profile: Profile = {
      id: `user_${Date.now()}`,
      name: name.trim(),
      cleanDate: builtCleanDate,
      timezone,
      hasPasscode: false,
    }
    setProfile(profile)
    if (gratitude.trim()) {
      updateDailyCard(getTodayDateKey(timezone), { gratitudeItems: [gratitude.trim()] })
    }
    completeOnboarding()
    navigate('/')
  }

  if (step === 1) {
    return (
      <StepShell>
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Heart className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl font-semibold">Recovery Companion</CardTitle>
          <CardDescription className="text-base mt-3">Your private, offline-first companion for recovery.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <FeatureRow variant="plain" icon={Lock} title="100% Private" description="Your data never leaves your device" />
            <FeatureRow variant="plain" icon={Globe} title="No sign-up" description="Start using immediately" />
            <FeatureRow variant="plain" icon={Calendar} title="Works offline" description="Access anytime, anywhere" />
          </div>
          <div className="pt-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">What should we call you?</Label>
              <Input
                id="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="First name or nickname"
                autoFocus
                data-testid="input-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="clean-date">When did you start your recovery?</Label>
              <div className="grid grid-cols-2 gap-2">
                <Input
                  id="clean-date"
                  type="date"
                  value={cleanDate}
                  onChange={(event) => setCleanDate(event.target.value)}
                  min="1900-01-01"
                  max={todayKey}
                  data-testid="input-clean-date"
                />
                <Input
                  id="clean-time"
                  type="time"
                  value={cleanTime}
                  onChange={(event) => setCleanTime(event.target.value)}
                  data-testid="input-clean-time"
                />
              </div>
              {cleanDate && !validCleanDateISO && (
                <p className="text-xs text-destructive">Enter a valid date on or before today.</p>
              )}
            </div>
          </div>
          <Button
            className="w-full h-11 mt-6"
            onClick={() => setStep(2)}
            disabled={!name.trim() || !validCleanDateISO}
            data-testid="button-continue-step-1"
          >
            Continue
          </Button>
        </CardContent>
      </StepShell>
    )
  }

  if (step === 2) {
    return (
      <StepShell>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Sparkles className="h-6 w-6 text-primary" />
            <CardTitle className="text-xl font-semibold">Quick Win</CardTitle>
          </div>
          <CardDescription>Name one thing you're grateful for right now</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Textarea
              value={gratitude}
              onChange={(event) => setGratitude(event.target.value)}
              placeholder="My sobriety, my family, this moment..."
              className="resize-none min-h-[100px]"
              autoFocus
              data-testid="input-gratitude"
            />
            <p className="text-xs text-muted-foreground">
              Gratitude builds positive habits and helps you see the good in recovery
            </p>
          </div>
          <StepProgress step={step} progress={progress} />
          <div className="flex gap-3 pt-4">
            <Button variant="outline" onClick={() => setStep(3)} className="flex-1">
              Skip
            </Button>
            <Button onClick={() => setStep(3)} className="flex-1" data-testid="button-continue-step-2">
              Continue
            </Button>
          </div>
        </CardContent>
      </StepShell>
    )
  }

  if (step === 3) {
    return (
      <>
        <StepShell>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Shield className="h-6 w-6 text-primary" />
              <CardTitle className="text-xl font-semibold">Create Your Safety Plan</CardTitle>
            </div>
            <CardDescription>
              Build a personalized safety plan for when things get tough. You can skip this and create it later.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3 text-sm">
              <FeatureRow icon={Shield} title="People to contact" description="Your sponsor, recovery friends, crisis lines" />
              <FeatureRow icon={Heart} title="Reasons not to use" description="Your own words about why you stay clean" />
              <FeatureRow icon={Sparkles} title="Actions before using" description="What to do when cravings hit" />
            </div>
            <StepProgress step={step} progress={progress} />
            <div className="flex gap-3 pt-4">
              <Button variant="outline" onClick={() => setStep(4)} className="flex-1">
                Skip for Now
              </Button>
              <Button onClick={() => setIsSafetyPlanOpen(true)} className="flex-1" data-testid="button-create-safety-plan">
                Create Plan
              </Button>
            </div>
          </CardContent>
        </StepShell>
        {/* The original rendered this dialog in a branch that never ran, so Create Plan did nothing. Fixed here. */}
        <Dialog open={isSafetyPlanOpen} onOpenChange={setIsSafetyPlanOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
            <SafetyPlanBuilder
              onComplete={() => {
                setIsSafetyPlanOpen(false)
                setStep(4)
              }}
              onCancel={() => {
                setIsSafetyPlanOpen(false)
                setStep(4)
              }}
            />
          </DialogContent>
        </Dialog>
      </>
    )
  }

  return (
    <StepShell>
      <CardHeader className="text-center">
        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <CircleCheckBig className="h-8 w-8 text-primary" />
        </div>
        <CardTitle className="text-2xl font-semibold">You're All Set!</CardTitle>
        <CardDescription className="text-base mt-3">Here's what you can do:</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3 text-sm">
          <FeatureRow variant="card-hover" icon={CircleCheckBig} title="Track your clean time" description="See your progress every day" />
          <FeatureRow variant="card-hover" icon={Sparkles} title="Journal your thoughts" description="Record your recovery journey" />
          <FeatureRow variant="card-hover" icon={Heart} title="Work the steps" description="Guided recovery program" />
        </div>
        <Progress value={100} className="h-2" />
        <p className="text-center text-sm text-muted-foreground">Complete!</p>
        <Button className="w-full h-11 mt-6" onClick={finish} data-testid="button-finish-onboarding">
          Start My Recovery Journey
        </Button>
      </CardContent>
    </StepShell>
  )
}
