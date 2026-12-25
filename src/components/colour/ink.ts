import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import { isHex, palette, type Depth, type Palette, type Scheme } from '@/lib/palette'
import type { Settings } from '@/store/types'

export interface Ink {
  /** Where the colour comes from, as data-ink says it on <html>. */
  source: NonNullable<Settings['ink']>
  /** A keytag id, one of the four looks, or #rrggbb. */
  colour: string
  depth: Depth
}

export const LOOKS = ['graphite', 'jade', 'berry', 'ocean'] as const

/** Pages a visitor opens from a link. The member's colour is not theirs to see. */
export const OFF_LIMITS = /^\/(sponsor|leave)(\/|$)/i

// Colours only, under a name that says nothing, so the next opening starts in them.
const CACHE = 'paint'

/** What the settings ask for. `tag` is the keytag being followed. */
export function chooseInk(settings: Settings, tag: string): Ink {
  if (settings.discreetMode) return { source: 'graphite', colour: 'graphite', depth: 'soft' }
  const depth = settings.inkDepth === 'none' || settings.inkDepth === 'deep' ? settings.inkDepth : 'soft'
  const { ink } = settings
  if (ink === 'tag' && typeof settings.inkTag === 'string') return { source: ink, colour: settings.inkTag, depth }
  if (ink === 'custom' && isHex(settings.inkColour)) return { source: ink, colour: settings.inkColour, depth }
  const look = LOOKS.find((name) => name === ink)
  return look ? { source: look, colour: look, depth } : { source: 'keytag', colour: tag, depth }
}

const scheme = (): Scheme => (document.documentElement.classList.contains('light') ? 'light' : 'dark')

/** The installed app's status bar, which the theme-color tag doesn't reach. Matches lib/native.ts when unpainted. */
function statusBar(color: string, light: boolean) {
  if (!Capacitor.isNativePlatform()) return
  // Style.Light means dark text, for a light bar.
  void StatusBar.setStyle({ style: light ? Style.Light : Style.Dark }).catch(() => {})
  if (Capacitor.getPlatform() === 'android') void StatusBar.setBackgroundColor({ color }).catch(() => {})
}

let plainThemeColour: string | null = null
let set: string[] = []

function show({ vars, background }: Palette) {
  const root = document.documentElement
  set = Object.keys(vars)
  for (const [name, value] of Object.entries(vars)) {
    if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value)
  }
  const meta = document.querySelector('meta[name="theme-color"]')
  plainThemeColour ??= meta?.getAttribute('content') ?? null
  meta?.setAttribute('content', background)
  statusBar(background, scheme() === 'light')
}

function store(value: string | null) {
  try {
    if (value === null) localStorage.removeItem(CACHE)
    else if (localStorage.getItem(CACHE) !== value) localStorage.setItem(CACHE, value)
  } catch {
    // Without storage the next opening starts in graphite and takes its colour a moment later.
  }
}

export function paint(ink: Ink, highContrast: boolean, remember: boolean) {
  const current = scheme()
  const now = palette(ink.colour, ink.depth, current, highContrast)
  show(now)
  document.documentElement.dataset.ink = ink.source
  if (!remember) return store(null)
  const other = palette(ink.colour, ink.depth, current === 'dark' ? 'light' : 'dark', highContrast)
  store(JSON.stringify(current === 'dark' ? { dark: now, light: other } : { dark: other, light: now }))
}

/** Back to the plain stylesheet. */
export function unpaint() {
  const root = document.documentElement
  for (const name of set) root.style.removeProperty(name)
  set = []
  delete root.dataset.ink
  if (!plainThemeColour) return
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', plainThemeColour)
  statusBar(plainThemeColour, false)
}

export function forget() {
  store(null)
}

const isCache = (value: unknown): value is Partial<Record<Scheme, Palette>> => typeof value === 'object' && value !== null

/** Before React, beside the theme: the colours of last time, so the app never opens in the wrong one. */
export function restorePaint() {
  if (OFF_LIMITS.test(window.location.pathname)) return
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(CACHE) ?? 'null')
    const half = isCache(saved) ? saved[scheme()] : undefined
    if (half?.vars && typeof half.background === 'string') show(half)
  } catch {
    // An unreadable cache only means one plain opening.
  }
}
