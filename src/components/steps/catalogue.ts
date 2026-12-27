import type { CSSProperties } from 'react'
import type { StepBook } from '@/store/types'
import { stepProgress } from './use-step-progress'

/** Cloth and leather. The id is what a cover keeps, so a colour can be tuned later without repainting anyone's book. */
export const COVER_COLOURS = [
  { id: 'graphite', name: 'Graphite cloth', hex: '#3a4046', material: 'cloth' },
  { id: 'ink', name: 'Ink blue cloth', hex: '#22314f', material: 'cloth' },
  { id: 'sea', name: 'Sea cloth', hex: '#24545f', material: 'cloth' },
  { id: 'forest', name: 'Forest cloth', hex: '#234536', material: 'cloth' },
  { id: 'moss', name: 'Moss cloth', hex: '#565f38', material: 'cloth' },
  { id: 'ochre', name: 'Ochre cloth', hex: '#a9761f', material: 'cloth' },
  { id: 'rust', name: 'Rust cloth', hex: '#8f432c', material: 'cloth' },
  { id: 'sand', name: 'Sand linen', hex: '#c5b291', material: 'cloth' },
  { id: 'linen', name: 'Undyed linen', hex: '#ded4bf', material: 'cloth' },
  { id: 'oxblood', name: 'Oxblood leather', hex: '#5d2227', material: 'leather' },
  { id: 'plum', name: 'Plum leather', hex: '#4a2a45', material: 'leather' },
  { id: 'chestnut', name: 'Chestnut leather', hex: '#6e3d22', material: 'leather' },
  { id: 'tan', name: 'Tan leather', hex: '#9b6b3c', material: 'leather' },
  { id: 'black', name: 'Black leather', hex: '#1c1b1f', material: 'leather' },
] as const

export const PATTERNS = [
  { id: 'none', name: 'Plain' },
  { id: 'rules', name: 'Pinstripe' },
  { id: 'dots', name: 'Dots' },
  { id: 'waves', name: 'Water' },
  { id: 'hills', name: 'Hills' },
  { id: 'stars', name: 'Night sky' },
  { id: 'leaves', name: 'Leaves' },
  { id: 'scallops', name: 'Scallops' },
  { id: 'weave', name: 'Basket weave' },
  { id: 'sunrise', name: 'First light' },
  { id: 'path', name: 'Track' },
] as const

export type PatternId = (typeof PATTERNS)[number]['id']

export const patternId = (value: string | undefined): PatternId => PATTERNS.find((item) => item.id === value)?.id ?? 'none'

export const isCustomColour = (colour: string) => /^#[0-9a-f]{6}$/i.test(colour)

/** The paint for a cover. An id this version does not know falls back to graphite. */
export function coverPaint(colour: string): { hex: string; material: 'cloth' | 'leather'; light: boolean } {
  const known = COVER_COLOURS.find((item) => item.id === colour)
  const hex = known?.hex ?? (isCustomColour(colour) ? colour : COVER_COLOURS[0].hex)
  const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16))
  // Only picks the stamp's ink. The title sits on its own paper label, so it never depends on this.
  return { hex, material: known?.material ?? 'cloth', light: 0.299 * r + 0.587 * g + 0.114 * b > 150 }
}

/** The back cover rim and the leaves on either side move as the member goes through the step. */
export function leafStyle(number: number, total: number, colour: string): CSSProperties {
  const progress = total > 0 ? number / total : 0
  return {
    '--cover': coverPaint(colour).hex,
    '--leaf-left': `${2 + progress * 7}px`,
    '--leaf-right': `${9 - progress * 7}px`,
  } as CSSProperties
}

/** A colour no book on the shelf is wearing yet, so a plain new one is still told apart. */
export function unusedColour(books: readonly StepBook[]): string {
  const worn = new Set(books.map((book) => book.cover.colour))
  return COVER_COLOURS.find((item) => !worn.has(item.id))?.id ?? COVER_COLOURS[books.length % COVER_COLOURS.length].id
}

/** Everything written in a book, archived questions included: what removing it would lose. */
export const writtenCount = (book: Pick<StepBook, 'answers'>) => Object.values(book.answers).filter((answer) => answer.answer.trim()).length

export const answerCount = (count: number) => `${count} ${count === 1 ? 'answer' : 'answers'}`

/** Where a book is up to, in plain words. Finished means through with a sponsor, not a count of answers. */
export function upTo(book: Pick<StepBook, 'answers' | 'signoffs'>): string {
  const count = writtenCount(book)
  const { steps, current } = stepProgress(book.answers, book.signoffs)
  const through = steps.filter((step) => step.completed).length
  if (steps.length > 0 && through === steps.length) return `All twelve through with a sponsor, ${answerCount(count)}`
  if (count === 0) return through > 0 ? `${through} through with a sponsor` : 'Nothing written yet'
  return `Step ${current.number}, ${answerCount(count)}`
}

export function startedOn(book: Pick<StepBook, 'startedAtISO'>): string {
  const at = new Date(book.startedAtISO)
  if (!book.startedAtISO || Number.isNaN(at.getTime())) return 'Your first book'
  return `Started ${at.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}`
}
