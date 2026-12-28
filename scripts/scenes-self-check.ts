// The unlock rules, and the promise the backgrounds make: the strongest tone of any scene, under any colour, theme and
// contrast, leaves every ink at 4.5:1. The arithmetic is its own, as in palette-self-check.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { palette, type Depth, type Scheme } from '../src/lib/palette.ts'
import { SCENES, sceneKeysReached, sceneToShow, yearsAdded } from '../src/lib/scenes.ts'
import { BASELINE, baselined, freshItems, reachedItems, seenKey } from '../src/lib/unlocks.ts'

assert.deepEqual(sceneKeysReached(0), [])
assert.deepEqual(sceneKeysReached(29), ['scene-first-light', 'scene-still-water'])
assert.equal(sceneKeysReached(1095).length, SCENES.length)
assert.deepEqual(sceneKeysReached(1826).slice(SCENES.length), ['scene-year-4', 'scene-year-5'])

const records = Object.fromEntries(sceneKeysReached(1500).map((key) => [key, {}]))
assert.equal(yearsAdded(records), 1)
assert.equal(sceneToShow(undefined, records), 'river-of-stars', 'follows the newest')
assert.equal(sceneToShow('headland', records), 'headland', 'keeps the one chosen')
assert.equal(sceneToShow('none', records), null)
assert.equal(sceneToShow('river-of-stars', { 'scene-first-light': {} }), 'first-light', 'a locked choice follows instead')

const reached = { keytag: '90d', records: { 'scene-first-light': {}, 'scene-still-water': {} } as Record<string, unknown>, achievements: { one: {} } }
assert.deepEqual(freshItems(reached).map(seenKey), ['seen-keytag-90d', 'seen-scene-still-water', 'seen-scene-first-light', 'seen-achievement-one'])
for (const item of reachedItems(reached)) reached.records[seenKey(item)] = {}
reached.records[BASELINE] = {}
assert.deepEqual(freshItems(reached), [], 'seen once, never again')
assert.deepEqual(freshItems({ ...reached, keytag: '6m', records: { ...reached.records, 'keytag-6m': {} } }), [], 'already picked up off the ring')
assert.equal(baselined({}, undefined), false, 'no baseline yet')
assert.equal(baselined({ [BASELINE]: { cleanDate: 'a' } }, 'a'), true)
assert.equal(baselined({ [BASELINE]: { cleanDate: 'a' } }, 'b'), false, 'an edited date counts afresh')
reached.records['scene-year-4'] = {}
assert.deepEqual(freshItems(reached), [{ kind: 'year', id: '4' }])

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
/** What index.css uses before the app has painted a colour. */
const fallback = (selector: RegExp) => {
  const found = css.match(selector)?.[1]
  assert.ok(found, `no ${selector} in index.css`)
  return Number(found) / 100
}
const FALLBACK = { dark: fallback(/\n\.scene \{ --reach: var\(--scene-reach, (\d+)%/), light: fallback(/html\.light \.scene \{ --reach: var\(--scene-reach, (\d+)%/) }
const least = { dark: 100, light: 100 }
/** The solid fill of a chip or a field over a scene, with quiet words on it. */
const FILL = fallback(/\.over-scene \[class\*=' bg-foreground\/\[0\.0'\] \{ background-color: color-mix\(in srgb, hsl\(var\(--foreground\)\) (\d+)%/)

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
const luminance = (triple: string) => luminanceOf(channels(triple))
function luminanceOf(rgb: number[]) {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high! + 0.05) / (low! + 0.05)
}
const TAGS = ['welcome', '30d', '60d', '90d', '6m', '9m', '1y', '18m', '2y', '17y']
const LOOKS = ['graphite', 'jade', 'berry', 'ocean']
const LEVELS = [0, 36, 73, 109, 146, 182, 219, 255]
const byte = (v: number) => v.toString(16).padStart(2, '0')
const SWEEP = LEVELS.flatMap((r) => LEVELS.flatMap((g) => LEVELS.map((b) => `#${byte(r)}${byte(g)}${byte(b)}`)))
const AWKWARD = ['#ffffff', '#000000', '#808080', '#fefdf8', '#010203', '#ffff00', '#00ffff', '#0000ff', '#ff0000', '#00ff00', '#F26B21']
const COLOURS = [...TAGS, ...LOOKS, ...SWEEP, ...AWKWARD]
assert.ok(SWEEP.length >= 500)

const inkIn = (selector: RegExp, ink: string) => {
  const found = css.match(selector)?.[1]?.match(new RegExp(`[{;]?${ink}:\\s*([\\d.]+ [\\d.]+% [\\d.]+%)`))?.[1]
  assert.ok(found, `no ${ink} in ${selector}`)
  return found
}
const sheet = { dark: inkIn(/:root\{([^}]*)\}/, '--foreground'), light: inkIn(/\.light\{([^}]*)\}/, '--foreground') }
const muted = { dark: inkIn(/:root\{([^}]*)\}/, '--muted-foreground'), light: inkIn(/\.light\{([^}]*)\}/, '--muted-foreground') }
const failures: string[] = []
const worst: Record<string, number> = {}
let checked = 0
for (const colour of COLOURS) {
  for (const depth of ['none', 'soft', 'deep'] satisfies Depth[]) {
    for (const scheme of ['light', 'dark'] satisfies Scheme[]) {
      for (const high of [false, true]) {
        const { vars } = palette(colour, depth, scheme, high, true)
        const primary = channels(vars['--primary']!)
        const page = channels(vars['--background']!)
        // color-mix in srgb, as index.css writes it: the strongest tone any scene paints.
        const reach = Number.parseFloat(vars['--scene-reach'] ?? '') / 100
        assert.ok(reach > 0, `${colour} ${depth} ${scheme}: no room for a scene at all`)
        least[scheme] = Math.min(least[scheme], reach * 100)
        const tone = primary.map((v, i) => v * reach + page[i]! * (1 - reach))
        const fill = channels(sheet[scheme]).map((v, i) => v * FILL + page[i]! * (1 - FILL))
        const inks = { '--foreground': sheet[scheme], '--muted-foreground': vars['--muted-foreground']!, '--primary-text': vars['--primary-text']! }
        // The same fill with no scene chosen, where the quiet words are not darkened for one.
        const plain = palette(colour, depth, scheme, high, false).vars
        const bare = channels(plain['--background']!)
        const quiet = luminance(plain['--muted-foreground'] ?? muted[scheme])
        const under = luminanceOf(channels(sheet[scheme]).map((v, i) => v * FILL + bare[i]! * (1 - FILL)))
        const calm = (Math.max(quiet, under) + 0.05) / (Math.min(quiet, under) + 0.05)
        checked++
        worst['--muted-foreground on fill, no scene'] = Math.min(worst['--muted-foreground on fill, no scene'] ?? 99, calm)
        if (calm < 4.5) failures.push(`${colour} ${depth} ${scheme}${high ? ' high contrast' : ''}: --muted-foreground on fill, no scene ${calm.toFixed(2)}`)
        for (const [on, paint] of Object.entries({ scene: tone, fill })) {
          const behind = luminanceOf(paint)
          for (const [ink, triple] of Object.entries(inks)) {
            if (on === 'fill' && ink === '--primary-text') continue
            const words = luminance(triple)
            const ratio = (Math.max(words, behind) + 0.05) / (Math.min(words, behind) + 0.05)
            checked++
            worst[`${ink} on ${on}`] = Math.min(worst[`${ink} on ${on}`] ?? 99, ratio)
            if (ratio < 4.5) failures.push(`${colour} ${depth} ${scheme}${high ? ' high contrast' : ''}: ${ink} on ${on} ${ratio.toFixed(2)}`)
          }
        }
      }
    }
  }
}
assert.ok(FALLBACK.dark * 100 <= least.dark && FALLBACK.light * 100 <= least.light, `fallbacks are stronger than some colour allows: ${JSON.stringify(least)}`)
console.log('least reach', JSON.stringify(least))
console.log('worst', Object.entries(worst).map(([ink, ratio]) => `${ink} ${ratio.toFixed(2)}`).join(', '))
assert.deepEqual(failures.slice(0, 12), [], `${failures.length} of ${checked} under 4.5:1 on a scene or a fill over it`)
console.log(`PASS unlock rules, and ${checked} inks on the strongest scene tone and the solid fill`)
