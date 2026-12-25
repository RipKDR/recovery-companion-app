// Every keytag, look and a sweep of member colours, at every reach, theme and contrast, measured against the promise:
// 4.5:1 for text on every surface and on a primary fill, 3:1 for ring and field edges. The arithmetic here is its
// own, so a slip in src/lib/palette.ts can't mark its own work. The fixed colours are read from src/index.css.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { nudged, oklchOf, palette, type Depth, type Scheme } from '../src/lib/palette.ts'

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
function tokens(selector: RegExp) {
  const body = css.match(selector)?.[1]
  assert.ok(body, `no ${selector} block in index.css`)
  return new Map([...body.matchAll(/(--[\w-]+):\s*([\d.]+ [\d.]+% [\d.]+%)/g)].map((found) => [found[1]!, found[2]!]))
}
const SHEET = { dark: tokens(/:root\{([^}]*)\}/), light: tokens(/\.light\{([^}]*)\}/) }
function fixed(scheme: Scheme, name: string) {
  const value = SHEET[scheme].get(name)
  assert.ok(value, `${name} is missing from index.css`)
  return value
}

function channels(triple: string) {
  const [h, s, l] = triple.split(' ').map((part) => Number.parseFloat(part))
  assert.ok([h, s, l].every((part) => Number.isFinite(part)), `not an H S% L% triple: ${triple}`)
  const sat = s! / 100
  const light = l! / 100
  const chroma = (1 - Math.abs(2 * light - 1)) * sat
  const x = chroma * (1 - Math.abs(((h! / 60) % 2) - 1))
  const [r, g, b] = [[chroma, x, 0], [x, chroma, 0], [0, chroma, x], [0, x, chroma], [x, 0, chroma], [chroma, 0, x]][Math.floor(h! / 60) % 6]!
  return [r!, g!, b!].map((part) => Math.round((part + light - chroma / 2) * 255))
}
function luminance(triple: string) {
  const [r, g, b] = channels(triple).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high! + 0.05) / (low! + 0.05)
}
const hex = (triple: string) => `#${channels(triple).map((v) => v.toString(16).padStart(2, '0')).join('')}`
const inOklch = (triple: string) => oklchOf(hex(triple))

const TAGS = ['welcome', '30d', '60d', '90d', '6m', '9m', '1y', '18m', '2y', '17y']
const LOOKS = ['graphite', 'jade', 'berry', 'ocean']
const LEVELS = [0, 36, 73, 109, 146, 182, 219, 255]
const byte = (v: number) => v.toString(16).padStart(2, '0')
const SWEEP = LEVELS.flatMap((r) => LEVELS.flatMap((g) => LEVELS.map((b) => `#${byte(r)}${byte(g)}${byte(b)}`)))
const AWKWARD = ['#ffffff', '#000000', '#808080', '#fefdf8', '#010203', '#ffff00', '#00ffff', '#0000ff', '#ff0000', '#00ff00', '#F26B21']
const COLOURS = [...TAGS, ...LOOKS, ...SWEEP, ...AWKWARD]
assert.ok(SWEEP.length >= 500)

const SURFACES = ['--background', '--card', '--popover', '--muted', '--secondary', '--accent']
const failures: string[] = []
let checked = 0

for (const colour of COLOURS) {
  for (const depth of ['none', 'soft', 'deep'] satisfies Depth[]) {
    for (const scheme of ['light', 'dark'] satisfies Scheme[]) {
      for (const high of [false, true]) {
        const { vars, background } = palette(colour, depth, scheme, high)
        const at = `${colour} ${depth} ${scheme}${high ? ' high contrast' : ''}`
        const v = (name: string) => {
          const value = vars[name]
          assert.ok(value, `${at}: no ${name}`)
          return value
        }
        const need = (what: string, a: string, b: string, least: number) => {
          checked++
          const got = contrast(a, b)
          if (got < least) failures.push(`${at}: ${what} ${got.toFixed(2)} < ${least}`)
        }
        // Within one step of 8 bits: two correct roundings may differ on a tie.
        const painted = channels(v('--background'))
        assert.ok([1, 3, 5].every((from, i) => Math.abs(Number.parseInt(background.slice(from, from + 2), 16) - painted[i]!) <= 1), `${at}: theme colour ${background}`)
        assert.ok(!Object.keys(vars).some((name) => /destructive|status|chart/.test(name)), `${at}: a fixed colour was changed`)

        for (const surface of SURFACES) {
          need(`foreground on ${surface}`, fixed(scheme, '--foreground'), v(surface), 4.5)
          need(`muted-foreground on ${surface}`, v('--muted-foreground'), v(surface), high ? 7 : 4.5)
          need(`primary text on ${surface}`, v('--primary-text'), v(surface), high ? 7 : 4.5)
          need(`primary fill against ${surface}`, v('--primary'), v(surface), 1.19)
          need(`ring on ${surface}`, v('--ring'), v(surface), 3)
          need(`input on ${surface}`, v('--input'), v(surface), 3)
        }
        need('secondary-foreground', fixed(scheme, '--secondary-foreground'), v('--secondary'), 4.5)
        need('accent-foreground', fixed(scheme, '--accent-foreground'), v('--accent'), 4.5)
        need('primary-foreground on primary', v('--primary-foreground'), v('--primary'), 4.5)

        // Danger words must read on a tinted surface about as well as they did on the plain one.
        for (const surface of ['--background', '--card']) {
          const before = contrast(fixed(scheme, '--destructive'), fixed(scheme, surface))
          need(`destructive on ${surface}`, fixed(scheme, '--destructive'), v(surface), Math.min(4.5, before * 0.85))
        }
      }
    }
  }
}

// Moods. Red is warm brick: well round from the danger hue and quieter than it, never an alarm.
for (const scheme of ['light', 'dark'] satisfies Scheme[]) {
  const danger = inOklch(fixed(scheme, '--destructive'))
  for (const name of ['--primary', '--primary-text']) {
    const brick = inOklch(palette('90d', 'soft', scheme, false).vars[name]!)
    assert.ok(brick.h - danger.h >= 7.5, `${scheme}: red keytag ${name} hue ${brick.h.toFixed(1)} is too close to danger ${danger.h.toFixed(1)}`)
    assert.ok(brick.c < danger.c * 0.75, `${scheme}: red keytag ${name} is as loud as danger`)
  }
  // Yellow is yellow, and a bright pick of the member's own is the very colour they chose.
  const yellow = inOklch(palette('9m', 'soft', scheme, false).vars['--primary']!)
  assert.ok(yellow.l > 0.82 && yellow.c > 0.13, `${scheme}: the yellow fill turned to ochre`)
  const chosen = channels(palette('#ffcc00', 'soft', scheme, false).vars['--primary']!)
  assert.ok(chosen.every((v, i) => Math.abs(v - [255, 204, 0][i]!) <= 1), `${scheme}: a bright pick was changed to ${chosen}`)

  for (const depth of ['none', 'soft', 'deep'] satisfies Depth[]) {
    for (const neutral of ['#ffffff', '#808080', '#000000']) {
      const { vars } = palette(neutral, depth, scheme, false)
      for (const name of ['--background', '--card', '--primary', '--primary-text']) {
        assert.ok(inOklch(vars[name]!).c < 0.01, `${neutral} ${depth} ${scheme}: ${name} picked up a hue`)
      }
    }
  }
}
const paper = inOklch(palette('welcome', 'soft', 'light', false).vars['--background']!)
assert.ok(paper.h > 60 && paper.h < 110 && paper.c > 0.006, `white keytag is warm paper, got h ${paper.h.toFixed(0)} c ${paper.c.toFixed(3)}`)
const phosphor = inOklch(palette('1y', 'soft', 'dark', false).vars['--background']!)
assert.ok(phosphor.h > 105 && phosphor.h < 165 && phosphor.c > 0.015, `glow keytag casts phosphor, got h ${phosphor.h.toFixed(0)} c ${phosphor.c.toFixed(3)}`)

// Every keytag has its own mood.
for (const scheme of ['light', 'dark'] satisfies Scheme[]) {
  const seen = new Set(TAGS.slice(0, 9).map((tag) => JSON.stringify(palette(tag, 'soft', scheme, false).vars)))
  assert.equal(seen.size, 9, `${scheme}: two keytags look the same`)
}

// Unknown or hostile ids fall back to the white keytag; more years are black.
for (const id of ['', 'constructor', '__proto__', '#12', 'nope']) assert.deepEqual(palette(id, 'soft', 'dark', false), palette('welcome', 'soft', 'dark', false), id)
assert.deepEqual(palette('17y', 'soft', 'light', false), palette('black', 'soft', 'light', false))

assert.equal(nudged('#fdfdf0'), 'pale')
assert.equal(nudged('#101020'), 'dark')
assert.equal(nudged('#5b8fd0'), null)

assert.deepEqual(failures.slice(0, 20), [], `${failures.length} of ${checked} ratios fall short`)
console.log(`PASS palette: ${COLOURS.length} colours, ${checked} ratios`)
