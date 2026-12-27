/**
 * The app's colour, worked out from one seed: a keytag, one of the four looks, or the member's own #rrggbb.
 * Done in OKLCH, where equal numbers look about equally strong in every hue. --primary is the fill, kept true to the
 * tag or pick, with the ink that reads best on it. --primary-text and each other text colour are walked lighter or
 * darker until they measure up on every surface they can sit on, measured on the very numbers the browser is given. Pure, with no imports, so scripts/palette-self-check.ts can run it in node.
 */
export type Scheme = 'light' | 'dark'
export type Depth = 'none' | 'soft' | 'deep'

export interface Palette {
  /** CSS custom properties, as the "H S% L%" triples src/index.css reads. */
  vars: Record<string, string>
  /** The background as #rrggbb, for the browser's own bars. */
  background: string
}

interface Mood {
  hue: number
  /** Chroma of the ink. */
  chroma: number
  /** OKLab lightness the ink starts from, on paper and on graphite. */
  light: number
  dark: number
  /** How strongly this colour tints the surfaces. 0 leaves them neutral. */
  tint: number
  /** Hue of the surfaces by day and by night, where it differs from the ink's. */
  paper?: number
  night?: number
  /** Hue of the ink by day, where the night's would turn muddy once darkened enough to read. */
  day?: number
  /** More or less tint on dark surfaces. */
  nightTint?: number
  /** Moves dark surfaces down. */
  shade?: number
  /** How strongly the day's paper is washed, where that differs from the tint. */
  wash?: number
  /** Moves the day's paper lighter or darker. */
  lift?: number
  /** OKLCH of fills, where they keep a brighter colour than words can be read in. */
  fill?: readonly [number, number, number]
}

// Keytags by id (see components/home/keytags.ts; every year from the second is black), then the four looks.
const NAMED = {
  // White welcome: a clean warm white and a brown-black ink, cream on warm charcoal by night. A beginning, and as
  // considered as any colour after it.
  welcome: { hue: 75, chroma: 0.028, light: 0.36, dark: 0.93, tint: 1.25, paper: 85, night: 75, nightTint: 0.35, wash: 0.65, lift: 0.014 },
  // Apricot.
  '30d': { hue: 56, chroma: 0.15, light: 0.56, dark: 0.8, tint: 1, paper: 66, night: 60, nightTint: 1.15, wash: 2.5, fill: [0.76, 0.15, 60] },
  '60d': { hue: 154, chroma: 0.11, light: 0.46, dark: 0.82, tint: 1, wash: 1.4 },
  // Rosy brick. The hue stays well round from the app's danger red, and the colour quieter than it.
  '90d': { hue: 37, chroma: 0.133, light: 0.45, dark: 0.7, tint: 0.95, paper: 12, night: 20, nightTint: 1.15, wash: 2, fill: [0.55, 0.132, 37] },
  '6m': { hue: 257, chroma: 0.125, light: 0.46, dark: 0.8, tint: 1.05 },
  // True yellow to press and butter to sit on; the ochre is for words only.
  '9m': { hue: 90, chroma: 0.14, light: 0.54, dark: 0.89, tint: 1, paper: 95, night: 95, day: 75, nightTint: 0.9, wash: 4.2, fill: [0.86, 0.165, 92] },
  // Glow in the dark: lime by day, and by night the ink and the graphite itself take a faint phosphor cast.
  '1y': { hue: 127, chroma: 0.14, light: 0.45, dark: 0.93, tint: 1, paper: 122, night: 135, nightTint: 1.35, wash: 3.8, lift: 0.004, fill: [0.89, 0.16, 124] },
  // Grey: pewter paper and silver, with no blue in it to be taken for a faded six months.
  '18m': { hue: 250, chroma: 0.012, light: 0.43, dark: 0.82, tint: 0.2, lift: -0.028, fill: [0.72, 0.01, 250] },
  black: { hue: 270, chroma: 0.004, light: 0.22, dark: 0.935, tint: 0.12, shade: -0.028 },
  graphite: { hue: 250, chroma: 0.008, light: 0.24, dark: 0.945, tint: 0.3 },
  jade: { hue: 170, chroma: 0.09, light: 0.45, dark: 0.85, tint: 1 },
  berry: { hue: 0, chroma: 0.11, light: 0.43, dark: 0.81, tint: 0.85 },
  ocean: { hue: 240, chroma: 0.1, light: 0.47, dark: 0.85, tint: 1.1 },
} satisfies Record<string, Mood>

// OKLab lightness and tint of each surface, from the graphite and paper the app has always had.
const NIGHT = {
  background: [0.2, 0.016], card: [0.232, 0.018], popover: [0.255, 0.02], muted: [0.25, 0.019],
  secondary: [0.272, 0.022], accent: [0.282, 0.023], border: [0.322, 0.024],
} as const
const PAPER = {
  background: [0.966, 0.011], card: [0.995, 0.004], popover: [0.995, 0.004], muted: [0.946, 0.014],
  secondary: [0.934, 0.016], accent: [0.926, 0.018], border: [0.897, 0.018],
} as const

type Rgb = [number, number, number]

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const mix = (from: number, to: number, by: number) => from + (to - from) * by

export function isHex(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}

function toLinear(value: number) {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function fromLinear(value: number) {
  return value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055
}

/** A #rrggbb as OKLCH. */
export function oklchOf(hex: string): { l: number; c: number; h: number } {
  const channel = (at: number) => toLinear(Number.parseInt(hex.slice(at, at + 2), 16) / 255)
  const r = channel(1)
  const g = channel(3)
  const b = channel(5)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bee = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    c: Math.hypot(a, bee),
    h: (Math.atan2(bee, a) * 180) / Math.PI + (bee < 0 ? 360 : 0),
  }
}

function linearOf(l: number, c: number, h: number): Rgb {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ]
}

/** OKLCH as an sRGB colour from 0 to 1. Chroma a screen can't show is eased off, keeping lightness and hue. */
function rgbOf(l: number, c: number, h: number): Rgb {
  const light = clamp(l, 0, 1)
  let chroma = c
  let linear = linearOf(light, chroma, h)
  while (chroma > 0 && linear.some((value) => value < -0.0005 || value > 1.0005)) {
    chroma = Math.max(0, chroma - 0.002)
    linear = linearOf(light, chroma, h)
  }
  const [r, g, b] = linear
  const encode = (value: number) => fromLinear(clamp(value, 0, 1))
  return [encode(r), encode(g), encode(b)]
}

export function hexOf(l: number, c: number, h: number): string {
  return `#${rgbOf(l, c, h).map((value) => Math.round(value * 255).toString(16).padStart(2, '0')).join('')}`
}

interface Swatch {
  triple: string
  hex: string
  luminance: number
}

function swatch(l: number, c: number, h: number): Swatch {
  const [r, g, b] = rgbOf(l, c, h)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const light = (max + min) / 2
  const delta = max - min
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * light - 1))
  const sector = delta === 0 ? 0 : max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4
  const triple = `${(sector * 60).toFixed(1)} ${(Math.min(1, saturation) * 100).toFixed(1)}% ${(light * 100).toFixed(1)}%`
  // Measured back from the rounded triple, so the promise holds for what is actually painted.
  const [red, green, blue] = paintedRgb(triple)
  return {
    triple,
    hex: `#${[red, green, blue].map((value) => value.toString(16).padStart(2, '0')).join('')}`,
    luminance: 0.2126 * toLinear(red / 255) + 0.7152 * toLinear(green / 255) + 0.0722 * toLinear(blue / 255),
  }
}

/** The 8-bit colour a browser paints for an "H S% L%" triple. */
export function paintedRgb(triple: string): Rgb {
  const [h = 0, s = 0, l = 0] = triple.split(' ').map((part) => Number.parseFloat(part))
  const amount = (s / 100) * Math.min(l / 100, 1 - l / 100)
  const channel = (offset: number) => {
    const k = (offset + h / 30) % 12
    return Math.round((l / 100 - amount * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255)
  }
  return [channel(0), channel(8), channel(4)]
}

function ratio(a: number, b: number) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

/**
 * How far a background scene may go from the page towards the fill, in per cent, with every ink still readable on it.
 * Each colour gets its own: a deep red can be seen far more than a pale white. `check:scenes` measures the result.
 */
function sceneReach(fill: string, page: string, inks: number[]): number {
  const from = paintedRgb(page)
  const to = paintedRgb(fill)
  for (let reach = 60; reach > 0; reach -= 1) {
    // color-mix in srgb, as index.css writes it.
    const [r, g, b] = from.map((v, i) => toLinear((v + (to[i]! - v) * (reach / 100)) / 255))
    const behind = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
    if (inks.every((ink) => ratio(ink, behind) >= 4.6)) return reach
  }
  return 0
}

/** Starts at `l` and walks lighter (1) or darker (-1) until it reads on every surface in `against`. */
function readable(l: number, c: number, h: number, against: number[], target: number, direction: 1 | -1): Swatch {
  for (let step = l; ; step += direction * 0.004) {
    const found = swatch(step, c, h)
    if (step <= 0 || step >= 1 || against.every((surface) => ratio(found.luminance, surface) >= target)) return found
  }
}

/** The words on a fill: whichever of a near-black or near-white reads better, pure if neither is quite enough. */
function inkOn(fill: Swatch, c: number, h: number): Swatch {
  const best = (a: Swatch, b: Swatch) => (ratio(a.luminance, fill.luminance) >= ratio(b.luminance, fill.luminance) ? a : b)
  const tinted = best(swatch(0.22, Math.min(0.03, c), h), swatch(0.99, Math.min(0.006, c), h))
  return ratio(tinted.luminance, fill.luminance) >= 4.5 ? tinted : best(swatch(0, 0, 0), swatch(1, 0, 0))
}

/** The member's own colour. A white, grey or black stays a neutral: rounding noise never picks a hue for it. */
function ownMood(hex: string): Mood {
  const { l, c, h } = oklchOf(hex)
  const strength = c < 0.012 ? 0 : Math.min(1, c / 0.12)
  return {
    hue: h,
    chroma: strength === 0 ? 0 : Math.min(c, 0.13),
    light: mix(0.3, clamp(l, 0.42, 0.5), strength),
    dark: mix(0.91, clamp(l, 0.76, 0.86), strength),
    tint: strength,
    // Their own colour, exactly as picked.
    fill: [l, c, h],
  }
}

// Own properties only: a tag id can arrive from an imported backup.
const isNamed = (colour: string): colour is keyof typeof NAMED => Object.prototype.hasOwnProperty.call(NAMED, colour)

function moodFor(colour: string): Mood {
  if (isHex(colour)) return ownMood(colour)
  if (isNamed(colour)) return NAMED[colour]
  return /^\d+y$/.test(colour) ? NAMED.black : NAMED.welcome
}

/** A pick too pale or too dark to be used as it is, so the member can be told why it looks a little different. */
export function nudged(hex: string): 'pale' | 'dark' | null {
  const { l } = oklchOf(hex)
  return l > 0.86 ? 'pale' : l < 0.36 ? 'dark' : null
}

/**
 * `colour` is a keytag id, one of the four looks, or #rrggbb. Guaranteed for any of them: the app's foreground,
 * muted text and primary reach 4.5:1 on every surface, as does the text on a primary fill, and ring and field
 * edges reach 3:1. Danger and status colours are not part of this and never change.
 */
export function palette(colour: string, depth: Depth, scheme: Scheme, highContrast: boolean, behind = false): Palette {
  const mood = moodFor(colour)
  const dark = scheme === 'dark'
  const levels = dark ? NIGHT : PAPER
  const hue = depth === 'none' ? (dark ? 250 : 100) : ((dark ? mood.night : mood.paper) ?? mood.hue)
  const reach = depth === 'deep' ? (dark ? 2.3 : 2.6) : 1
  const strength = dark ? mood.tint * (mood.nightTint ?? 1) : (mood.wash ?? mood.tint)
  const tint = (amount: number) => (depth === 'none' ? 0.004 : amount * strength * reach)
  const lift = dark ? (mood.shade ?? 0) : depth === 'none' ? 0 : (mood.lift ?? 0)

  const surface = (name: keyof typeof NIGHT) => {
    const [l, c] = levels[name]
    const raised = name === 'card' || name === 'popover'
    const deeper = !dark && depth === 'deep' ? (raised ? -0.006 : -0.016) : 0
    return swatch(l + lift + deeper, tint(c), hue)
  }
  const background = surface('background')
  const card = surface('card')
  const popover = surface('popover')
  const muted = surface('muted')
  const secondary = surface('secondary')
  const accent = surface('accent')
  const surfaces = [background, card, popover, muted, secondary, accent].map((s) => s.luminance)

  const away = dark ? 1 : -1
  const inkHue = (dark ? undefined : mood.day) ?? mood.hue
  const inked = (target: number) => readable(dark ? mood.dark : mood.light, mood.chroma * (dark ? 0.9 : 1), inkHue, surfaces, target, away)
  const plain = inked(highContrast ? 7.2 : 4.7)
  // Words over a background scene keep their margin, so they are inked a step stronger. Fills and buttons stay put.
  const words = behind ? inked(7.2) : plain
  // A fill stays its true colour unless it would vanish into the page. High contrast uses the strong one throughout.
  const [fillL, fillC, fillH] = mood.fill ?? []
  const fill = highContrast || fillL === undefined || fillC === undefined || fillH === undefined
    ? plain
    : readable(dark ? Math.max(fillL, levels.accent[0]) : Math.min(fillL, levels.border[0]), fillC, fillH, surfaces, 1.2, away)
  const onFill = inkOn(fill, mood.chroma, fill === plain ? inkHue : (fillH ?? inkHue))
  const quiet = readable(
    highContrast ? (dark ? 0.86 : 0.34) : dark ? 0.77 : 0.48,
    depth === 'none' ? 0.008 : 0.004 + 0.012 * Math.min(1, mood.tint),
    hue,
    surfaces,
    highContrast || behind ? 7.2 : 5,
    away,
  )
  const edge = readable(dark ? 0.5 : 0.66, tint(0.022), hue, surfaces, highContrast ? 4.5 : 3.15, away)
  const hairline = highContrast ? swatch(dark ? 0.52 : 0.64, tint(0.024), hue) : surface('border')
  const [borderLightness] = levels.border
  const popoverEdge = highContrast ? hairline : swatch(borderLightness + away * 0.035, tint(0.024), hue)

  const scene = behind ? { '--scene-reach': `${sceneReach(fill.triple, background.triple, [words.luminance, quiet.luminance])}%` } : undefined
  return {
    background: background.hex,
    vars: {
      '--background': background.triple,
      '--card': card.triple,
      '--popover': popover.triple,
      '--muted': muted.triple,
      '--secondary': secondary.triple,
      '--accent': accent.triple,
      '--primary': fill.triple,
      '--primary-text': words.triple,
      '--primary-foreground': onFill.triple,
      '--muted-foreground': quiet.triple,
      '--ring': words.triple,
      '--input': edge.triple,
      '--border': hairline.triple,
      '--card-border': hairline.triple,
      '--popover-border': popoverEdge.triple,
      ...scene,
    },
  }
}
