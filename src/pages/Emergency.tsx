import { useEffect, useRef, useState } from 'react'
import {
  CircleAlert,
  Clock,
  FileText,
  Heart,
  LoaderCircle,
  MessageCircle,
  Phone,
  Shield,
  Sparkles,
  Users,
  Waves,
} from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { SponsorCard } from '@/components/emergency/SponsorCard'
import { MindfulnessPack } from '@/components/emergency/MindfulnessPack'
import { RecommendedTools } from '@/components/emergency/RecommendedTools'
import { ToolFeedbackDialog } from '@/components/emergency/ToolFeedbackDialog'
import { SafetyPlanDialogs, SafetyPlanFab } from '@/components/emergency/SafetyPlanDialogs'
import { SceneQuickAccess } from '@/components/scenes/SceneQuickAccess'
import { readTodayPulse } from '@/components/emergency/use-today-pulse'
import {
  BREATHING_COLOR,
  BREATHING_CYCLE,
  BREATHING_INSTRUCTION,
  COPING_STRATEGIES,
  CRISIS_LINES,
  GROUNDING_TECHNIQUES,
  type BreathingPhase,
} from '@/components/emergency/emergency-content'

const TIMER_SECONDS = 300
const FEEDBACK_DELAY_MS = 10 * 60 * 1000

function formatTimer(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`
}

function HotlineRow({ name, description, tel, number, testId }: (typeof CRISIS_LINES)[number]) {
  return (
    <div className="flex justify-between items-start gap-4">
      <div className="flex-1">
        <div className="font-semibold">{name}</div>
        <div className="text-sm text-muted-foreground">{description}</div>
      </div>
      <a
        href={`tel:${tel}`}
        className="text-primary font-bold hover:underline text-lg whitespace-nowrap"
        data-testid={testId}
      >
        {number}
      </a>
    </div>
  )
}

interface ToolButtonProps {
  active: boolean
  onClick: () => void
  testId: string
  icon: React.ReactNode
  label: string
}

function ToolButton({ active, onClick, testId, icon, label }: ToolButtonProps) {
  return (
    <Button variant={active ? 'default' : 'outline'} className="h-24 flex-col gap-2" onClick={onClick} data-testid={testId}>
      {icon}
      <span className="font-medium">{label}</span>
    </Button>
  )
}

export default function Emergency() {
  const profile = useRecoveryStore((s) => s.profile)
  const updateProfile = useRecoveryStore((s) => s.updateProfile)
  const recordToolUsage = useRecoveryStore((s) => s.recordToolUsage)
  const hasSafetyPlan = useRecoveryStore((s) => !!s.safetyPlan)
  const { toast } = useToast()

  const [timerActive, setTimerActive] = useState(false)
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS)
  const [breathingActive, setBreathingActive] = useState(false)
  const [breathingPhase, setBreathingPhase] = useState<BreathingPhase>('inhale')
  const [breathingCount, setBreathingCount] = useState(4)
  const [showGrounding, setShowGrounding] = useState(false)
  const [showMindfulness, setShowMindfulness] = useState(false)
  const [showCoping, setShowCoping] = useState(false)
  const [sponsorDialogOpen, setSponsorDialogOpen] = useState(false)
  const [sponsorName, setSponsorName] = useState('')
  const [sponsorPhone, setSponsorPhone] = useState('')
  const [feedbackUsageId, setFeedbackUsageId] = useState<string | null>(null)
  const [feedbackToolName, setFeedbackToolName] = useState('')
  const feedbackTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const [viewerOpen, setViewerOpen] = useState(false)
  const [builderOpen, setBuilderOpen] = useState(false)

  useEffect(() => {
    if (!timerActive) return
    const interval = setInterval(() => {
      setTimeLeft((seconds) => {
        if (seconds <= 1) {
          clearInterval(interval)
          setTimerActive(false)
          return TIMER_SECONDS
        }
        return seconds - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [timerActive])

  useEffect(() => {
    if (!breathingActive) return
    let phaseIndex = 0
    let count = BREATHING_CYCLE[0].duration
    setBreathingPhase(BREATHING_CYCLE[0].phase)
    setBreathingCount(count)
    const interval = setInterval(() => {
      count--
      setBreathingCount(count)
      if (count === 0) {
        phaseIndex = (phaseIndex + 1) % BREATHING_CYCLE.length
        count = BREATHING_CYCLE[phaseIndex].duration
        setBreathingPhase(BREATHING_CYCLE[phaseIndex].phase)
        setBreathingCount(count)
      }
    }, 1000)
    return () => clearInterval(interval)
  }, [breathingActive])

  useEffect(() => {
    const timers = feedbackTimers.current
    return () => {
      timers.forEach((timer) => clearTimeout(timer))
      timers.clear()
    }
  }, [])

  /** Logs the tool use and asks "Did it help?" 10 minutes later. */
  const logToolUse = (toolName: string) => {
    const usageId = recordToolUsage(toolName, readTodayPulse())
    const existing = feedbackTimers.current.get(usageId)
    if (existing) clearTimeout(existing)
    const timer = setTimeout(() => {
      setFeedbackUsageId(usageId)
      setFeedbackToolName(toolName)
      feedbackTimers.current.delete(usageId)
    }, FEEDBACK_DELAY_MS)
    feedbackTimers.current.set(usageId, timer)
  }

  const stopTimer = () => {
    setTimerActive(false)
    setTimeLeft(TIMER_SECONDS)
  }

  const openSponsorDialog = () => {
    setSponsorName(profile?.sponsorName || '')
    setSponsorPhone(profile?.sponsorPhone || '')
    setSponsorDialogOpen(true)
  }
  const saveSponsor = () => {
    updateProfile({ sponsorName: sponsorName.trim() || undefined, sponsorPhone: sponsorPhone.trim() || undefined })
    toast({ title: 'Sponsor info saved', description: 'Your sponsor contact information has been updated.' })
    setSponsorDialogOpen(false)
  }

  return (
    <div className="max-w-3xl mx-auto px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-8">
      <header className="text-center mb-8">
        <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <CircleAlert className="h-8 w-8 text-destructive" />
        </div>
        <h1 className="text-3xl font-semibold text-foreground mb-2" data-testid="text-emergency-title">
          Emergency Help
        </h1>
        <p className="text-base text-muted-foreground">You're not alone. Help is available right now.</p>
      </header>

      <div className="space-y-6">
        {hasSafetyPlan ? (
          <Card className="bg-primary/10 border-primary/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <Shield className="h-5 w-5" />
                Your Safety Plan
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Your personalized safety plan is ready. Open it when you need support.
              </p>
              <Button onClick={() => setViewerOpen(true)} className="w-full min-h-[44px]" size="lg">
                <Shield className="h-5 w-5 mr-2" />
                Open Safety Plan
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <Shield className="h-5 w-5" />
                Create Your Safety Plan
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Build a personalized safety plan when you're stable. It will be ready when you need it most.
              </p>
              <Button onClick={() => setBuilderOpen(true)} className="w-full min-h-[44px]" size="lg">
                <Shield className="h-5 w-5 mr-2" />
                Create Safety Plan
              </Button>
            </CardContent>
          </Card>
        )}

        <RecommendedTools />

        <Card className="bg-destructive/5 border-destructive/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <Phone className="h-5 w-5" />
              Crisis Lines - Available 24/7
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {CRISIS_LINES.map((line) => (
              <HotlineRow key={line.tel} {...line} />
            ))}
          </CardContent>
        </Card>

        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-primary">
              <Users className="h-5 w-5" />
              NA Australia Fellowship Support
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <HotlineRow
              name="NA Helpline"
              description="24/7 recovery support and information"
              tel="1300652820"
              number="1300 652 820"
              testId="link-na-helpline"
            />
            <Separator />
            <div className="space-y-2">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                  <div className="font-semibold">Meeting Info Line</div>
                  <div className="text-sm text-muted-foreground">Call or SMS for nearby meetings</div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <a
                    href="tel:0488811247"
                    className="text-primary font-bold hover:underline text-lg whitespace-nowrap"
                    data-testid="link-na-meeting-voice"
                  >
                    0488 811 247
                  </a>
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <Button size="sm" variant="outline" asChild data-testid="button-sms-meeting">
                  <a href="sms:0488811247">
                    <MessageCircle className="h-4 w-4 mr-2" />
                    SMS for Meetings
                  </a>
                </Button>
              </div>
              <div className="text-xs text-muted-foreground mt-2 p-3 bg-muted/30 rounded-md">
                <strong>SMS Tip:</strong> Text your postcode and state (e.g., "2000 NSW") to receive a list of meetings
                in your area within the next 24 hours.
              </div>
            </div>
          </CardContent>
        </Card>

        <SponsorCard
          sponsorName={profile?.sponsorName}
          sponsorPhone={profile?.sponsorPhone}
          onEdit={openSponsorDialog}
          testId="sponsor-card"
        />

        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Recovery Scenes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Open a situation-specific playbook for your current moment. These scenes help you navigate high-risk
              situations with prepared actions.
            </p>
            <SceneQuickAccess variant="inline" />
          </CardContent>
        </Card>

        <Button variant="default" size="lg" className="w-full h-16 text-lg" asChild data-testid="button-find-meeting">
          <a href="https://www.na.org.au/multi/searchable-map/" target="_blank" rel="noopener noreferrer">
            <Users className="h-6 w-6 mr-3" />
            Find NA Meeting Near Me
          </a>
        </Button>

        <div className="grid gap-4 sm:grid-cols-2">
          <ToolButton
            active={timerActive}
            onClick={() => {
              if (timerActive) stopTimer()
              else {
                logToolUse('timer')
                setTimerActive(true)
              }
            }}
            testId="button-timer"
            icon={timerActive ? <LoaderCircle className="h-8 w-8 animate-spin" /> : <Clock className="h-8 w-8" />}
            label={timerActive ? 'Stop Timer' : '5 Minute Timer'}
          />
          <ToolButton
            active={breathingActive}
            onClick={() => {
              if (!breathingActive) logToolUse('breathing')
              setBreathingActive(!breathingActive)
            }}
            testId="button-breathing"
            icon={<Heart className="h-8 w-8" />}
            label={breathingActive ? 'Stop Breathing' : 'Breathing Exercise'}
          />
          <ToolButton
            active={showGrounding}
            onClick={() => {
              if (!showGrounding) logToolUse('grounding')
              setShowGrounding(!showGrounding)
            }}
            testId="button-grounding"
            icon={<Users className="h-8 w-8" />}
            label="Grounding Techniques"
          />
          <ToolButton
            active={showMindfulness}
            onClick={() => {
              if (!showMindfulness) logToolUse('mindfulness')
              setShowMindfulness(!showMindfulness)
            }}
            testId="button-mindfulness"
            icon={<Waves className="h-8 w-8" />}
            label="Mindfulness Pack"
          />
          <ToolButton
            active={showCoping}
            onClick={() => {
              if (!showCoping) logToolUse('coping-strategies')
              setShowCoping(!showCoping)
            }}
            testId="button-coping"
            icon={<FileText className="h-8 w-8" />}
            label="Coping Strategies"
          />
        </div>

        {timerActive && (
          <Card className="border-primary bg-primary/5">
            <CardHeader>
              <CardTitle className="text-center">Just Wait - This Will Pass</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-7xl font-bold text-center text-primary mb-4" data-testid="text-timer">
                {formatTimer(timeLeft)}
              </div>
              <p className="text-center text-muted-foreground mb-4">You're doing great. Ride this wave. It will pass.</p>
              <div className="text-center text-sm text-muted-foreground">
                Use this time to breathe, pray, or just be still.
              </div>
            </CardContent>
          </Card>
        )}

        {breathingActive && (
          <Card className="border-primary transition-colors duration-1000">
            <CardHeader>
              <CardTitle className="text-center">Box Breathing Exercise</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div
                className={`text-8xl font-bold text-center transition-colors duration-500 ${BREATHING_COLOR[breathingPhase]}`}
                data-testid="text-breathing-count"
              >
                {breathingCount}
              </div>
              <div className="text-center space-y-2">
                <div className="text-2xl font-semibold" data-testid="text-breathing-phase">
                  {breathingPhase.toUpperCase()}
                </div>
                <div className="text-muted-foreground">{BREATHING_INSTRUCTION[breathingPhase]}</div>
              </div>
              <div className="flex justify-center gap-2">
                <Badge variant={breathingPhase === 'inhale' ? 'default' : 'outline'}>Inhale 4s</Badge>
                <Badge variant={breathingPhase === 'hold' ? 'default' : 'outline'}>Hold 4s</Badge>
                <Badge variant={breathingPhase === 'exhale' ? 'default' : 'outline'}>Exhale 6s</Badge>
              </div>
            </CardContent>
          </Card>
        )}

        {showMindfulness && <MindfulnessPack />}

        {showGrounding && (
          <div className="space-y-4">
            <h2 className="text-xl font-semibold">Grounding Techniques</h2>
            <p className="text-muted-foreground text-sm">
              These exercises help you reconnect with the present moment and calm your nervous system.
            </p>
            {GROUNDING_TECHNIQUES.map((technique) => (
              <Card key={technique.title}>
                <CardHeader>
                  <CardTitle className="text-lg">{technique.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-2">
                    {technique.steps.map((step, index) => (
                      <li key={index} className="flex gap-3">
                        <span className="font-semibold text-primary">{index + 1}.</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {showCoping && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Coping Strategies for Cravings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">Remember these strategies when you're struggling:</p>
              <ul className="space-y-2">
                {COPING_STRATEGIES.map((strategy, index) => (
                  <li key={index} className="flex gap-3 items-start">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                    <span>{strategy}</span>
                  </li>
                ))}
              </ul>
              <Separator className="my-4" />
              <div className="text-center text-sm text-muted-foreground italic">
                "This too shall pass. Just for today, I don't have to use."
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="bg-muted/30">
          <CardContent className="pt-6">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Heart className="h-4 w-4 text-primary" />
              Remember
            </h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>• Cravings are temporary - they will pass</p>
              <p>• You have the tools to get through this</p>
              <p>• Reaching out is a sign of strength, not weakness</p>
              <p>• One day at a time - you've got this</p>
            </div>
          </CardContent>
        </Card>

        <Dialog open={sponsorDialogOpen} onOpenChange={setSponsorDialogOpen}>
          <DialogContent data-testid="dialog-sponsor">
            <DialogHeader>
              <DialogTitle>Sponsor Contact Info</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="sponsor-name">Sponsor Name</Label>
                <Input
                  id="sponsor-name"
                  value={sponsorName}
                  onChange={(e) => setSponsorName(e.target.value)}
                  placeholder="Enter sponsor's name"
                  data-testid="input-sponsor-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sponsor-phone">Phone Number</Label>
                <Input
                  id="sponsor-phone"
                  type="tel"
                  value={sponsorPhone}
                  onChange={(e) => setSponsorPhone(e.target.value)}
                  placeholder="Enter phone number"
                  data-testid="input-sponsor-phone"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setSponsorDialogOpen(false)} data-testid="button-cancel">
                Cancel
              </Button>
              <Button onClick={saveSponsor} data-testid="button-save">
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {feedbackUsageId && (
          <ToolFeedbackDialog
            usageId={feedbackUsageId}
            toolName={feedbackToolName}
            open={!!feedbackUsageId}
            onOpenChange={(open) => {
              if (!open) {
                setFeedbackUsageId(null)
                setFeedbackToolName('')
              }
            }}
          />
        )}

        <SafetyPlanFab />
        <SafetyPlanDialogs
          viewerOpen={viewerOpen}
          onViewerOpenChange={setViewerOpen}
          builderOpen={builderOpen}
          onBuilderOpenChange={setBuilderOpen}
        />
      </div>
    </div>
  )
}
