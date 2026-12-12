import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Clock, FileText, Heart, MapPin, MessageCircle, Phone, Shield, Sparkles, Waves, Wind } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RowAnchor, RowButton, RowGlyph, Section } from '@/components/ui/section'
import { SponsorCard } from '@/components/emergency/SponsorCard'
import { MindfulnessPack } from '@/components/emergency/MindfulnessPack'
import { RecommendedTools } from '@/components/emergency/RecommendedTools'
import { ToolFeedbackDialog } from '@/components/emergency/ToolFeedbackDialog'
import { SafetyPlanDialogs } from '@/components/emergency/SafetyPlanDialogs'
import { SceneQuickAccess } from '@/components/scenes/SceneQuickAccess'
import { readTodayPulse } from '@/components/emergency/use-today-pulse'
import {
  BREATHING_CYCLE,
  BREATHING_INSTRUCTION,
  COPING_STRATEGIES,
  CRISIS_LINES,
  GROUNDING_TECHNIQUES,
  type BreathingPhase,
} from '@/components/emergency/emergency-content'

const TIMER_SECONDS = 300
const FEEDBACK_DELAY_MS = 10 * 60 * 1000

const NA_HELPLINE = { name: 'NA Helpline', description: 'Recovery support and information, 24/7', tel: '1300652820', number: '1300 652 820' }
const NA_MEETING_LINE = { tel: '0488811247', number: '0488 811 247' }

function formatTimer(seconds: number): string {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`
}

const glyph = (icon: ReactNode, strong = false) => <RowGlyph strong={strong}>{icon}</RowGlyph>
const ICON = 'h-[1.125rem] w-[1.125rem]'

/** A phone number at the end of a row: mono, so the digits line up down the list. */
function PhoneNumber({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 font-mono text-[0.875rem] font-semibold tracking-[0.02em] text-foreground">{children}</span>
  )
}

/** The trailing state of a tool row: what tapping it will do. */
function ToolState({ open }: { open: boolean }) {
  return (
    <span className={cn('shrink-0 font-mono text-[0.6875rem] tracking-[0.06em]', open ? 'text-foreground' : 'text-muted-foreground')}>
      {open ? 'Close' : 'Open'}
    </span>
  )
}

/** The open part of a tool, set under its row so the member's place on the screen does not jump. */
function ToolPanel({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div id={id} className="mb-3 mt-1 rounded-2xl bg-foreground/[0.04] px-4 py-5">
      {children}
    </div>
  )
}

type ToolKey = 'timer' | 'breathing' | 'grounding' | 'mindfulness' | 'coping-strategies'

const isToolKey = (value: string): value is ToolKey =>
  value === 'timer' || value === 'breathing' || value === 'grounding' || value === 'mindfulness' || value === 'coping-strategies'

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

  const isOpen = (tool: ToolKey) =>
    ({
      timer: timerActive,
      breathing: breathingActive,
      grounding: showGrounding,
      mindfulness: showMindfulness,
      'coping-strategies': showCoping,
    })[tool]

  /** Opens or closes a tool. Opening one logs it, as before; closing does not. */
  const toggleTool = (tool: ToolKey) => {
    const opening = !isOpen(tool)
    if (opening) logToolUse(tool)
    switch (tool) {
      case 'timer':
        if (opening) setTimerActive(true)
        else stopTimer()
        break
      case 'breathing':
        setBreathingActive(opening)
        break
      case 'grounding':
        setShowGrounding(opening)
        break
      case 'mindfulness':
        setShowMindfulness(opening)
        break
      case 'coping-strategies':
        setShowCoping(opening)
        break
    }
  }

  /** A suggested tool opens on this screen and scrolls into view. */
  const pickRecommended = (toolName: string) => {
    if (!isToolKey(toolName)) {
      logToolUse(toolName)
      return
    }
    if (!isOpen(toolName)) toggleTool(toolName)
    requestAnimationFrame(() => document.getElementById(`tool-${toolName}`)?.scrollIntoView({ block: 'center' }))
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

  const toolRow = (tool: ToolKey, testId: string, icon: ReactNode, title: string, detail: string) => (
    <RowButton
      onClick={() => toggleTool(tool)}
      aria-expanded={isOpen(tool)}
      aria-controls={isOpen(tool) ? `tool-${tool}` : undefined}
      testId={testId}
      leading={glyph(icon, isOpen(tool))}
      title={title}
      detail={detail}
      trailing={<ToolState open={isOpen(tool)} />}
    />
  )

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(8rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-7">
        <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Right now</p>
        <h1 className="mt-2 text-[1.75rem] font-bold leading-tight tracking-[-0.02em] text-foreground" data-testid="text-emergency-title">
          You don't have to get through this alone.
        </h1>
        <p className="mt-2 text-base text-muted-foreground">Call someone, or ride it out for five minutes. Either is enough.</p>
      </header>

      <div className="space-y-8">
        {hasSafetyPlan && (
          <RowButton
            onClick={() => setViewerOpen(true)}
            testId="button-safety-plan"
            className="-mt-2"
            leading={glyph(<Shield className={ICON} aria-hidden="true" />, true)}
            title="Open your safety plan"
            detail="Your warning signs, your people, your next steps"
          />
        )}

        <Section id="emergency-call" label="Call someone">
          <SponsorCard
            sponsorName={profile?.sponsorName}
            sponsorPhone={profile?.sponsorPhone}
            onEdit={openSponsorDialog}
            testId="sponsor-card"
          />
          <ul className="mt-1">
            {CRISIS_LINES.map((line) => (
              <li key={line.tel}>
                <RowAnchor
                  href={`tel:${line.tel}`}
                  ariaLabel={`Call ${line.name}, ${line.number}`}
                  testId={line.testId}
                  leading={glyph(<Phone className={ICON} aria-hidden="true" />)}
                  title={line.name}
                  detail={line.description}
                  trailing={<PhoneNumber>{line.number}</PhoneNumber>}
                />
              </li>
            ))}
            <li>
              <RowAnchor
                href={`tel:${NA_HELPLINE.tel}`}
                ariaLabel={`Call the ${NA_HELPLINE.name}, ${NA_HELPLINE.number}`}
                testId="link-na-helpline"
                leading={glyph(<Phone className={ICON} aria-hidden="true" />)}
                title={NA_HELPLINE.name}
                detail={NA_HELPLINE.description}
                trailing={<PhoneNumber>{NA_HELPLINE.number}</PhoneNumber>}
              />
            </li>
          </ul>
        </Section>

        <Section id="emergency-tools" label="Ride it out">
          <RecommendedTools onPick={pickRecommended} />
          <ul>
            <li>
              {toolRow('timer', 'button-timer', <Clock className={ICON} aria-hidden="true" />, 'Wait five minutes', 'A timer to sit it out with')}
              {timerActive && (
                <ToolPanel id="tool-timer">
                  <p className="text-center font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Just wait. This will pass.
                  </p>
                  <p
                    className="mt-3 text-center font-mono text-6xl font-semibold tabular-nums tracking-[-0.02em] text-foreground"
                    role="timer"
                    aria-live="off"
                    data-testid="text-timer"
                  >
                    {formatTimer(timeLeft)}
                  </p>
                  <p className="mt-3 text-center text-[0.9375rem] text-muted-foreground">
                    Breathe, pray, or just be still. The wave peaks and then it drops.
                  </p>
                </ToolPanel>
              )}
            </li>
            <li>
              {toolRow('breathing', 'button-breathing', <Wind className={ICON} aria-hidden="true" />, 'Breathe', 'In for 4, hold for 4, out for 6')}
              {breathingActive && (
                <ToolPanel id="tool-breathing">
                  <p
                    className="text-center font-mono text-7xl font-semibold tabular-nums text-foreground"
                    aria-hidden="true"
                    data-testid="text-breathing-count"
                  >
                    {breathingCount}
                  </p>
                  <p className="mt-2 text-center text-2xl font-bold tracking-[-0.01em] text-foreground" aria-live="polite" data-testid="text-breathing-phase">
                    {breathingPhase.toUpperCase()}
                  </p>
                  <p className="mt-1 text-center text-[0.9375rem] text-muted-foreground">{BREATHING_INSTRUCTION[breathingPhase]}</p>
                  <ol className="mt-4 flex justify-center gap-2 font-mono text-[0.6875rem] tracking-[0.06em]" aria-label="Breathing pattern">
                    {BREATHING_CYCLE.map((step) => (
                      <li
                        key={step.phase}
                        aria-current={breathingPhase === step.phase ? 'step' : undefined}
                        className={cn(
                          'rounded-full px-3 py-1.5',
                          breathingPhase === step.phase ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-muted-foreground',
                        )}
                      >
                        {step.phase} {step.duration}s
                      </li>
                    ))}
                  </ol>
                </ToolPanel>
              )}
            </li>
            <li>
              {toolRow('grounding', 'button-grounding', <Heart className={ICON} aria-hidden="true" />, 'Ground yourself', 'Come back to the room you are in')}
              {showGrounding && (
                <ToolPanel id="tool-grounding">
                  <div className="space-y-6">
                    {GROUNDING_TECHNIQUES.map((technique) => (
                      <div key={technique.title}>
                        <h3 className="text-[0.9375rem] font-semibold text-foreground">{technique.title}</h3>
                        <ol className="mt-2 space-y-2">
                          {technique.steps.map((step, index) => (
                            <li key={index} className="flex gap-3 text-[0.9375rem] leading-snug text-foreground">
                              <span className="w-4 shrink-0 font-mono text-[0.8125rem] text-muted-foreground">{index + 1}</span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                </ToolPanel>
              )}
            </li>
            <li>
              {toolRow('mindfulness', 'button-mindfulness', <Waves className={ICON} aria-hidden="true" />, 'Mindfulness', 'Short guided exercises')}
              {showMindfulness && (
                <div id="tool-mindfulness" className="mb-3 mt-1">
                  <MindfulnessPack />
                </div>
              )}
            </li>
            <li>
              {toolRow('coping-strategies', 'button-coping', <FileText className={ICON} aria-hidden="true" />, 'Ways through a craving', 'A short list to work down')}
              {showCoping && (
                <ToolPanel id="tool-coping-strategies">
                  <ul className="space-y-2.5">
                    {COPING_STRATEGIES.map((strategy, index) => (
                      <li key={index} className="flex gap-3 text-[0.9375rem] leading-snug text-foreground">
                        <span aria-hidden="true" className="mt-[0.5rem] h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/50" />
                        <span>{strategy}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-5 border-t border-border/80 pt-4 text-center text-[0.9375rem] italic text-muted-foreground">
                    This too shall pass. Just for today, I don't have to use.
                  </p>
                </ToolPanel>
              )}
            </li>
          </ul>
        </Section>

        <Section id="emergency-plan" label="Your plan">
          <ul>
            {!hasSafetyPlan && (
              <li>
                <RowButton
                  onClick={() => setBuilderOpen(true)}
                  testId="button-safety-plan"
                  leading={glyph(<Shield className={ICON} aria-hidden="true" />)}
                  title="Make a safety plan"
                  detail="Best done on a steady day, so it is ready on a hard one"
                />
              </li>
            )}
            <li>
              <RowAnchor
                href="https://www.na.org.au/multi/meeting-search/"
                external
                testId="button-find-meeting"
                leading={glyph(<MapPin className={ICON} aria-hidden="true" />)}
                title="Find a meeting near me"
                detail="NA Australia's meeting map, in your browser"
              />
            </li>
            <li>
              <RowAnchor
                href={`tel:${NA_MEETING_LINE.tel}`}
                ariaLabel={`Call the meeting info line, ${NA_MEETING_LINE.number}`}
                testId="link-na-meeting-voice"
                leading={glyph(<Phone className={ICON} aria-hidden="true" />)}
                title="Meeting info line"
                detail="Call for meetings near you"
                trailing={<PhoneNumber>{NA_MEETING_LINE.number}</PhoneNumber>}
              />
            </li>
            <li>
              <RowAnchor
                href={`sms:${NA_MEETING_LINE.tel}`}
                ariaLabel={`Text the meeting info line, ${NA_MEETING_LINE.number}`}
                testId="button-sms-meeting"
                leading={glyph(<MessageCircle className={ICON} aria-hidden="true" />)}
                title="Text for meetings"
                detail={'Send your postcode and state, like "2000 NSW", for meetings in the next 24 hours'}
              />
            </li>
          </ul>
        </Section>

        <Section id="emergency-scenes" label="If you're in a scene">
          <p className="mb-3 flex items-start gap-2 text-[0.9375rem] text-muted-foreground">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            A playbook for the situation you are in, with the steps you set up on a steadier day.
          </p>
          <SceneQuickAccess variant="inline" />
        </Section>

        <Section id="emergency-remember" label="Remember">
          <ul className="space-y-1.5 text-[0.9375rem] leading-relaxed text-muted-foreground">
            <li>Cravings are temporary. They pass.</li>
            <li>You have the tools to get through this.</li>
            <li>Reaching out is strength, not weakness.</li>
            <li>Just for today.</li>
          </ul>
        </Section>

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
