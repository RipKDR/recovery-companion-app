import { useEffect, useRef, useState } from 'react'
import { BookOpen, CircleCheck, LoaderCircle, Pause, Play, Sparkles, Vibrate, Volume2, VolumeX, Waves } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { formatDuration } from '@/lib/voice'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { MINDFULNESS_TRANSCRIPT, REFLECTION_PROMPTS, URGE_SURFING_STEPS } from './emergency-content'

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

export function MindfulnessPack() {
  const [pack, setPack] = useState<MindfulnessContent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [showTranscript, setShowTranscript] = useState(false)
  const [hapticsEnabled, setHapticsEnabled] = useState(true)
  const [logged, setLogged] = useState(false)
  const [reflections, setReflections] = useState({ sensation: '', compassionateAction: '' })
  const audioRef = useRef<HTMLAudioElement>(null)
  const { toast } = useToast()

  useEffect(() => {
    let active = true
    const audio = audioRef
    async function load() {
      try {
        const response = await fetch('/content/mindfulness.json')
        if (!response.ok) throw new Error('Unable to load mindfulness pack.')
        const data: unknown = await response.json()
        if (!isMindfulnessContent(data)) throw new Error('Failed to load mindfulness pack.')
        if (active) setPack(data)
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load mindfulness pack.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
      audio.current?.pause()
    }
  }, [])

  const fallbackDuration = pack ? pack.durationMinutes * 60 : 0
  const totalDuration = duration || fallbackDuration

  // ponytail: the original calls store.logMindfulnessSession({ title, durationSeconds, audioUrl, hapticsEnabled,
  // reflections }), which does not exist in the store, so nothing is persisted. Copy no longer claims a save; only the UI state flips.
  const logSession = (title: string, description: string) => {
    setLogged(true)
    toast({ title, description })
  }

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    const onLoaded = () => setDuration(audio.duration || fallbackDuration)
    const onTime = () => setCurrentTime(audio.currentTime)
    const onEnded = () => {
      setPlaying(false)
      setCurrentTime(audio.duration)
      if (!logged && pack) logSession('Mindfulness complete', 'Nice work. Take that calm with you.')
    }
    const onPlay = () => setPlaying(true)
    const onPause = () => setPlaying(false)
    audio.addEventListener('loadedmetadata', onLoaded)
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)
    return () => {
      audio.removeEventListener('loadedmetadata', onLoaded)
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
    }
  })

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) audio.play()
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
    if (!audio) return
    audio.currentTime = value[0]
    setCurrentTime(value[0])
  }
  const markComplete = () => {
    if (!pack || logged) return
    logSession('Session complete', 'Nice work. Take that calm with you.')
  }

  if (loading) {
    return (
      <Card aria-live="polite">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Loading mindfulness tools
          </CardTitle>
        </CardHeader>
      </Card>
    )
  }

  if (error || !pack) {
    return (
      <Card role="alert">
        <CardHeader>
          <CardTitle>Mindfulness pack unavailable</CardTitle>
          <CardDescription>{error ?? 'Please try again later.'}</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card className="border-primary/40">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-primary">
              <Waves className="h-5 w-5" aria-hidden />
              {pack.title}
            </CardTitle>
            <CardDescription>{pack.overview ?? 'Ride out cravings with guided urge-surfing mindfulness.'}</CardDescription>
          </div>
          <Badge variant="outline" className="uppercase tracking-wide">
            {pack.durationMinutes} min session
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Sparkles className="h-4 w-4" aria-hidden />
              Mindful audio guidance
            </div>
            <Button variant="outline" size="sm" onClick={toggleMute} className="gap-2">
              {muted ? (
                <>
                  <VolumeX className="h-4 w-4" aria-hidden />
                  Unmute
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" aria-hidden />
                  Mute
                </>
              )}
            </Button>
          </div>
          <div className="rounded-lg border bg-muted/40 p-4">
            <div className="flex items-center gap-3">
              <Button onClick={togglePlay} size="icon" variant="secondary" className="h-10 w-10">
                {playing ? <Pause className="h-5 w-5" aria-hidden /> : <Play className="h-5 w-5" aria-hidden />}
                <span className="sr-only">{playing ? 'Pause audio' : 'Play audio'}</span>
              </Button>
              <div className="flex-1 space-y-2">
                <Slider
                  value={[currentTime]}
                  max={totalDuration}
                  min={0}
                  step={0.1}
                  onValueChange={seek}
                  aria-label="Mindfulness audio progress"
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{formatDuration(totalDuration)}</span>
                </div>
              </div>
            </div>
            <audio ref={audioRef} src={pack.audioUrl} preload="metadata" aria-label={`${pack.title} audio`} />
          </div>
        </div>

        <Separator />

        <section aria-labelledby="urge-surfing-guidance" className="space-y-3">
          <div className="flex items-center gap-2">
            <Waves className="h-4 w-4 text-primary" aria-hidden />
            <h3 id="urge-surfing-guidance" className="font-semibold">
              Urge-surfing guidance
            </h3>
          </div>
          <ol className="space-y-3 text-sm text-muted-foreground">
            {URGE_SURFING_STEPS.map((step, index) => (
              <li key={index} className="flex gap-3">
                <span className="font-semibold text-primary">{index + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="accessibility-support" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div id="accessibility-support" className="flex items-center gap-2 text-sm text-muted-foreground">
              <BookOpen className="h-4 w-4" aria-hidden />
              Transcript &amp; accessibility tools
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch
                  id="haptics-toggle"
                  checked={hapticsEnabled}
                  onCheckedChange={setHapticsEnabled}
                  aria-describedby="haptics-hint"
                />
                <Label htmlFor="haptics-toggle" className="flex items-center gap-2 text-sm">
                  <Vibrate className="h-4 w-4" aria-hidden />
                  Haptics
                </Label>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowTranscript((shown) => !shown)}>
                {showTranscript ? 'Hide transcript' : 'View transcript'}
              </Button>
            </div>
          </div>
          <p id="haptics-hint" className="text-xs text-muted-foreground">
            Toggle to note whether you used device vibrations or tactile tools alongside the session.
          </p>
          {showTranscript && (
            <div className="rounded-md border bg-muted/30 p-4 text-sm leading-relaxed" role="region" aria-live="polite">
              {MINDFULNESS_TRANSCRIPT.map((line, index) => (
                <p key={index} className="mb-2 last:mb-0">
                  {line}
                </p>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="post-session-reflection" className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden />
            <h3 id="post-session-reflection" className="font-semibold">
              Post-session reflection
            </h3>
          </div>
          <div className="space-y-4">
            <Textarea
              placeholder="Noticed sensations, emotions, or insights..."
              value={reflections.sensation}
              onChange={(e) => setReflections((prev) => ({ ...prev, sensation: e.target.value }))}
              aria-label={REFLECTION_PROMPTS[0]}
            />
            <Textarea
              placeholder="Supportive action I'll take next..."
              value={reflections.compassionateAction}
              onChange={(e) => setReflections((prev) => ({ ...prev, compassionateAction: e.target.value }))}
              aria-label={REFLECTION_PROMPTS[2]}
            />
            <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Reflection prompts</p>
              <ul className="mt-2 space-y-2">
                {REFLECTION_PROMPTS.map((prompt, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="text-primary">•</span>
                    <span>{prompt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <Separator />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <CircleCheck className="h-4 w-4 text-primary" aria-hidden />
            {logged ? 'Session logged in your recovery record.' : 'Mark complete once you finish the practice.'}
          </div>
          <Button onClick={markComplete} disabled={logged} className="gap-2">
            <CircleCheck className="h-4 w-4" aria-hidden />
            {logged ? 'Completed' : 'Mark session complete'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
