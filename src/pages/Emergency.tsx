import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Clock, FileText, Heart, MapPin, MessageCircle, Phone, Shield, Sparkles, Waves, Wind } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { cn } from '@/lib/utils'
import { RowAnchor, RowButton, RowGlyph, Section } from '@/components/ui/section'
import { SponsorCard } from '@/components/emergency/SponsorCard'
import { MindfulnessPack } from '@/components/emergency/MindfulnessPack'
import { RecommendedTools } from '@/components/emergency/RecommendedTools'
import { SponsorSheet } from '@/components/emergency/SponsorSheet'
import { ToolFeedbackSheet } from '@/components/emergency/ToolFeedbackSheet'
import SafetyPlanSheet from '@/components/safety-plan/SafetyPlanSheet'
import { SceneQuickAccess } from '@/components/scenes/SceneQuickAccess'
import { readTodayPulse } from '@/components/emergency/use-today-pulse'
import { deviceRegion, regionFromTimezone } from '@/components/safety-plan/crisis-resources'
import {
  BREATHING_CYCLE,
  BREATHING_INSTRUCTION,
  COPING_STRATEGIES,
  crisisLinesFor,
  emergencyLineFor,
  GROUNDING_TECHNIQUES,
  naHelplineFor,
  type BreathingPhase,
} from '@/components/emergency/emergency-content'

const TIMER_SECONDS = 300
const FEEDBACK_DELAY_MS = 10 * 60 * 1000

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
  // The profile's zone where there is one, else the phone's: lines for where the member is, not one country for all.
  const region = profile?.timezone ? regionFromTimezone(profile.timezone) : deviceRegion()
  const naHelpline = naHelplineFor(region)
  // Talking lines first, the fellowship's own line next, emergency services last.
  const crisisLines = [...crisisLinesFor(region), ...(naHelpline ? [naHelpline] : []), emergencyLineFor(region)]
  const recordToolUsage = useRecoveryStore((s) => s.recordToolUsage)
  const hasSafetyPlan = useRecoveryStore((s) => !!s.safetyPlan)

  const [timerActive, setTimerActive] = useState(false)
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS)
  const [breathingActive, setBreathingActive] = useState(false)
  const [breathingPhase, setBreathingPhase] = useState<BreathingPhase>('inhale')
  const [breathingCount, setBreathingCount] = useState(4)
  const [showGrounding, setShowGrounding] = useState(false)
  const [showMindfulness, setShowMindfulness] = useState(false)
  const [showCoping, setShowCoping] = useState(false)
  const [sponsorOpen, setSponsorOpen] = useState(false)
  // The last check-in stays mounted after closing, so its sheet can slide away.
  const [feedback, setFeedback] = useState<{ usageId: string; toolName: string } | null>(null)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const feedbackTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const [planOpen, setPlanOpen] = useState(false)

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
      setFeedback({ usageId, toolName })
      setFeedbackOpen(true)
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
            onClick={() => setPlanOpen(true)}
            testId="button-safety-plan"
            className="-mt-2"
            leading={glyph(<Shield className={ICON} aria-hidden="true" />, true)}
            title="Open your safety plan"
            detail="Your people, your reasons, your next steps"
          />
        )}

        <Section id="emergency-call" label="Call someone">
          <SponsorCard
            sponsorName={profile?.sponsorName}
            sponsorPhone={profile?.sponsorPhone}
            onEdit={() => setSponsorOpen(true)}
            testId="sponsor-card"
          />
          <ul className="mt-1">
            {crisisLines.map((line) => (
              <li key={line.testId}>
                <RowAnchor
                  href={line.href}
                  ariaLabel={line.ariaLabel}
                  testId={line.testId}
                  leading={glyph(
                    line.verb === 'Call' ? (
                      <Phone className={ICON} aria-hidden="true" />
                    ) : (
                      <MessageCircle className={ICON} aria-hidden="true" />
                    ),
                  )}
                  title={line.name}
                  detail={line.description}
                  trailing={<PhoneNumber>{line.number}</PhoneNumber>}
                />
              </li>
            ))}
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
                <ToolPanel id="tool-mindfulness">
                  <MindfulnessPack />
                </ToolPanel>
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
                  onClick={() => setPlanOpen(true)}
                  testId="button-safety-plan"
                  leading={glyph(<Shield className={ICON} aria-hidden="true" />)}
                  title="Make a safety plan"
                  detail="Best done on a steady day, so it is ready on a hard one"
                />
              </li>
            )}
            <li>
              <RowAnchor
                href={region === 'AU' ? 'https://www.na.org.au/multi/meeting-search/' : 'https://www.na.org/meetingsearch/'}
                external
                testId="button-find-meeting"
                leading={glyph(<MapPin className={ICON} aria-hidden="true" />)}
                title="Find a meeting near me"
                detail={region === 'AU' ? "NA Australia's meeting map, in your browser" : "NA's worldwide meeting search, in your browser"}
              />
            </li>
            {/* The meeting info line and its text service are NA Australia's, so they show only there. */}
            {region === 'AU' && (
              <>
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
              </>
            )}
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

        <SponsorSheet open={sponsorOpen} onOpenChange={setSponsorOpen} />

        {feedback && (
          <ToolFeedbackSheet
            key={feedback.usageId}
            usageId={feedback.usageId}
            toolName={feedback.toolName}
            open={feedbackOpen}
            onOpenChange={setFeedbackOpen}
          />
        )}

        <SafetyPlanSheet open={planOpen} onOpenChange={setPlanOpen} />
      </div>
    </div>
  )
}
