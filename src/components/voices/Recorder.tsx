// Record, listen back, keep or go again. Used on the link page and when handing over the phone, so it reads no store.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Square } from 'lucide-react'
import { haptics } from '@/lib/haptics'
import { formatDuration } from '@/lib/voice'
import { decode } from './audio'
import { PRIMARY, QUIET, microphoneAvailable } from './shared'
import { TakePlayer } from './TakePlayer'

const BARS = 32
const BAR_EVERY_MS = 70
/** AAC first, because every iPhone and Android phone plays it; older iPhones can't play Opus from another phone. */
const TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus']

interface Take {
  blob: Blob
  seconds: number
}

interface RecorderProps {
  maxSeconds: number
  doneLabel: string
  onDone: (recording: Blob, seconds: number) => void
  /** The microphone was refused or is not there. */
  onUnavailable?: () => void
  /** A take is in hand or being made, so the surface around should not be dismissed by a stray swipe. */
  onHolding?: (holding: boolean) => void
  busy?: boolean
}

export function Recorder({ maxSeconds, doneLabel, onDone, onUnavailable, onHolding, busy = false }: RecorderProps) {
  const [phase, setPhase] = useState<'ready' | 'asking' | 'recording' | 'review' | 'refused'>(() =>
    microphoneAvailable() ? 'ready' : 'refused',
  )
  const [elapsed, setElapsed] = useState(0)
  const [take, setTake] = useState<Take | null>(null)
  const [note, setNote] = useState('')
  const bars = useRef<(HTMLSpanElement | null)[]>([])
  const finish = useRef<() => void>(() => {})
  const release = useRef<() => void>(() => {})
  const primary = useRef<HTMLButtonElement>(null)
  const moved = useRef(false)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      release.current()
    }
  }, [])

  // The button just pressed is gone, so focus goes to the one that took its place.
  useEffect(() => {
    if (moved.current) {
      primary.current?.focus({ preventScroll: true })
      // A phone on its side is shorter than the recorder, so Stop and Send are brought up to the thumb.
      primary.current?.scrollIntoView({ block: 'nearest' })
    }
    onHolding?.(phase === 'asking' || phase === 'recording' || phase === 'review')
  }, [phase, onHolding])

  useEffect(() => {
    if (phase === 'refused') onUnavailable?.()
  }, [phase, onUnavailable])

  const start = useCallback(async () => {
    moved.current = true
    setNote('')
    setPhase('asking')
    haptics.light()
    // Made and resumed inside the tap, or some phones leave it suspended. Sound does not depend on it.
    let context: AudioContext | null = null
    try {
      if (typeof AudioContext === 'function') {
        context = new AudioContext()
        void context.resume().catch(() => {})
      }
    } catch {
      context = null
    }
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      void context?.close()
      if (alive.current) setPhase('refused')
      return
    }
    let frame = 0
    let timer = 0
    let startup = 0
    const stopTracks = () => {
      stream.getTracks().forEach((track) => track.stop())
      cancelAnimationFrame(frame)
      window.clearTimeout(startup)
      window.clearInterval(timer)
      if (context && context.state !== 'closed') void context.close()
    }
    if (!alive.current || document.hidden) {
      stopTracks()
      if (alive.current) setPhase('ready')
      return
    }

    release.current = stopTracks
    try {
      const mimeType = TYPES.find((type) => MediaRecorder.isTypeSupported(type))
      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48_000 })
      const chunks: Blob[] = []
      let startedAt = 0
      const seconds = () => startedAt ? Math.min(maxSeconds, (performance.now() - startedAt) / 1000) : 0
      let length = 0
      const stop = () => {
        if (recorder.state === 'inactive') return
        length = seconds()
        recorder.stop()
      }
      // Permission can succeed without the recorder ever starting. Never leave a live mic with no Stop button.
      const failedStart = () => {
        release.current()
        setNote('The microphone didn’t start. Tap to try again.')
        setPhase('ready')
      }
      // Putting the phone away ends the take and keeps it.
      const away = () => {
        if (!document.hidden) return
        if (startedAt) stop()
        else failedStart()
      }
      document.addEventListener('visibilitychange', away)
      release.current = () => {
        document.removeEventListener('visibilitychange', away)
        recorder.onstart = null
        recorder.onstop = null
        if (recorder.state !== 'inactive') recorder.stop()
        stopTracks()
      }
      finish.current = stop
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data)
      }
      recorder.onstop = async () => {
        document.removeEventListener('visibilitychange', away)
        stopTracks()
        const blob = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type || 'audio/webm' })
        // A recorded WebM often carries no length of its own, so measure what was captured.
        const measured = (await decode(blob))?.seconds
        if (!alive.current) return
        const real = Math.min(maxSeconds, measured || length)
        if (!blob.size || real < 0.5) {
          setNote('That was too short to keep.')
          setPhase('ready')
          return
        }
        setTake({ blob, seconds: real })
        setPhase('review')
      }
      // A microphone can take a second to warm up. Saying "recording" before it is would lose the first words.
      recorder.onstart = () => {
        if (!alive.current || recorder.state === 'inactive') return
        window.clearTimeout(startup)
        startedAt = performance.now()
        setElapsed(0)
        setPhase('recording')
        timer = window.setInterval(() => {
          const at = seconds()
          setElapsed(at)
          if (at >= maxSeconds) stop()
        }, 200)
      }
      startup = window.setTimeout(failedStart, 8_000)
      recorder.start(1000)

      try {
        const analyser = context?.createAnalyser()
        if (context && analyser) {
          analyser.fftSize = 512
          context.createMediaStreamSource(stream).connect(analyser)
          const wave = new Uint8Array(analyser.fftSize)
          const heights = new Array<number>(BARS).fill(0.08)
          let drawn = 0
          const draw = (now: number) => {
            frame = requestAnimationFrame(draw)
            if (now - drawn < BAR_EVERY_MS) return
            drawn = now
            analyser.getByteTimeDomainData(wave)
            let sum = 0
            for (const value of wave) sum += ((value - 128) / 128) ** 2
            heights.push(Math.min(1, Math.max(0.08, Math.sqrt(sum / wave.length) * 4)))
            heights.shift()
            bars.current.forEach((bar, i) => {
              if (bar) bar.style.transform = `scaleY(${heights[i]})`
            })
          }
          frame = requestAnimationFrame(draw)
        }
      } catch {
        // The take and its sound still work when this phone cannot show a live level.
      }
    } catch {
      release.current()
      setPhase('refused')
    }
  }, [maxSeconds])

  const again = () => {
    setTake(null)
    void start()
  }

  return (
    <div data-testid="recorder" data-phase={phase}>
      <p className="sr-only" role="status">
        {phase === 'recording' ? 'Recording' : phase === 'review' && take ? `Recorded ${formatDuration(take.seconds)}` : ''}
      </p>

      {(phase === 'ready' || phase === 'asking') && (
        <div className="flex flex-col items-center gap-4 py-4">
          <button
            ref={primary}
            type="button"
            onClick={() => void start()}
            disabled={phase === 'asking'}
            aria-label="Start recording"
            className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-foreground/30 transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            data-testid="button-record"
          >
            <span aria-hidden="true" className="h-[4.5rem] w-[4.5rem] rounded-full bg-[#c4483a]" />
          </button>
          <p className="text-center text-base text-muted-foreground">
            {phase === 'asking' ? 'Allow the microphone to record.' : `Tap to record, up to ${maxSeconds / 60} minutes.`}
          </p>
        </div>
      )}

      {phase === 'recording' && (
        <div className="flex flex-col items-center gap-5 py-2">
          <p aria-hidden="true" className="font-serif text-[3rem] font-medium leading-none tabular-nums text-foreground" data-testid="record-time">
            {formatDuration(elapsed)}
          </p>
          <div aria-hidden="true" className="flex h-16 w-full max-w-xs items-center justify-between" data-testid="record-level">
            {Array.from({ length: BARS }, (_, i) => (
              <span
                key={i}
                ref={(node) => { bars.current[i] = node }}
                className="mx-px h-full min-w-0 max-w-1 flex-1 rounded-full bg-foreground/70"
                style={{ transform: 'scaleY(0.08)' }}
              />
            ))}
          </div>
          <button
            ref={primary}
            type="button"
            onClick={() => {
              haptics.medium()
              finish.current()
            }}
            aria-label="Stop recording"
            className="flex h-24 w-24 scroll-mb-4 items-center justify-center rounded-full bg-[#c4483a] text-white transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            data-testid="button-stop-recording"
          >
            <Square className="h-7 w-7" fill="currentColor" aria-hidden="true" />
          </button>
        </div>
      )}

      {phase === 'review' && take && (
        <div className="space-y-2 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
          <div className="mb-4">
            <TakePlayer blob={take.blob} seconds={take.seconds} onFail={() => setNote('This phone couldn’t play it back.')} />
          </div>
          <button ref={primary} type="button" disabled={busy} onClick={() => onDone(take.blob, take.seconds)} className={`${PRIMARY} scroll-mb-4`} data-testid="button-use-recording">
            {doneLabel}
          </button>
          <button type="button" disabled={busy} onClick={again} className={QUIET} data-testid="button-record-again">
            Record again
          </button>
        </div>
      )}

      {phase === 'refused' && (
        <div className="space-y-2">
          <p className="border-l-2 border-foreground/25 pl-4 text-base text-foreground" data-testid="record-refused">
            The microphone isn’t available here. You can allow it in your browser’s settings, or add a recording instead.
          </p>
          {microphoneAvailable() && (
            <button ref={primary} type="button" onClick={() => void start()} className={QUIET} data-testid="button-record-retry">
              Try the microphone again
            </button>
          )}
        </div>
      )}

      {note && <p role="status" className="mt-2 text-center text-sm text-foreground">{note}</p>}
    </div>
  )
}
