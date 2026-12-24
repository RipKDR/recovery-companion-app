import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Lock, Pause, Play, RotateCcw, Volume2 } from 'lucide-react'
import { Section } from '@/components/ui/section'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import { BUZZERS, buzzerById, createTimerAudio, isUnlocked, playWarning, previewBuzzer, type Buzzer } from './buzzers'

const LENGTHS = [120, 180, 300, 420, 600]
const DEFAULT_LENGTH = 180
const WARN_AT_MS = 60_000
const RING = 2 * Math.PI * 108

type Phase = 'idle' | 'running' | 'paused' | 'done'

/** Arrow, Home and End move between enabled radios in the group and choose the one focused. */
function moveRadioSelection(event: KeyboardEvent<HTMLButtonElement>) {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
  const group = event.currentTarget.closest('[role="radiogroup"]')
  if (!group) return
  const radios = Array.from(group.querySelectorAll<HTMLButtonElement>('[role="radio"]:not([aria-disabled="true"]):not(:disabled)'))
  const current = radios.indexOf(event.currentTarget)
  if (current < 0 || radios.length === 0) return
  event.preventDefault()
  const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
  const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
  const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? radios.length - 1 : forward ? (current + 1) % radios.length : backward ? (current - 1 + radios.length) % radios.length : current
  if (nextIndex === current) return
  radios[nextIndex].focus()
  radios[nextIndex].click()
}

function clock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function spoken(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  const parts = [minutes ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : '', seconds ? `${seconds} seconds` : '']
  return parts.filter(Boolean).join(' ') || '0 seconds'
}

/** Keeps the screen awake while a share is timed, where the phone allows it. */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let sentinel: WakeLockSentinel | null = null
    let released = false
    navigator.wakeLock
      .request('screen')
      .then((lock) => {
        if (released) void lock.release()
        else sentinel = lock
      })
      .catch(() => {
        // Battery saver or an unsupported browser: the timer still runs.
      })
    return () => {
      released = true
      void sentinel?.release()
    }
  }, [active])
}

/**
 * For whoever keeps time at a meeting: pick a share length, start it, and a buzzer goes when it is up, with a soft pip
 * a minute before. More buzzers open up as meetings are logged.
 */
export function ShareTimer() {
  const settings = useRecoveryStore((s) => s.settings)
  const updateSettings = useRecoveryStore((s) => s.updateSettings)
  const meetingsLogged = useRecoveryStore((s) => s.meetings?.length ?? 0)
  const length = settings.shareTimerSeconds ?? DEFAULT_LENGTH
  const chosen = buzzerById(settings.shareTimerBuzzer)
  const buzzer = isUnlocked(chosen, meetingsLogged) ? chosen : BUZZERS[0]

  const [phase, setPhase] = useState<Phase>('idle')
  const [remaining, setRemaining] = useState(length * 1000)
  const [announce, setAnnounce] = useState('')
  const endAt = useRef(0)
  const warned = useRef(false)
  const audio = useRef<AudioContext | null>(null)
  const buzzerRef = useRef<Buzzer>(buzzer)
  useEffect(() => {
    buzzerRef.current = buzzer
  }, [buzzer])

  useWakeLock(phase === 'running')

  // The clock is read from the end time on each tick, so a throttled tab or a slow phone never drifts.
  useEffect(() => {
    if (phase !== 'running') return
    const tick = () => {
      const left = endAt.current - Date.now()
      setRemaining(left)
      if (!warned.current && left <= WARN_AT_MS && left > 0) {
        warned.current = true
        if (audio.current) playWarning(audio.current)
        haptics.light()
        setAnnounce('One minute left')
      }
      if (left <= 0) {
        setPhase('done')
        setRemaining(0)
        if (audio.current) buzzerRef.current.play(audio.current)
        haptics.success()
        setAnnounce('Time is up')
      }
    }
    tick()
    const id = window.setInterval(tick, 200)
    return () => window.clearInterval(id)
  }, [phase])

  useEffect(
    () => () => {
      void audio.current?.close()
    },
    [],
  )

  const ensureAudio = () => {
    if (!audio.current || audio.current.state === 'closed') audio.current = createTimerAudio()
    else void audio.current.resume()
  }

  const start = () => {
    ensureAudio()
    const from = phase === 'paused' ? remaining : length * 1000
    warned.current = from <= WARN_AT_MS
    endAt.current = Date.now() + from
    setPhase('running')
    setAnnounce(phase === 'paused' ? 'Timer going again' : `Timer started, ${spoken(from)}`)
    haptics.medium()
  }

  const pause = () => {
    setRemaining(endAt.current - Date.now())
    setPhase('paused')
    setAnnounce('Paused')
    haptics.light()
  }

  const reset = (seconds = length) => {
    setPhase('idle')
    setRemaining(seconds * 1000)
    warned.current = false
    setAnnounce('')
  }

  const chooseLength = (seconds: number) => {
    updateSettings({ shareTimerSeconds: seconds })
    reset(seconds)
    haptics.light()
  }

  const chooseBuzzer = (next: Buzzer) => {
    if (!isUnlocked(next, meetingsLogged)) return
    updateSettings({ shareTimerBuzzer: next.id })
    previewBuzzer(next)
    haptics.light()
  }

  const total = phase === 'idle' ? length * 1000 : Math.max(remaining, 0)
  const progress = phase === 'idle' ? 1 : Math.max(0, Math.min(1, remaining / (length * 1000)))
  const lastMinute = phase === 'running' && remaining <= WARN_AT_MS
  const unlockedCount = BUZZERS.filter((item) => isUnlocked(item, meetingsLogged)).length
  // The next buzzer still locked, and how far the log is towards it from the one before.
  const nextLocked = BUZZERS.find((item) => !isUnlocked(item, meetingsLogged))
  const previousAt = nextLocked ? Math.max(0, ...BUZZERS.filter((item) => item.unlockAt < nextLocked.unlockAt).map((item) => item.unlockAt)) : 0
  const towardsNext = nextLocked ? (meetingsLogged - previousAt) / (nextLocked.unlockAt - previousAt) : 1

  return (
    <Section
      id="meetings-timer"
      label="Share timer"
      meta={`${unlockedCount} of ${BUZZERS.length} buzzers`}
      className="scroll-mt-6"
      testId="meetings-timer"
    >
      <p className="sr-only" role="status" aria-live="assertive" data-testid="text-timer-status">
        {announce}
      </p>

      <div className="mt-2 flex flex-col items-center rounded-[2rem] border border-border/80 bg-card px-4 pb-4 pt-7">
        <div className="relative h-60 w-60" data-testid="timer-dial">
          <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="120" cy="120" r="108" className="fill-none stroke-foreground/[0.08]" strokeWidth="6" />
            <circle
              cx="120"
              cy="120"
              r="108"
              className={cn(
                'fill-none transition-[stroke-dashoffset] duration-200 ease-linear',
                phase === 'done' ? 'stroke-foreground/30' : 'stroke-foreground',
              )}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - progress)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {phase === 'done' ? (
              <p
                className="font-serif text-[3.75rem] font-medium leading-none tracking-[-0.03em] text-foreground [font-optical-sizing:auto]"
                data-testid="text-timer-time"
              >
                Time
              </p>
            ) : (
              <p
                className="font-serif text-[4.25rem] font-medium leading-none tabular-nums tracking-[-0.03em] text-foreground [font-optical-sizing:auto]"
                data-testid="text-timer-time"
                aria-label={spoken(total)}
              >
                {clock(total)}
              </p>
            )}
            <p className="mt-2 text-[0.8125rem] font-semibold text-muted-foreground">
              {phase === 'done'
                ? 'Thank you for sharing'
                : lastMinute
                  ? 'Last minute'
                  : phase === 'paused'
                    ? 'Paused'
                    : phase === 'running'
                      ? 'Sharing'
                      : 'Per share'}
            </p>
          </div>
        </div>

        <div className="mt-6 grid w-full grid-cols-5 gap-1.5" role="radiogroup" aria-label="Share length">
          {LENGTHS.map((seconds) => (
            <button
              key={seconds}
              type="button"
              role="radio"
              aria-checked={length === seconds}
              aria-disabled={phase === 'running'}
              tabIndex={length === seconds ? 0 : -1}
              disabled={phase === 'running'}
              onClick={() => chooseLength(seconds)}
              onKeyDown={moveRadioSelection}
              className={cn(
                'min-h-11 whitespace-nowrap rounded-full px-1 text-sm font-semibold transition-[background-color,color,transform,opacity] duration-150 active:scale-[0.97] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2',
                length === seconds ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]',
              )}
              data-testid={`button-timer-length-${seconds}`}
            >
              {seconds / 60} min
            </button>
          ))}
        </div>

        <div className="mt-5 flex w-full gap-2">
          {phase === 'running' ? (
            <button
              type="button"
              onClick={pause}
              className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-full bg-foreground text-base font-semibold text-background transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              data-testid="button-timer-pause"
            >
              <Pause className="h-5 w-5" aria-hidden="true" />
              Pause
            </button>
          ) : phase === 'done' ? (
            <button
              type="button"
              onClick={() => {
                ensureAudio()
                if (audio.current) buzzer.play(audio.current)
              }}
              className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-full bg-foreground/[0.07] text-base font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.11] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="button-timer-buzz-again"
            >
              <Volume2 className="h-5 w-5" aria-hidden="true" />
              Buzz again
            </button>
          ) : (
            <button
              type="button"
              onClick={start}
              className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-full bg-foreground text-base font-semibold text-background transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              data-testid="button-timer-start"
            >
              <Play className="h-5 w-5" aria-hidden="true" />
              {phase === 'paused' ? 'Keep going' : 'Start'}
            </button>
          )}
          {phase !== 'idle' && (
            <button
              type="button"
              onClick={() => reset()}
              aria-label="Reset the timer"
              className="flex min-h-14 w-14 shrink-0 items-center justify-center rounded-full bg-foreground/[0.07] text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.11] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="button-timer-reset"
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-7">
        <h3 id="timer-buzzers" className="text-[0.9375rem] font-semibold text-foreground">
          Buzzers
        </h3>
        {nextLocked && (
          <div className="mt-2" data-testid="text-timer-next-buzzer">
            <p className="text-sm text-muted-foreground">
              {nextLocked.unlockAt - meetingsLogged} more {nextLocked.unlockAt - meetingsLogged === 1 ? 'meeting' : 'meetings'} logged
              opens the {nextLocked.name.toLowerCase()}.
            </p>
            <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-full bg-foreground/[0.08]">
              <span
                className="block h-full rounded-full bg-foreground transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${Math.max(4, towardsNext * 100)}%` }}
              />
            </span>
          </div>
        )}
        <ul className="mt-1" role="radiogroup" aria-labelledby="timer-buzzers">
          {BUZZERS.map((item) => {
            const open = isUnlocked(item, meetingsLogged)
            const selected = open && item.id === buzzer.id
            const toGo = item.unlockAt - meetingsLogged
            return (
              <div key={item.id} role="none">
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-disabled={!open}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => chooseBuzzer(item)}
                  onKeyDown={moveRadioSelection}
                  className={cn(
                    'flex min-h-16 w-full items-center gap-3.5 rounded-2xl py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
                    open ? 'hover:bg-foreground/[0.03]' : 'cursor-default',
                  )}
                  data-testid={`buzzer-${item.id}`}
                >
                  <span className="flex w-12 items-center">
                    <span
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-full',
                        selected ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-foreground',
                        !open && 'text-muted-foreground',
                      )}
                    >
                      {open ? (
                        <Volume2 className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <Lock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-[0.9375rem] font-semibold leading-snug', open ? 'text-foreground' : 'text-muted-foreground')}>
                      {item.name}
                    </span>
                    <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">
                      {open
                        ? item.detail
                        : `Opens at ${item.unlockAt} ${item.unlockAt === 1 ? 'meeting' : 'meetings'} logged, ${toGo} to go`}
                    </span>
                  </span>
                  {selected && (
                    <span className="shrink-0 rounded-full bg-foreground/[0.07] px-2.5 py-1 text-[0.75rem] font-semibold text-foreground">
                      In use
                    </span>
                  )}
                </button>
              </div>
            )
          })}
        </ul>
      </div>
    </Section>
  )
}
