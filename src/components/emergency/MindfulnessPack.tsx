import { useEffect, useId, useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { Question } from '@/components/home/check-in-kit'
import { Slider } from '@/components/ui/slider'
import { haptics } from '@/lib/haptics'
import { formatDuration } from '@/lib/voice'
import { useRecoveryStore } from '@/store'
import { MINDFULNESS_TRANSCRIPT, REFLECTION_PROMPTS, URGE_SURFING_STEPS } from './emergency-content'

const LABEL = 'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground'
const AREA =
  'block min-h-20 w-full resize-none rounded-2xl border-0 bg-background px-4 py-3 text-base leading-relaxed text-foreground [field-sizing:content] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'
const QUIET =
  'flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground/[0.07] px-5 text-[0.9375rem] font-semibold text-foreground transition-[background-color,transform,opacity] duration-150 hover:bg-foreground/[0.11] active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

interface MindfulnessContent {
  title: string
  durationMinutes: number
  audioUrl: string
  overview?: string
}

function isMindfulnessContent(value: unknown): value is MindfulnessContent {
  if (typeof value !== 'object' || value === null) return false
  return (
    'title' in value &&
    typeof value.title === 'string' &&
    'durationMinutes' in value &&
    typeof value.durationMinutes === 'number' &&
    'audioUrl' in value &&
    typeof value.audioUrl === 'string'
  )
}

type AudioState = 'loading' | 'ready' | 'unavailable'

/**
 * Urge surfing, inside the Emergency tool list: a recording when it can load, and the same steps in writing, which
 * work offline. What the member notices can go to their journal; nothing here claims a save it did not make.
 */
export function MindfulnessPack() {
  const [pack, setPack] = useState<MindfulnessContent | null>(null)
  const [audioState, setAudioState] = useState<AudioState>('loading')
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [showTranscript, setShowTranscript] = useState(false)
  const [noticed, setNoticed] = useState('')
  const [nextStep, setNextStep] = useState('')
  const [saved, setSaved] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)
  const addJournalEntry = useRecoveryStore((s) => s.addJournalEntry)
  const baseId = useId()

  useEffect(() => {
    let active = true
    const audio = audioRef
    fetch('/content/mindfulness.json')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (!active) return
        if (isMindfulnessContent(data)) setPack(data)
        else setAudioState('unavailable')
      })
      .catch(() => {
        if (active) setAudioState('unavailable')
      })
    return () => {
      active = false
      audio.current?.pause()
    }
  }, [])

  const totalDuration = duration || (pack ? pack.durationMinutes * 60 : 0)

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    haptics.light()
    if (audio.paused) audio.play().catch(() => setAudioState('unavailable'))
    else audio.pause()
  }
  const toggleMute = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.muted = !muted
    setMuted(!muted)
  }
  const seek = (value: number[]) => {
    const audio = audioRef.current
    if (!audio || value[0] === undefined) return
    audio.currentTime = value[0]
    setCurrentTime(value[0])
  }

  const canSave = Boolean(noticed.trim() || nextStep.trim())
  const saveToJournal = () => {
    if (!canSave) return
    const parts = [
      'Urge surfing',
      noticed.trim() && `What I noticed: ${noticed.trim()}`,
      nextStep.trim() && `What I'll do next: ${nextStep.trim()}`,
    ].filter(Boolean)
    addJournalEntry({ date: new Date().toISOString(), content: parts.join('\n\n'), tags: ['mindfulness'] })
    haptics.success()
    setNoticed('')
    setNextStep('')
    setSaved(true)
  }

  const minutes = pack?.durationMinutes

  return (
    <div className="space-y-7" data-testid="mindfulness-pack">
      <div>
        <p className={LABEL}>Urge surfing{minutes ? ` · ${minutes} min` : ''}</p>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-muted-foreground">
          A craving rises, peaks and falls, like a wave. Stay with it, without acting on it, until it passes.
        </p>

        {audioState === 'unavailable' ? (
          <p className="mt-4 text-[0.9375rem] text-foreground" data-testid="text-mindfulness-audio-error">
            The recording is not available right now. The steps below work without it.
          </p>
        ) : (
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              disabled={!pack}
              aria-label={playing ? 'Pause the recording' : 'Play the recording'}
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-[opacity,transform] duration-150 active:scale-95 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              data-testid="button-mindfulness-play"
            >
              {playing ? (
                <Pause className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 h-6 w-6" aria-hidden="true" />
              )}
            </button>
            <div className="min-w-0 flex-1">
              <Slider
                value={[currentTime]}
                min={0}
                max={totalDuration || 1}
                step={1}
                onValueChange={seek}
                disabled={!pack || audioState !== 'ready'}
                thumbLabel="Place in the recording"
                valueText={`${formatDuration(currentTime)} of ${formatDuration(totalDuration)}`}
              />
              <div className="mt-2 flex justify-between font-mono text-[0.75rem] tracking-[0.04em] text-muted-foreground">
                <span>{formatDuration(currentTime)}</span>
                <span>{totalDuration ? formatDuration(totalDuration) : '--:--'}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleMute}
              disabled={!pack}
              aria-label="Mute"
              aria-pressed={muted}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="button-mindfulness-mute"
            >
              {muted ? (
                <VolumeX className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
            {pack && (
              <audio
                ref={audioRef}
                src={pack.audioUrl}
                preload="metadata"
                onLoadedMetadata={(event) => {
                  setDuration(event.currentTarget.duration || 0)
                  setAudioState('ready')
                }}
                onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                onError={() => {
                  setPlaying(false)
                  setAudioState('unavailable')
                }}
              />
            )}
          </div>
        )}
      </div>

      <section aria-labelledby={`${baseId}-steps`}>
        <h3 id={`${baseId}-steps`} className="text-[0.9375rem] font-semibold text-foreground">
          The steps
        </h3>
        <ol className="mt-2 space-y-2.5">
          {URGE_SURFING_STEPS.map((step, index) => (
            <li key={index} className="flex gap-3 text-[0.9375rem] leading-snug text-foreground">
              <span className="w-4 shrink-0 font-mono text-[0.8125rem] text-muted-foreground">{index + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => setShowTranscript((shown) => !shown)}
          aria-expanded={showTranscript}
          aria-controls={`${baseId}-transcript`}
          className="mt-3 min-h-11 text-sm font-medium text-muted-foreground underline decoration-foreground/25 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid="button-mindfulness-transcript"
        >
          {showTranscript ? 'Hide the words of the recording' : 'Read the recording instead'}
        </button>
        {showTranscript && (
          <div
            id={`${baseId}-transcript`}
            className="mt-2 space-y-2 border-l-2 border-foreground/20 pl-4 text-[0.9375rem] leading-relaxed text-foreground"
            data-testid="text-mindfulness-transcript"
          >
            {MINDFULNESS_TRANSCRIPT.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby={`${baseId}-after`} className="space-y-4">
        <p id={`${baseId}-after`} className={LABEL}>
          Afterwards, if you like
        </p>
        <div className="space-y-2">
          <Question htmlFor={`${baseId}-noticed`}>What did you notice?</Question>
          <textarea
            id={`${baseId}-noticed`}
            value={noticed}
            onChange={(event) => {
              setNoticed(event.target.value)
              setSaved(false)
            }}
            placeholder={REFLECTION_PROMPTS[1]}
            rows={2}
            className={AREA}
            data-testid="input-mindfulness-noticed"
          />
        </div>
        <div className="space-y-2">
          <Question htmlFor={`${baseId}-next`}>What will you do next?</Question>
          <textarea
            id={`${baseId}-next`}
            value={nextStep}
            onChange={(event) => {
              setNextStep(event.target.value)
              setSaved(false)
            }}
            placeholder="Call someone, eat something, get some air"
            rows={2}
            className={AREA}
            data-testid="input-mindfulness-next"
          />
        </div>
        <button
          type="button"
          onClick={saveToJournal}
          disabled={!canSave}
          className={QUIET}
          data-testid="button-mindfulness-save"
        >
          Save to my journal
        </button>
        <p
          className="min-h-5 text-center text-sm text-muted-foreground"
          role="status"
          data-testid="text-mindfulness-saved"
        >
          {saved ? 'Saved to your journal.' : ''}
        </p>
      </section>
    </div>
  )
}
