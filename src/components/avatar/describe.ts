import type { Avatar, Look } from '@/store/types'
import { CLOTHES, CLOTHES_COLOURS, FACIAL_HAIRS, GLASSES, HAIR_COLOURS, HAIRS, chosen, isWrapped, resolve } from './catalogue'
import { KEEPSAKES } from './keepsakes'

/** Said aloud in place of the picture. */
export function describeFigure(avatar: Look & Partial<Pick<Avatar, 'wearing'>>): string {
  const hair = chosen(HAIRS, avatar, 'hair')
  const glasses = chosen(GLASSES, avatar, 'glasses')
  const facialHair = chosen(FACIAL_HAIRS, avatar, 'facialHair')
  const kept = KEEPSAKES.filter(({ id }) => avatar.wearing?.includes(id) && !(id === 'beanie' && isWrapped(avatar)))
  const own = isWrapped(avatar) && resolve(avatar).wrap !== 'hair'
  const hairColour = own ? CLOTHES_COLOURS.find(({ id }) => id === avatar.wrap) : chosen(HAIR_COLOURS, avatar, 'hairColour')
  return [
    hair.id === 'none' ? 'no hair' : `${hair.label} in ${hairColour?.label}`,
    facialHair.id !== 'none' && facialHair.label,
    glasses.id !== 'none' && `${glasses.label} glasses`,
    `${chosen(CLOTHES, avatar, 'clothing').label} in ${chosen(CLOTHES_COLOURS, avatar, 'clothingColour').label}`,
    ...kept.map(({ label }) => label),
  ].filter(Boolean).join(', ').toLowerCase()
}
