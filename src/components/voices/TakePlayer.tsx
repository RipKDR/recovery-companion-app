// One listen before something is kept or sent. No store: the link page uses it too.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { formatDuration } from '@/lib/voice'

export function TakePlayer({ blob, seconds, onFail }: { blob: Blob; seconds: number; onFail?: () => void }) {
  const audio = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)

  // The address lives exactly as long as the element that uses it.
  const attach = useCallback((element: HTMLAudioElement | null) => {
    if (!element) return
    const url = URL.createObjectURL(blob)
    element.src = url
    audio.current = element
    return () => {
      element.pause()
      audio.current = null
      URL.revokeObjectURL(url)
    }
  }, [blob])

  useEffect(() => {
    const away = () => {
      if (document.hidden) audio.current?.pause()
    }
    document.addEventListener('visibilitychange', away)
    return () => document.removeEventListener('visibilitychange', away)
  }, [])

  const toggle = () => {
    const sound = audio.current
    if (!sound) return
    if (sound.paused) void sound.play().catch(() => onFail?.())
    else sound.pause()
  }

  return (
    <div className="flex items-center gap-4 rounded-2xl bg-foreground/[0.05] p-3">
      <audio
        ref={attach}
        preload="auto"
        onLoadStart={() => {
          setPlaying(false)
          setPosition(0)
        }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
        onEnded={() => setPosition(0)}
      />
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
          <div className="h-full origin-left bg-foreground" style={{ transform: `scaleX(${Math.min(1, position / seconds)})` }} />
        </div>
        <p className="mt-2 text-sm tabular-nums text-muted-foreground">
          {formatDuration(position)} of {formatDuration(seconds)}
        </p>
      </div>
    </div>
  )
}
