import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getMedia } from '@/lib/media'
import { useRecoveryStore, type VoiceNote } from '@/store'
import { LEVELS_PER_SECOND, decode } from './audio'

export type Recording = { url: string; blob: Blob } | 'missing'

/** Each keytag's voices, newest first. */
export function useVoicesByTag(): ReadonlyMap<string, VoiceNote[]> {
  const voiceNotes = useRecoveryStore((state) => state.voiceNotes)
  return useMemo(() => {
    const byTag = new Map<string, VoiceNote[]>()
    for (const note of Object.values(voiceNotes).sort((a, b) => b.receivedAtISO.localeCompare(a.receivedAtISO))) {
      byTag.set(note.tagId, [...(byTag.get(note.tagId) ?? []), note])
    }
    return byTag
  }, [voiceNotes])
}

/** What a tap on the tag plays: the one in hand, else the newest not yet heard, else the newest. */
export function voiceToPlay(notes: readonly VoiceNote[], inHandId: string | null): VoiceNote | undefined {
  return notes.find((note) => note.id === inHandId) ?? notes.find((note) => !note.heardAtISO) ?? notes[0]
}

/**
 * The recordings for the notes on screen, as blob: URLs that are revoked as soon as they are not. What is wanted can
 * depend on what has loaded, so another can be asked for once one turns out to be missing.
 */
export function useRecordings(mediaIds: string[] | ((loaded: ReadonlyMap<string, Recording>) => string[])): ReadonlyMap<string, Recording> {
  const [loaded, setLoaded] = useState<ReadonlyMap<string, Recording>>(new Map())
  const held = useRef(new Map<string, Recording>())
  const wanted = (typeof mediaIds === 'function' ? mediaIds(loaded) : mediaIds).join(',')

  useEffect(() => {
    let live = true
    const ids = wanted ? wanted.split(',') : []
    const publish = () => setLoaded(new Map(held.current))
    for (const [id, recording] of held.current) {
      if (ids.includes(id)) continue
      if (recording !== 'missing') URL.revokeObjectURL(recording.url)
      held.current.delete(id)
    }
    publish()
    void (async () => {
      for (const id of ids) {
        if (held.current.has(id)) continue
        const blob = await getMedia(id).catch(() => null)
        if (!live) return
        held.current.set(id, blob ? { url: URL.createObjectURL(blob), blob } : 'missing')
        publish()
      }
    })()
    return () => {
      live = false
    }
  }, [wanted])

  useEffect(() => {
    const all = held.current
    return () => {
      for (const recording of all.values()) if (recording !== 'missing') URL.revokeObjectURL(recording.url)
      all.clear()
    }
  }, [])

  return loaded
}

export interface VoicePlayer {
  activeId: string | null
  playing: boolean
  /** Seconds into the active note. */
  time: number
  failedId: string | null
  toggle: (note: VoiceNote) => void
  seek: (note: VoiceNote, seconds: number) => void
  stop: () => void
  /** How loud the sound is right now, 0 to 1. Read each frame, so it is not state. */
  level: () => number
  /** The same, but silent when it could not be measured: a mouth that moves by itself would not be theirs. */
  loudness: () => number
}

/** One sound at a time. It stops when the screen is put away, and nothing here starts without a tap. */
export function useVoicePlayer(recordings: ReadonlyMap<string, Recording>): VoicePlayer {
  const audio = useRef<HTMLAudioElement | null>(null)
  const active = useRef<string | null>(null)
  const levels = useRef<Float32Array | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [failedId, setFailedId] = useState<string | null>(null)

  const element = useCallback(() => {
    if (audio.current) return audio.current
    const sound = new Audio()
    sound.preload = 'auto'
    // Heard once it has really started, not when it was asked to.
    sound.addEventListener('playing', () => {
      const { voiceNotes, updateVoiceNote } = useRecoveryStore.getState()
      const id = active.current
      if (id && voiceNotes[id] && !voiceNotes[id].heardAtISO) updateVoiceNote(id, { heardAtISO: new Date().toISOString() })
    })
    sound.addEventListener('play', () => setPlaying(true))
    sound.addEventListener('pause', () => setPlaying(false))
    sound.addEventListener('ended', () => {
      setPlaying(false)
      setTime(0)
    })
    sound.addEventListener('timeupdate', () => setTime(sound.currentTime))
    sound.addEventListener('error', () => {
      if (!sound.getAttribute('src')) return
      setPlaying(false)
      setFailedId(active.current)
    })
    audio.current = sound
    return sound
  }, [])

  const stop = useCallback(() => {
    const sound = audio.current
    active.current = null
    levels.current = null
    setActiveId(null)
    setPlaying(false)
    setTime(0)
    if (!sound) return
    sound.pause()
    sound.removeAttribute('src')
    sound.load()
  }, [])

  /** Points the player at a note, if it is not already. False when there is nothing to play. */
  const select = useCallback((note: VoiceNote) => {
    const recording = recordings.get(note.mediaId)
    if (!recording || recording === 'missing') return false
    if (active.current === note.id) return true
    const sound = element()
    sound.pause()
    sound.src = recording.url
    active.current = note.id
    levels.current = null
    setActiveId(note.id)
    setTime(0)
    setFailedId(null)
    void decode(recording.blob).then((decoded) => {
      if (active.current === note.id) levels.current = decoded?.levels ?? null
    })
    return true
  }, [element, recordings])

  const toggle = useCallback((note: VoiceNote) => {
    const same = active.current === note.id
    if (!select(note)) return
    const sound = element()
    if (same && !sound.paused) {
      sound.pause()
      return
    }
    setFailedId(null)
    sound.play().catch((error: unknown) => {
      // A pause or another note while it was starting is not a failure.
      if (error instanceof Error && error.name === 'AbortError') return
      setPlaying(false)
      setFailedId(note.id)
    })
  }, [element, select])

  const seek = useCallback((note: VoiceNote, seconds: number) => {
    if (!select(note)) return
    element().currentTime = seconds
    setTime(seconds)
  }, [element, select])

  const level = useCallback(() => {
    const sound = audio.current
    if (!sound || sound.paused) return 0
    return levels.current ? levels.current[Math.floor(sound.currentTime * LEVELS_PER_SECOND)] ?? 0 : 0.3
  }, [])
  const loudness = useCallback(() => (levels.current ? level() : 0), [level])

  useEffect(() => {
    const away = () => {
      if (document.hidden) audio.current?.pause()
    }
    const gone = () => audio.current?.pause()
    document.addEventListener('visibilitychange', away)
    window.addEventListener('pagehide', gone)
    return () => {
      document.removeEventListener('visibilitychange', away)
      window.removeEventListener('pagehide', gone)
      stop()
    }
  }, [stop])

  return useMemo(
    () => ({ activeId, playing, time, failedId, toggle, seek, stop, level, loudness }),
    [activeId, playing, time, failedId, toggle, seek, stop, level, loudness],
  )
}
