import { makeAudio } from '@/components/home/keyring-sound'

/**
 * Buzzers for the share timer, made in the browser's sound engine so they are original, tiny and work offline. Each
 * one past the first opens up with a meeting-count achievement, counted from the meetings in the member's log.
 */
export interface Buzzer {
  id: string
  name: string
  detail: string
  /** Meetings logged before it can be picked. 0 is open from the start. */
  unlockAt: number
  /** The achievement that marks the unlock, so both pages tell the same story. */
  achievementId?: string
  play: (audio: AudioContext) => void
}

const MASTER = 0.32

/** One shaped note: a start and end pitch, an envelope, and an optional filter and wobble. */
function tone(
  audio: AudioContext,
  options: {
    at: number
    length: number
    from: number
    to?: number
    type?: OscillatorType
    volume?: number
    attack?: number
    band?: number
    wobble?: { rate: number; depth: number }
  },
) {
  const { at, length, from, to = from, type = 'sine', volume = 1, attack = 0.01, band, wobble } = options
  const t = audio.currentTime + at
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, t)
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + length)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(MASTER * volume, t + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  let node: AudioNode = osc
  if (band) {
    const filter = audio.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = band
    filter.Q.value = 3
    node.connect(filter)
    node = filter
  }
  if (wobble) {
    const lfo = audio.createOscillator()
    const depth = audio.createGain()
    lfo.frequency.value = wobble.rate
    depth.gain.value = wobble.depth
    lfo.connect(depth).connect(osc.frequency)
    lfo.start(t)
    lfo.stop(t + length + 0.05)
  }
  node.connect(gain).connect(audio.destination)
  osc.start(t)
  osc.stop(t + length + 0.05)
}

/** A struck bell: a few inharmonic partials that ring out. */
function bell(audio: AudioContext, at: number, pitch: number, volume = 1) {
  for (const [mult, decay, level] of [
    [1, 1.6, 1],
    [2.4, 0.9, 0.45],
    [5.95, 0.35, 0.2],
  ]) {
    tone(audio, { at, length: decay, from: pitch * mult, volume: volume * level, attack: 0.004 })
  }
}

export const BUZZERS: Buzzer[] = [
  {
    id: 'desk-bell',
    name: 'Front desk bell',
    detail: 'Ding. Polite, and hard to argue with',
    unlockAt: 0,
    play: (audio) => {
      bell(audio, 0, 1320)
      bell(audio, 0.28, 1320, 0.8)
    },
  },
  {
    id: 'kitchen-timer',
    name: 'Kitchen timer',
    detail: 'Your share is done, like the toast',
    unlockAt: 1,
    achievementId: 'first-meeting',
    play: (audio) => {
      for (let i = 0; i < 14; i++) tone(audio, { at: i * 0.075, length: 0.06, from: 2350, type: 'square', volume: 0.35, attack: 0.002 })
    },
  },
  {
    id: 'game-show',
    name: 'Game show',
    detail: 'And that is the time we have',
    unlockAt: 5,
    achievementId: 'five-meetings',
    play: (audio) => {
      ;[523, 659, 784, 1047].forEach((pitch, i) =>
        tone(audio, { at: i * 0.11, length: i === 3 ? 0.9 : 0.16, from: pitch, type: 'triangle', volume: 0.9 }),
      )
      tone(audio, { at: 0.33, length: 0.9, from: 1319, type: 'triangle', volume: 0.35 })
    },
  },
  {
    id: 'rubber-duck',
    name: 'Rubber duck',
    detail: 'Two squeaks from the bathtub',
    unlockAt: 10,
    achievementId: 'meeting-regular',
    play: (audio) => {
      for (const at of [0, 0.34]) {
        tone(audio, { at, length: 0.22, from: 1150, to: 760, type: 'sawtooth', volume: 0.6, band: 1500 })
        tone(audio, { at: at + 0.02, length: 0.18, from: 2300, to: 1500, type: 'square', volume: 0.12, band: 2600 })
      }
    },
  },
  {
    id: 'slide-whistle',
    name: 'Slide whistle',
    detail: 'Wheeee, then down to land',
    unlockAt: 25,
    achievementId: 'twenty-five-meetings',
    play: (audio) => {
      tone(audio, { at: 0, length: 0.45, from: 600, to: 1900, wobble: { rate: 6, depth: 18 }, volume: 0.8 })
      tone(audio, { at: 0.5, length: 0.7, from: 1900, to: 380, wobble: { rate: 6, depth: 18 }, volume: 0.8 })
    },
  },
  {
    id: 'kazoo-fanfare',
    name: 'Kazoo fanfare',
    detail: 'Ta ta ta taaa, played by a kazoo',
    unlockAt: 50,
    achievementId: 'meeting-committed',
    play: (audio) => {
      const notes: [number, number, number][] = [
        [0, 0.13, 392],
        [0.17, 0.13, 392],
        [0.34, 0.13, 392],
        [0.51, 0.75, 523],
      ]
      for (const [at, length, pitch] of notes) {
        tone(audio, { at, length, from: pitch, type: 'sawtooth', volume: 0.55, band: 1100, wobble: { rate: 7, depth: 9 } })
      }
    },
  },
  {
    id: 'boing',
    name: 'Cartoon boing',
    detail: 'A spring that has had a long day',
    unlockAt: 100,
    achievementId: 'meeting-veteran',
    play: (audio) => {
      tone(audio, { at: 0, length: 0.9, from: 120, to: 260, wobble: { rate: 14, depth: 70 }, volume: 0.9 })
      tone(audio, { at: 0, length: 0.25, from: 90, to: 60, type: 'triangle', volume: 0.5 })
    },
  },
]

export const DEFAULT_BUZZER = BUZZERS[0]

export function buzzerById(id: string | undefined): Buzzer {
  return BUZZERS.find((buzzer) => buzzer.id === id) ?? DEFAULT_BUZZER
}

export function isUnlocked(buzzer: Buzzer, meetingsLogged: number): boolean {
  return meetingsLogged >= buzzer.unlockAt
}

/** A soft double pip a minute before time. */
export function playWarning(audio: AudioContext) {
  tone(audio, { at: 0, length: 0.12, from: 880, volume: 0.45 })
  tone(audio, { at: 0.18, length: 0.12, from: 880, volume: 0.45 })
}

/**
 * One sound engine for the timer. It has to be started from a tap: browsers only let sound begin inside a gesture,
 * and once running it can play the buzzer later on its own.
 */
export function createTimerAudio(): AudioContext | null {
  const audio = makeAudio()
  if (audio) void audio.resume()
  return audio
}

/** Plays a buzzer once, from a tap, closing its engine after. For previews in the picker. */
export function previewBuzzer(buzzer: Buzzer) {
  const audio = createTimerAudio()
  if (!audio) return
  buzzer.play(audio)
  window.setTimeout(() => void audio.close(), 2000)
}
