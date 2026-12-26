// What the phone can tell about a recording before playing it. No store: the link page uses this too.
import { MAX_SECONDS, isAudioType } from '@/lib/voice-link/format'

export const MAX_FILE_BYTES = 15 * 1024 * 1024
/** Loudness readings per second of sound. */
export const LEVELS_PER_SECOND = 30

export interface Decoded {
  seconds: number
  /** 0 to 1, scaled to the recording's own loud parts so a quiet voice still moves. */
  levels: Float32Array
}

/** Decoded at a low rate: ten minutes at 44.1 kHz is too much memory for a small phone. Null when it cannot be read. */
export async function decode(blob: Blob): Promise<Decoded | null> {
  for (const rate of [8000, 44100]) {
    try {
      const context = new OfflineAudioContext(1, 1, rate)
      // Decoding takes the buffer, so each try reads its own.
      const sound = await context.decodeAudioData(await blob.arrayBuffer())
      const samples = sound.getChannelData(0)
      const step = Math.max(1, Math.floor(sound.sampleRate / LEVELS_PER_SECOND))
      const levels = new Float32Array(Math.ceil(samples.length / step))
      for (let at = 0; at < levels.length; at++) {
        let sum = 0
        const end = Math.min(samples.length, (at + 1) * step)
        for (let i = at * step; i < end; i++) sum += (samples[i] ?? 0) ** 2
        levels[at] = Math.sqrt(sum / Math.max(1, end - at * step))
      }
      const loud = Float32Array.from(levels).sort()[Math.floor(levels.length * 0.95)] || 1
      for (let at = 0; at < levels.length; at++) levels[at] = Math.min(1, (levels[at] ?? 0) / loud)
      return { seconds: sound.duration, levels }
    } catch {
      // The next rate, then give up.
    }
  }
  return null
}

const BY_EXTENSION: Record<string, string> = {
  opus: 'audio/ogg',
  ogg: 'audio/ogg',
  oga: 'audio/ogg',
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  aac: 'audio/aac',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  webm: 'audio/webm',
  flac: 'audio/flac',
  amr: 'audio/amr',
  '3gp': 'audio/3gpp',
  caf: 'audio/x-caf',
}

/** Messaging apps hand files over with all sorts of types, or none. */
function audioTypeOf(file: File): string | null {
  const type = file.type.toLowerCase()
  if (isAudioType(type)) return type
  return BY_EXTENSION[file.name.split('.').pop()?.toLowerCase() ?? ''] ?? null
}

export type Prepared = { ok: true; blob: Blob; seconds: number } | { ok: false; problem: string }

/** Checks a file someone was sent, and gives it a type the store accepts. */
export async function prepareAudioFile(file: File): Promise<Prepared> {
  if (file.size > MAX_FILE_BYTES) return { ok: false, problem: 'That file is too big. It can be up to 15 MB.' }
  const type = audioTypeOf(file)
  if (!type) return { ok: false, problem: 'That doesn’t look like a sound file.' }
  const blob = new Blob([file], { type })
  const decoded = await decode(blob)
  if (!decoded || !(decoded.seconds > 0)) {
    return { ok: false, problem: 'This phone couldn’t read that recording. Try saving it again from the app it came in.' }
  }
  if (decoded.seconds > MAX_SECONDS) return { ok: false, problem: 'That’s longer than 10 minutes.' }
  return { ok: true, blob, seconds: decoded.seconds }
}
