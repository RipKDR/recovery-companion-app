import type { Avatar, Look } from '@/store/types'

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
  { id: 'ebony', label: 'Ebony', colour: '#4b2f25' },
  { id: 'umber', label: 'Umber', colour: '#6a4533' },
  { id: 'walnut', label: 'Walnut', colour: '#805539' },
  { id: 'chestnut', label: 'Chestnut', colour: '#976343' },
  { id: 'honey', label: 'Honey', colour: '#b67f55' },
  { id: 'olive', label: 'Olive', colour: '#c89a6c' },
  { id: 'sand', label: 'Sand', colour: '#dab38b' },
  { id: 'rose', label: 'Rose', colour: '#e5bda2' },
  { id: 'chalk', label: 'Chalk', colour: '#f0d7c3' },
]

export const AGES: Options<Option> = [
  { id: 'young', label: 'Younger' },
  { id: 'mid', label: 'Middle' },
  { id: 'older', label: 'Older' },
]

export const SHAPES: Options<Option> = [
  { id: 'soft', label: 'Soft' },
  { id: 'round', label: 'Round' },
  { id: 'square', label: 'Square' },
  { id: 'long', label: 'Long' },
  { id: 'heavy', label: 'Full' },
]

export const BUILDS: Options<Option> = [
  { id: 'slim', label: 'Slim' },
  { id: 'average', label: 'Medium' },
  { id: 'curvy', label: 'Curvy' },
  { id: 'broad', label: 'Broad' },
  { id: 'big', label: 'Big' },
]

export const CHESTS: Options<Option> = [
  { id: 'flat', label: 'Flat' },
  { id: 'full', label: 'Full' },
]

export const HAIRS: Options<Option> = [
  { id: 'crop', label: 'Short crop' },
  { id: 'fade', label: 'Fade' },
  { id: 'curls', label: 'Curls' },
  { id: 'locs', label: 'Locs' },
  { id: 'none', label: 'None' },
  { id: 'long', label: 'Long' },
  { id: 'chin', label: 'Chin length' },
  { id: 'headscarf', label: 'Headscarf' },
  { id: 'round', label: 'Round' },
  { id: 'braids', label: 'Braids' },
  { id: 'tied', label: 'Tied up' },
  { id: 'turban', label: 'Turban' },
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
  { id: 'grin', label: 'Big smile' },
  { id: 'level', label: 'Level' },
  { id: 'resting', label: 'Eyes closed' },
  { id: 'aside', label: 'Looking aside' },
]

export const FACIAL_HAIRS: Options<Option> = [
  { id: 'none', label: 'None' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'moustache', label: 'Moustache' },
  { id: 'beard', label: 'Beard' },
  { id: 'fullbeard', label: 'Long beard' },
]

export const EYES: Options<Option> = [
  { id: 'open', label: 'Open' },
  { id: 'round', label: 'Round' },
  { id: 'narrow', label: 'Narrow' },
  { id: 'hooded', label: 'Hooded' },
]

export const IRISES: Options<Colour> = [
  { id: 'brown', label: 'Brown', colour: '#4a2f1c' },
  { id: 'hazel', label: 'Hazel', colour: '#8a6534' },
  { id: 'green', label: 'Green', colour: '#5b7a4e' },
  { id: 'blue', label: 'Blue', colour: '#4f7f99' },
  { id: 'grey', label: 'Grey', colour: '#7f8b92' },
]

export const BROWS: Options<Option> = [
  { id: 'thin', label: 'Thin' },
  { id: 'medium', label: 'Medium' },
  { id: 'thick', label: 'Thick' },
]

export const NOSES: Options<Option> = [
  { id: 'straight', label: 'Straight' },
  { id: 'broad', label: 'Broad' },
  { id: 'small', label: 'Small' },
  { id: 'strong', label: 'Long' },
]

export const LIPS: Options<Option> = [
  { id: 'thin', label: 'Thin' },
  { id: 'full', label: 'Full' },
]

export const LIPSTICKS: Options<Option> = [
  { id: 'none', label: 'None' },
  { id: 'red', label: 'Red' },
  { id: 'berry', label: 'Berry' },
]

export const GLASSES: Options<Option> = [
  { id: 'none', label: 'None' },
  { id: 'round', label: 'Round' },
  { id: 'square', label: 'Square' },
]

export const FRAMES: Options<Colour> = [
  { id: 'black', label: 'Black', colour: '#201a18' },
  { id: 'red', label: 'Red', colour: '#b9473b' },
  { id: 'gold', label: 'Gold', colour: '#c79a3f' },
  { id: 'blue', label: 'Blue', colour: '#3f6fa8' },
  { id: 'clear', label: 'Clear', colour: '#cfd6da' },
]

export const EARRINGS: Options<Option> = [
  { id: 'none', label: 'None' },
  { id: 'stud', label: 'Stud' },
  { id: 'hoop', label: 'Hoop' },
]

export const TATTOOS: Options<Option> = [
  { id: 'none', label: 'None' },
  { id: 'sleeve', label: 'Sleeve' },
  { id: 'snake', label: 'Snake' },
  { id: 'bands', label: 'Bands' },
  { id: 'fern', label: 'Fern' },
]

export const HOLDING: Options<Option> = [
  { id: 'none', label: 'Nothing' },
  { id: 'coffee', label: 'Coffee' },
]

/** One thing that is there or not. */
const mark = (id: string, label: string): Options<Option> => [{ id: 'none', label: 'None' }, { id, label }]

export const CLOTHES: Options<Option> = [
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'tee', label: 'T-shirt' },
  { id: 'shirt', label: 'Shirt' },
  { id: 'knit', label: 'Roll neck' },
]

/** The keyring's strap colours by the same ids, lifted so folds and seams can be seen, and a few more. */
export const CLOTHES_COLOURS: Options<Colour> = [
  { id: 'graphite', label: 'Graphite', colour: '#454b54' },
  { id: 'oxblood', label: 'Oxblood', colour: '#8a3240' },
  { id: 'forest', label: 'Forest', colour: '#3c7358' },
  { id: 'navy', label: 'Navy', colour: '#3a5690' },
  { id: 'tan', label: 'Tan', colour: '#a97a48' },
  { id: 'plum', label: 'Plum', colour: '#7a4c8c' },
  { id: 'oat', label: 'Oat', colour: '#cfc3a9' },
  { id: 'rust', label: 'Rust', colour: '#c4572f' },
  { id: 'mustard', label: 'Mustard', colour: '#cf9a34' },
  { id: 'sky', label: 'Sky', colour: '#7fa6bd' },
  { id: 'white', label: 'White', colour: '#ece6da' },
]

export const PATTERNS: Options<Option> = [
  { id: 'plain', label: 'Plain' },
  { id: 'stripe', label: 'Stripes' },
  { id: 'check', label: 'Check' },
  { id: 'sun', label: 'Sunrise' },
]

/** A wrap with no colour of its own takes the hair colour, as every wrap did before it could have one. */
export const WRAPS: Options<Colour> = [{ id: 'hair', label: 'Hair colour', colour: '' }, ...CLOTHES_COLOURS]

/** Every part there is. A look is one id from each; anything else in it is ignored. */
export const PARTS: Record<keyof Look, Options<Option>> = {
  skin: SKINS,
  age: AGES,
  shape: SHAPES,
  build: BUILDS,
  chest: CHESTS,
  hair: HAIRS,
  hairColour: HAIR_COLOURS,
  wrap: WRAPS,
  face: FACES,
  facialHair: FACIAL_HAIRS,
  eyes: EYES,
  iris: IRISES,
  brows: BROWS,
  nose: NOSES,
  lips: LIPS,
  lipstick: LIPSTICKS,
  glasses: GLASSES,
  frames: FRAMES,
  earring: EARRINGS,
  freckles: mark('freckles', 'Freckles'),
  lashes: mark('lashes', 'Lashes'),
  nosering: mark('ring', 'Nose ring'),
  browcut: mark('cut', 'Brow cut'),
  neck: mark('star', 'Neck tattoo'),
  tattoo: TATTOOS,
  holding: HOLDING,
  clothing: CLOTHES,
  clothingColour: CLOTHES_COLOURS,
  pattern: PATTERNS,
}

/** Every part, plainly. New parts on a figure saved before they existed start here. */
export const PLAIN: Readonly<Required<Look>> = {
  skin: 'honey',
  age: 'young',
  shape: 'soft',
  build: 'average',
  chest: 'flat',
  hair: 'crop',
  hairColour: 'black',
  wrap: 'hair',
  face: 'calm',
  facialHair: 'none',
  eyes: 'open',
  iris: 'brown',
  brows: 'medium',
  nose: 'straight',
  lips: 'thin',
  lipstick: 'none',
  glasses: 'none',
  frames: 'black',
  earring: 'none',
  freckles: 'none',
  lashes: 'none',
  nosering: 'none',
  browcut: 'none',
  neck: 'none',
  tattoo: 'none',
  holding: 'none',
  clothing: 'hoodie',
  clothingColour: 'graphite',
  pattern: 'plain',
}

const { skin, hair, hairColour, face, facialHair, glasses, clothing, clothingColour } = PLAIN
export const DEFAULT_AVATAR: Avatar = { skin, hair, hairColour, face, facialHair, glasses, clothing, clothingColour, wearing: [] }

const KEYS = Object.keys(PLAIN) as (keyof Look)[]
const known = (key: keyof Look, id: unknown): id is string => typeof id === 'string' && PARTS[key].some((option) => option.id === id)

/** Every part by a name this version has. A backup or a later version may hold one it does not: that part is plain. */
export function resolve(look: Partial<Record<keyof Look, unknown>>): Required<Look> {
  const whole = { ...PLAIN }
  for (const key of KEYS) {
    const id = look[key]
    if (known(key, id)) whole[key] = id
  }
  return whole
}

/** A look someone else sent. Only part names this version knows are read; everything else in it is left behind. */
export function readLook(value: unknown): Look | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined
  const given: Partial<Record<keyof Look, unknown>> = Object.fromEntries(Object.entries(value))
  return KEYS.some((key) => known(key, given[key])) ? resolve(given) : undefined
}

/** The option chosen for one part. */
export function chosen<T extends Option>(options: Options<T>, look: Look, key: keyof Look): T {
  const id = resolve(look)[key]
  return options.find((option) => option.id === id) ?? options[0]
}

/** Headwear that leaves no room for the beanie. */
export const isWrapped = (look: Look) => look.hair === 'headscarf' || look.hair === 'turban'
