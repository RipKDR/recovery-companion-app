import { STRAPS } from '@/components/home/keyring-style'
import type { Avatar } from '@/store/types'

export interface Option {
  id: string
  label: string
}
export interface Colour extends Option {
  colour: string
}

type Options<T> = readonly [T, ...T[]]

// Named for what they look like, never for who might choose them. Skin runs deep to light.
export const SKINS: Options<Colour> = [
  { id: 'umber', label: 'Umber', colour: '#6a4533' },
  { id: 'walnut', label: 'Walnut', colour: '#805539' },
  { id: 'chestnut', label: 'Chestnut', colour: '#976343' },
  { id: 'honey', label: 'Honey', colour: '#b67f55' },
  { id: 'olive', label: 'Olive', colour: '#c89a6c' },
  { id: 'sand', label: 'Sand', colour: '#dab38b' },
  { id: 'rose', label: 'Rose', colour: '#e5bda2' },
  { id: 'chalk', label: 'Chalk', colour: '#f0d7c3' },
]

export const HAIRS: Options<Option> = [
  { id: 'crop', label: 'Short crop' },
  { id: 'curls', label: 'Curls' },
  { id: 'round', label: 'Round' },
  { id: 'braids', label: 'Braids' },
  { id: 'chin', label: 'Chin length' },
  { id: 'long', label: 'Long' },
  { id: 'tied', label: 'Tied up' },
  { id: 'headscarf', label: 'Headscarf' },
  { id: 'turban', label: 'Turban' },
  { id: 'none', label: 'None' },
]

export const HAIR_COLOURS: Options<Colour> = [
  { id: 'black', label: 'Black', colour: '#3d3633' },
  { id: 'brown', label: 'Brown', colour: '#5b3d2b' },
  { id: 'copper', label: 'Copper', colour: '#a0552f' },
  { id: 'straw', label: 'Straw', colour: '#cba566' },
  { id: 'grey', label: 'Grey', colour: '#93918d' },
  { id: 'white', label: 'White', colour: '#ebe7de' },
  { id: 'plum', label: 'Plum', colour: '#6b4560' },
  { id: 'teal', label: 'Teal', colour: '#3c6a68' },
]

export const FACES: Options<Option> = [
  { id: 'calm', label: 'Calm' },
  { id: 'smile', label: 'Smile' },
  { id: 'level', label: 'Level' },
  { id: 'resting', label: 'Eyes closed' },
  { id: 'aside', label: 'Looking aside' },
]

export const FACIAL_HAIRS: Options<Option> = [
  { id: 'none', label: 'None' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'moustache', label: 'Moustache' },
  { id: 'beard', label: 'Beard' },
]

export const GLASSES: Options<Option> = [
  { id: 'none', label: 'None' },
  { id: 'round', label: 'Round' },
  { id: 'square', label: 'Square' },
]

export const CLOTHES: Options<Option> = [
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'tee', label: 'T-shirt' },
  { id: 'shirt', label: 'Shirt' },
  { id: 'knit', label: 'Roll neck' },
]

/** The keyring's strap colours, so the figure and the ring come from one drawer. */
export const CLOTHES_COLOURS: Options<Colour> = [...STRAPS, { id: 'oat', label: 'Oat', colour: '#cfc3a9' }]

export const DEFAULT_AVATAR: Avatar = {
  skin: 'honey',
  hair: 'crop',
  hairColour: 'black',
  face: 'calm',
  facialHair: 'none',
  glasses: 'none',
  clothing: 'hoodie',
  clothingColour: 'graphite',
  wearing: [],
}

/** The option with this id, or the first: a restored backup may name one this version does not have. */
export const pick = <T extends Option>(options: Options<T>, id: string | undefined): T => options.find((option) => option.id === id) ?? options[0]

/** Headwear that leaves no room for the beanie. */
export const isWrapped = (avatar: Avatar) => avatar.hair === 'headscarf' || avatar.hair === 'turban'
