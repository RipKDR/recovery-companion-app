// Record, listen back, keep or go again. Used on the link page and when handing over the phone, so it reads no store.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play, Square } from 'lucide-react'
import { haptics } from '@/lib/haptics'
import { formatDuration } from '@/lib/voice'
import { decode } from './audio'
import { PRIMARY, QUIET, microphoneAvailable } from './shared'

const BARS = 32
const BAR_EVERY_MS = 70
/** AAC first, because every iPhone and Android phone plays it; older iPhones can't play Opus from another phone. */
const TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']

interface Take {
  blob: Blob
  url: string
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
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [note, setNote] = useState('')
  const bars = useRef<(HTMLSpanElement | null)[]>([])
  const finish = useRef<() => void>(() => {})
  const release = useRef<() => void>(() => {})
  const audio = useRef<HTMLAudioElement | null>(null)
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
    if (moved.current) primary.current?.focus({ preventScroll: true })
    onHolding?.(phase === 'asking' || phase === 'recording' || phase === 'review')
  }, [phase, onHolding])

  useEffect(() => {
    if (phase === 'refused') onUnavailable?.()
  }, [phase, onUnavailable])

  useEffect(() => {
    if (!take) return
    const sound = new Audio(take.url)
    audio.current = sound
    sound.onplay = () => setPlaying(true)
    sound.onpause = () => setPlaying(false)
    sound.ontimeupdate = () => setPosition(sound.currentTime)
    sound.onended = () => setPosition(0)
    const away = () => document.hidden && sound.pause()
    document.addEventListener('visibilitychange', away)
    return () => {
      document.removeEventListener('visibilitychange', away)
      sound.pause()
      audio.current = null
      URL.revokeObjectURL(take.url)
    }
  }, [take])

  const start = useCallback(async () => {
    moved.current = true
    setNote('')
    setPhase('asking')
    haptics.light()
    // Made inside the tap, or some phones leave it suspended.
    const context = typeof AudioContext === 'function' ? new AudioContext() : null
    void context?.resume()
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
    const stopTracks = () => {
      stream.getTracks().forEach((track) => track.stop())
      cancelAnimationFrame(frame)
      window.clearInterval(timer)
      if (context && context.state !== 'closed') void context.close()
    }
    if (!alive.current) return stopTracks()

    try {
      const mimeType = TYPES.find((type) => MediaRecorder.isTypeSupported(type))
      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48_000 })
      const chunks: Blob[] = []
      const startedAt = performance.now()
      const seconds = () => Math.min(maxSeconds, (performance.now() - startedAt) / 1000)
      let length = 0
      const stop = () => {
        if (recorder.state === 'inactive') return
        length = seconds()
        recorder.stop()
      }
      // Putting the phone away ends the take and keeps it.
      const away = () => document.hidden && stop()
      document.addEventListener('visibilitychange', away)
      release.current = () => {
        document.removeEventListener('visibilitychange', away)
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
        setTake({ blob, url: URL.createObjectURL(blob), seconds: real })
        setPosition(0)
        setPhase('review')
      }
      recorder.start(1000)
      setElapsed(0)
      setPhase('recording')

      timer = window.setInterval(() => {
        const at = seconds()
        setElapsed(at)
        if (at >= maxSeconds) stop()
      }, 200)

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
      stopTracks()
      setPhase('refused')
    }
  }, [maxSeconds])

  const again = () => {
    setTake(null)
    setPlaying(false)
    void start()
  }

  const toggle = () => {
    const sound = audio.current
    if (!sound) return
    if (sound.paused) void sound.play().catch(() => setNote('This phone couldn’t play it back.'))
    else sound.pause()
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
            className="flex h-24 w-24 items-center justify-center rounded-full bg-[#c4483a] text-white transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            data-testid="button-stop-recording"
          >
            <Square className="h-7 w-7" fill="currentColor" aria-hidden="true" />
          </button>
        </div>
      )}

      {phase === 'review' && take && (
        <div className="space-y-2 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
          <div className="mb-4 flex items-center gap-4 rounded-2xl bg-foreground/[0.05] p-3">
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? 'Pause' : 'Listen back'}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-foreground text-background active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              data-testid="button-listen-back"
            >
              {playing ? <Pause className="h-4 w-4" fill="currentColor" aria-hidden="true" /> : <Play className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden="true" />}
            </button>
            <div className="min-w-0 flex-1">
              <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-foreground/15">
                <div className="h-full origin-left bg-foreground" style={{ transform: `scaleX(${Math.min(1, position / take.seconds)})` }} />
              </div>
              <p className="mt-2 text-sm tabular-nums text-muted-foreground">
                {formatDuration(position)} of {formatDuration(take.seconds)}
              </p>
            </div>
          </div>
          <button ref={primary} type="button" disabled={busy} onClick={() => onDone(take.blob, take.seconds)} className={PRIMARY} data-testid="button-use-recording">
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
