import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { formatDuration } from '@/lib/voice'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'

interface AudioPlayerProps {
  audioData: string
  duration?: number
  className?: string
}

/** Play/pause, seek and mute for a voice note stored as a data URL. */
export function AudioPlayer({ audioData, duration, className }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [totalDuration, setTotalDuration] = useState(duration || 0)
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    const audio = new Audio(audioData)
    audioRef.current = audio
    audio.addEventListener('loadedmetadata', () => setTotalDuration(audio.duration))
    audio.addEventListener('timeupdate', () => setCurrentTime(audio.currentTime))
    audio.addEventListener('ended', () => {
      setPlaying(false)
      setCurrentTime(0)
    })
    return () => {
      audio.pause()
      audio.src = ''
    }
  }, [audioData])

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    if (playing) audio.pause()
    else audio.play()
    setPlaying(!playing)
  }
  const toggleMute = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.muted = !muted
    setMuted(!muted)
  }
  const seek = (value: number[]) => {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = value[0]
    setCurrentTime(value[0])
  }

  return (
    <div className={`flex items-center gap-3 p-3 rounded-lg bg-muted ${className}`}>
      <Button size="sm" variant="ghost" onClick={togglePlay} className="h-8 w-8 p-0" aria-label={playing ? 'Pause' : 'Play'}>
        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </Button>
      <div className="flex-1 space-y-1">
        <Slider value={[currentTime]} min={0} max={totalDuration} step={0.1} onValueChange={seek} className="w-full" />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{formatDuration(currentTime)}</span>
          <span>{formatDuration(totalDuration)}</span>
        </div>
      </div>
      <Button size="sm" variant="ghost" onClick={toggleMute} className="h-8 w-8 p-0" aria-label={muted ? 'Unmute' : 'Mute'}>
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </Button>
    </div>
  )
}
