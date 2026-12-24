import type { Avatar } from '@/store/types'
import { CLOTHES, CLOTHES_COLOURS, FACIAL_HAIRS, GLASSES, HAIR_COLOURS, HAIRS, isWrapped, pick } from './catalogue'
import { KEEPSAKES } from './keepsakes'

/** Said aloud in place of the picture. */
export function describeFigure(avatar: Avatar): string {
  const hair = pick(HAIRS, avatar.hair)
  const glasses = pick(GLASSES, avatar.glasses)
  const facialHair = pick(FACIAL_HAIRS, avatar.facialHair)
  const kept = KEEPSAKES.filter(({ id }) => avatar.wearing.includes(id) && !(id === 'beanie' && isWrapped(avatar)))
  return [
    hair.id === 'none' ? 'no hair' : `${hair.label} in ${pick(HAIR_COLOURS, avatar.hairColour).label}`,
    facialHair.id !== 'none' && facialHair.label,
    glasses.id !== 'none' && `${glasses.label} glasses`,
    `${pick(CLOTHES, avatar.clothing).label} in ${pick(CLOTHES_COLOURS, avatar.clothingColour).label}`,
    ...kept.map(({ label }) => label),
  ].filter(Boolean).join(', ').toLowerCase()
}
