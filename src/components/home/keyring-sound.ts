import { Capacitor } from '@capacitor/core'
import { haptics } from '@/lib/haptics'
import type { KeyringFeedback } from '@/store/types'

export function makeAudio() {
  const Ctor = window.AudioContext
  return Ctor ? new Ctor() : null
}

/**
 * Sound and haptics without a touch first. A native shell allows both; a browser only once the page has been used,
 * and otherwise blocks them with a console warning.
 */
export function feedbackAllowedUnprompted() {
  return Capacitor.isNativePlatform() || navigator.userActivation?.hasBeenActive === true
}

/** A short struck-plastic-on-steel click: three inharmonic partials with fast decays. */
export function clink(audio: AudioContext | null, pitch: number, strength: number) {
  if (!audio || audio.state === 'closed') return
  // A suspended context queues sounds and plays them all at once when it resumes. Only queue inside a gesture,
  // where the resume that was just asked for goes through.
  if (audio.state !== 'running' && !navigator.userActivation?.isActive) return
  const t = audio.currentTime
  const vol = Math.min(0.16, 0.025 + strength * 0.012)
  for (const [mult, decay] of [
    [1, 0.22],
    [2.76, 0.12],
    [5.4, 0.06],
  ]) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.value = pitch * mult
    gain.gain.setValueAtTime(vol / mult, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + decay + 0.02)
  }
}

/**
 * Plays what the keyring will do under `mode`, so choosing a setting can be felt. Call from the tap that chose it:
 * the browser only lets sound start inside a gesture.
 */
export function previewKeyringFeedback(mode: KeyringFeedback) {
  if (mode === 'silent') return
  haptics.light()
  if (mode !== 'jingle') return
  const audio = makeAudio()
  if (!audio) return
  void audio.resume()
  clink(audio, 2600, 5)
  window.setTimeout(() => clink(audio, 3100, 4), 70)
  window.setTimeout(() => clink(audio, 2450, 3), 150)
  window.setTimeout(() => void audio.close(), 700)
}
