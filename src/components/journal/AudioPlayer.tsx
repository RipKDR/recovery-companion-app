import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { formatDuration } from '@/lib/voice'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'

interface AudioPlayerProps {
  audioData: string
  duration?: number
  className?: string
}

/** Recorded webm often reports Infinity or NaN until it has played through; fall back to the length saved with it. */
function usableLength(reported: number, saved: number | undefined): number {
  if (Number.isFinite(reported) && reported > 0) return reported
  return saved && saved > 0 ? saved : 0
}

/** Play/pause, seek and mute for a voice note stored as a data URL. */
export function AudioPlayer({ audioData, duration, className }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [totalDuration, setTotalDuration] = useState(duration ?? 0)
  const [muted, setMuted] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const audio = new Audio(audioData)
    audioRef.current = audio
    // Playing state follows the element, so a pause from the phone (a call, headphones out) shows here too.
    const onMeta = () => setTotalDuration(usableLength(audio.duration, duration))
    const onTime = () => setCurrentTime(audio.currentTime)
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    const onEnded = () => {
      setPlaying(false)
      setCurrentTime(0)
    }
    const onError = () => {
      setPlaying(false)
      setFailed(true)
    }
    audio.addEventListener('loadedmetadata', onMeta)
    audio.addEventListener('durationchange', onMeta)
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)
    return () => {
      audio.pause()
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.removeEventListener('durationchange', onMeta)
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
      audio.removeAttribute('src')
      audio.load()
    }
  }, [audioData, duration])

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.paused) {
      audio.pause()
      return
    }
    setFailed(false)
    audio.play().catch(() => setFailed(true))
  }
  const toggleMute = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.muted = !muted
    setMuted(!muted)
  }
  const seek = (value: number[]) => {
    const audio = audioRef.current
    const next = value[0]
    if (!audio || next === undefined) return
    audio.currentTime = next
    setCurrentTime(next)
  }

  const length = Math.max(totalDuration, currentTime)

  return (
    <div className={cn('rounded-2xl bg-foreground/[0.05] py-1.5 pl-1.5 pr-1', className)} data-testid="audio-player">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Pause voice note' : 'Play voice note'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          data-testid="button-audio-play"
        >
          {playing ? (
            <Pause className="h-4 w-4" fill="currentColor" aria-hidden="true" />
          ) : (
            <Play className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden="true" />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <Slider
            value={[currentTime]}
            min={0}
            max={length || 1}
            step={0.1}
            disabled={length === 0}
            onValueChange={seek}
            thumbLabel="Position in voice note"
            valueText={`${formatDuration(currentTime)} of ${formatDuration(length)}`}
            className="py-2"
            trackClassName="h-1 bg-foreground/[0.16]"
            rangeClassName="bg-foreground"
          />
          <p className="flex justify-between font-mono text-[0.6875rem] tracking-[0.04em] text-muted-foreground">
            <span>{formatDuration(currentTime)}</span>
            <span>{length ? formatDuration(length) : '–:––'}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Turn sound on' : 'Mute'}
          aria-pressed={muted}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid="button-audio-mute"
        >
          {muted ? (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {failed && (
        <p role="status" className="px-2 pb-1.5 pt-1 text-sm text-foreground" data-testid="text-audio-error">
          Couldn't play this recording on this phone. The words you wrote are still here.
        </p>
      )}
    </div>
  )
}
