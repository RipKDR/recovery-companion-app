// Draws a person as SVG text. Every value put into the text comes from the catalogue by a known id, never from what
// someone sent, so nothing here can carry markup. Drawn on one grid: the head turns about 215,270 and the body hangs from
// x = 218.
import type { Look } from '@/store/types'
import { CLOTHES_COLOURS, FRAMES, HAIR_COLOURS, IRISES, SKINS, chosen, isWrapped, resolve } from './catalogue'

type Parts = Required<Look>
type Extra = Record<string, string | number>
type Limb = readonly [path: string, width: number]
type Fold = readonly [number, number, number, number, number, number, number]
type Blob = readonly [number, number, number]
type Fold4 = readonly [number, number, number, number]

const INK = '#1b1512'
const CX = 218

// ---- drawing with text

let scope = ''
let count = 0
const nextId = () => `${scope}-${count++}`

const range = (from: number, to: number, step = 1) => Array.from({ length: Math.max(0, Math.ceil((to - from) / step)) }, (_, i) => from + i * step)
const all = <T>(items: readonly T[], draw: (item: T, index: number) => string) => items.map(draw).join('')
const r1 = (value: number) => Math.round(value * 10) / 10

function p(d: string, cls = '', extra: Extra = {}) {
  return `<path${cls && ` class="${cls}"`}${all(Object.entries(extra), ([name, value]) => ` ${name}="${value}"`)} d="${d}"/>`
}
/** Light from the top left. The shade starts on a fairly firm edge, so a flat shape reads as round without looking waxed. */
const volume = () =>
  `<defs><linearGradient id="${scope}-v" x1=".08" y1=".1" x2=".92" y2=".78"><stop offset="0" stop-color="#ffe9c9" stop-opacity=".2"/><stop offset=".3" stop-color="#ffe9c9" stop-opacity="0"/><stop offset=".56" stop-color="#1c0c1c" stop-opacity="0"/><stop offset=".66" stop-color="#1c0c1c" stop-opacity=".3"/><stop offset="1" stop-color="#1c0c1c" stop-opacity=".52"/></linearGradient>` +
  `<radialGradient id="${scope}-d"><stop offset="0" stop-color="#3a1018" stop-opacity=".46"/><stop offset=".6" stop-color="#3a1018" stop-opacity=".22"/><stop offset="1" stop-color="#3a1018" stop-opacity="0"/></radialGradient>` +
  `<radialGradient id="${scope}-k"><stop offset="0" stop-color="#ffb98a" stop-opacity=".26"/><stop offset="1" stop-color="#ffe9cc" stop-opacity="0"/></radialGradient></defs>`
const lit = () => `url(#${scope}-v)`
/** A shaded shape with no line round it, for beards, which have their own edge. */
const solid = (d: string, colour: string) => `<path fill="${colour}" d="${d}"/><path fill="${lit()}" d="${d}"/>`
const fill = (d: string, colour: string, opacity = 1) => p(d, '', opacity < 1 ? { fill: colour, opacity } : { fill: colour })
/** Outlined. */
// The shading goes under the line, not over it, or it washes the line out.
const ol = (d: string, colour: string, width?: number) => p(d, '', { fill: colour }) + p(d, 'ol', width ? { fill: lit(), style: `stroke-width:${width}` } : { fill: lit() })
const ln = (d: string, width = 3, opacity = 1) => p(d, 'ln', opacity < 1 ? { 'stroke-width': width, opacity } : { 'stroke-width': width })
/** A crease: a line that swells in the middle. */
function crease([x0, y0, cx, cy, x1, y1, w]: Fold) {
  const n = Math.hypot(x1 - x0, y1 - y0) || 1
  const nx = (-(y1 - y0) / n) * w
  const ny = ((x1 - x0) / n) * w
  return `M${x0} ${y0}Q${r1(cx + nx)} ${r1(cy + ny)} ${x1} ${y1}Q${r1(cx - nx)} ${r1(cy - ny)} ${x0} ${y0}Z`
}
const folds = (...items: Fold[]) => p(all(items, crease), 'fd')
function clip(d: string, body: string, rule = '') {
  const id = nextId()
  return `<clipPath id="${id}"><path${rule && ` clip-rule="${rule}"`} d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`
}
/** Several limbs joined into one outlined shape. */
const tubes = (limbs: readonly Limb[], colour: string) =>
  all(limbs, ([d, w]) => ln(d, w + 6)) + all(limbs, ([d, w]) => p(d, 'limb', { stroke: colour, 'stroke-width': w })) +
  // A stroke has no area to shade, so a limb gets a dark side and a lit side instead.
  all(limbs, ([d, w]) => p(d, 'limb', { stroke: '#160a18', 'stroke-width': r1(w * 0.3), opacity: 0.2, transform: `translate(${r1(w * 0.24)} ${r1(w * 0.06)})` }) + p(d, 'limb', { stroke: '#fff3dc', 'stroke-width': r1(w * 0.24), opacity: 0.18, transform: `translate(${r1(-w * 0.2)} ${r1(-w * 0.08)})` }))
const blobs = (points: readonly Blob[], colour: string) =>
  all(points, ([x, y, r]) => `<circle class="ol" cx="${x}" cy="${y}" r="${r}" fill="${colour}"/>`) +
  all(points, ([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - 1}" fill="${colour}"/><circle cx="${x}" cy="${y}" r="${r - 1}" fill="${lit()}"/>`)

// ---- colour

const rgb = (hex: string) => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16))
const sum = (hex: string) => rgb(hex).reduce((total, value) => total + value, 0)
function mix(a: string, b: string, t: number) {
  const to = rgb(b)
  return `#${all(rgb(a), (value, i) => Math.round(value + ((to[i] ?? 0) - value) * t).toString(16).padStart(2, '0'))}`
}
const DARK = '#12101f'
const LIGHT = '#fff3dc'
const LIPSTICK: Record<string, string> = { red: '#b0283a', berry: '#8f2f45' }
/** The work jacket is always the same jacket. */
const JACKET = '#3a5690'

function colours(L: Parts) {
  const s = chosen(SKINS, L, 'skin').colour
  const h = chosen(HAIR_COLOURS, L, 'hairColour').colour
  const c = chosen(CLOTHES_COLOURS, L, 'clothingColour').colour
  const w = CLOTHES_COLOURS.find(({ id }) => id === L.wrap)?.colour ?? h
  const pale = sum(s) > 330
  const vars = {
    s,
    sd: mix(s, pale ? '#5e1d12' : '#1f0a08', 0.42),
    sl: mix(s, '#ffe0b8', pale ? 0.34 : 0.28),
    lip: LIPSTICK[L.lipstick] ? mix(s, LIPSTICK[L.lipstick] ?? s, 0.62) : mix(s, '#9c3f42', 0.4),
    h,
    hl: mix(h, '#ffe2bd', 0.3),
    hd: mix(h, '#120c10', 0.45),
    cm: sum(h) > 380 ? mix(h, '#6b5a55', 0.5) : mix(h, '#ffe2bd', 0.3),
    c, cd: mix(c, DARK, 0.34), cl: mix(c, LIGHT, 0.3),
    o: JACKET, od: mix(JACKET, DARK, 0.34), ol: mix(JACKET, LIGHT, 0.26),
    w, wd: mix(w, DARK, 0.36), wl: mix(w, LIGHT, 0.28),
    iris: chosen(IRISES, L, 'iris').colour,
    tat: mix(s, '#16323c', 0.78),
  }
  return all(Object.entries(vars), ([name, value]) => `--${name}:${value};`)
}

// ---- head

const SKULL = 'M146 128C138 76 170 40 218 38C264 38 295 72 288 114'
const JAW: Record<string, string> = {
  square: 'C291 130 291 140 286 152C283 162 283 168 287 176C289 187 286 198 282 211C277 232 263 252 242 258C222 264 196 258 178 244C158 228 148 206 146 182C142 160 142 146 146 128Z',
  soft: 'C290 128 289 138 285 150C283 158 282 164 285 172C287 180 285 188 281 200C276 218 262 240 244 252C234 260 220 260 208 254C184 242 160 214 153 186C147 164 145 146 146 128Z',
  round: 'C291 130 291 138 286 150C283 160 283 166 287 175C290 187 288 202 281 217C268 246 238 261 208 257C176 250 152 224 146 192C142 166 142 148 146 128Z',
  long: 'C290 128 289 138 285 150C282 158 282 164 285 172C287 180 286 190 283 202C277 226 264 252 247 266C237 274 223 274 211 268C186 254 160 220 153 188C147 166 145 146 146 128Z',
  heavy: 'C292 130 292 140 288 151C285 161 285 168 289 177C292 190 291 206 285 221C274 250 242 268 208 264C170 258 143 232 139 198C137 170 141 148 146 128Z',
}
const skull = (L: Parts) => SKULL + (JAW[L.shape] ?? '')

/** Where a face turns away from the light or towards it: [x, y, half width, half height]. Sockets, nose, lip, jaw. */
const HOLLOWS: readonly Fold4[] = [[205, 156, 32, 17], [269, 154, 23, 16], [247, 184, 11, 27], [238, 250, 18, 7], [288, 212, 30, 66]]
const RAISED: readonly Fold4[] = [[196, 96, 42, 26], [188, 187, 30, 14], [262, 180, 13, 9], [236, 256, 17, 9]]
const pools = (spots: readonly Fold4[], id: string) => all(spots, ([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${scope}-${id})"/>`)

function headSkin(L: Parts, over: string) {
  let inner = p('M300 60L300 290H226C262 256 276 212 270 176C276 166 279 156 279 142C280 110 270 80 250 40Z', 'ssh') + pools(HOLLOWS, 'd') + pools(RAISED, 'k')
  if (over) inner += `<g transform="translate(3 10)" style="filter:brightness(0);opacity:.2">${over}</g>`
  else if (L.hair === 'none') inner += fill('M164 84C172 62 190 50 210 48C196 58 184 70 178 88C172 100 164 98 164 84Z', 'var(--sl)', 0.75)
  inner += fill('M166 180C176 187 198 190 214 185C212 195 200 200 188 199C176 198 168 191 166 180Z', 'var(--sl)', 0.55)
  inner += fill('M237 152C241 164 247 176 250 185C252 190 247 192 244 187C240 178 236 166 237 152Z', 'var(--sl)', 0.75)
  let ear = ''
  if (L.hair !== 'headscarf') {
    ear = ol('M150 152C136 142 122 151 123 170C124 189 134 202 151 199Z', 'var(--s)') + ln('M145 162C135 158 131 166 134 174C140 176 140 184 137 190', 2.8, 0.65)
    if (L.earring === 'hoop') ear += '<circle cx="136" cy="212" r="12" fill="none" stroke="#1b1512" stroke-width="8"/><circle cx="136" cy="212" r="12" fill="none" stroke="#e3bd66" stroke-width="4.500"/>'
    if (L.earring === 'stud') ear += '<circle cx="134" cy="199" r="5" fill="#dfe3e8" stroke="#1b1512" stroke-width="2"/>'
  }
  return ear + ol(skull(L), 'var(--s)') + clip(skull(L), inner)
}

const NOSE: Record<string, string> = {
  straight: 'M253 172C257 179 263 183 263 191C263 199 254 203 244 201C240 199 238 199 235 201C228 201 227 191 232 187',
  broad: 'M255 176C260 183 268 186 268 194C268 203 257 206 247 203C242 201 240 201 236 204C226 206 220 197 226 188',
  small: 'M255 181C259 185 261 188 260 193C258 199 250 201 243 199C239 198 237 199 234 200C229 199 229 193 232 190',
  strong: 'M250 158C257 163 264 178 268 190C269 199 257 204 246 202C241 200 239 200 236 202C228 202 227 192 232 186',
}
const nose = (L: Parts) =>
  p('M250 160C253 172 264 182 264 191C263 200 255 203 246 202C252 196 254 186 250 160Z', 'ssh') +
  ln(NOSE[L.nose] ?? '', 3.3) +
  (L.nosering === 'ring' ? '<circle cx="230" cy="199" r="4" fill="none" stroke="#e8ecef" stroke-width="2.600"/>' : '')

const EYE: Record<string, readonly [string, string]> = {
  open: ['M186 166C193 153 213 152 223 164C214 173 196 174 186 166Z', 'M252 164C256 154 271 153 279 161C274 171 259 172 252 164Z'],
  narrow: ['M186 166C194 157 212 155 224 161C216 171 198 172 186 166Z', 'M252 163C257 156 271 155 280 161C274 169 260 170 252 163Z'],
  round: ['M187 166C192 149 214 148 222 164C214 176 196 177 187 166Z', 'M252 164C256 150 272 149 278 161C274 174 259 175 252 164Z'],
}
const eyeShape = (L: Parts) => EYE[L.eyes] ?? ['M186 166C193 153 213 152 223 164C214 173 196 174 186 166Z', 'M252 164C256 154 271 153 279 161C274 171 259 172 252 164Z'] as const
const SHUT = 'M185 164C194 173 212 173 223 164M251 164C257 172 271 171 279 163'

function eyes(L: Parts) {
  if (L.face === 'resting') return ln(SHUT, 4.2)
  const dx = L.face === 'aside' ? 6 : 0
  const k = L.eyes
  const [near, far] = eyeShape(L)
  const ball = (d: string, x: number, y: number, r: number) =>
    fill(d, '#e9e1d5') + clip(d, `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--iris)"/><circle cx="${x}" cy="${y}" r="${r1(r * 0.54)}" fill="#120e0c"/><ellipse cx="${x}" cy="${r1(y - r * 1.2)}" rx="${r1(r * 2.4)}" ry="${r}" fill="#2a1a20" opacity=".3"/>`) + `<circle cx="${x - 3}" cy="${y - 3}" r="2.300" fill="#fff"/>`
  const r = k === 'round' ? 8.6 : 7.8
  let out = ball(near, 206 + dx, 163, r) + ball(far, 266 + dx * 0.8, 162, r - 0.8)
  if (k === 'narrow') out += fill('M183 168C192 154 213 151 227 161C214 158 197 159 188 167ZM250 164C256 153 272 151 283 161C272 158 260 159 253 164Z', INK)
  else if (k === 'round') out += fill('M184 167C189 147 215 145 225 165C213 153 196 154 188 166ZM250 165C254 148 273 146 281 162C272 153 259 154 253 164Z', INK) + p('M186 156C194 145 212 144 222 154M253 155C258 146 271 145 279 153', 'wr')
  else out += fill('M185 163C192 149 214 148 224 163C214 157 196 156 185 163ZM250 162C255 150 272 149 280 160C272 156 258 156 250 162Z', 'var(--sd)') + fill('M184 167C192 154 214 152 225 165C214 158 196 158 188 166ZM250 165C255 154 272 152 282 161C272 157 258 158 252 164Z', INK)
  if (k === 'hooded') out += fill('M181 160C191 148 214 147 228 160L226 163C214 156 194 156 184 166ZM249 160C256 149 273 148 284 158L282 162C272 156 258 156 251 163Z', 'var(--s)') + p('M181 161C192 149 214 148 228 161M249 161C256 150 273 149 284 159', 'wr')
  if (L.lashes === 'lashes') out += ln('M186 165L176 158M190 159L182 151M281 160L289 154', 3)
  return out + p('M192 178C201 182 212 181 220 176M257 176C262 179 270 178 276 174', 'wr', { style: 'opacity:.5' })
}

/** Closed eyes, laid over the open ones for a blink. */
function lids(L: Parts) {
  if (L.face === 'resting') return ''
  const [near, far] = eyeShape(L)
  return p(near + far, 'lid') + ln('M184 167C194 176 214 175 225 165M250 165C257 173 272 172 282 162', 3.6)
}

const BROW: Record<string, string> = {
  thin: 'M180 147C190 139 212 137 228 144L227 148C212 143 194 143 182 150ZM250 145C260 138 274 137 284 143L283 147C274 143 262 143 251 149Z',
  medium: 'M179 149C189 137 212 136 229 144L228 151C212 145 194 146 182 153ZM249 145C259 136 275 136 286 143L284 149C274 144 262 145 251 151Z',
  thick: 'M176 151C187 134 212 132 230 142L229 153C212 146 194 147 180 156ZM248 144C258 133 277 133 288 142L286 151C275 145 262 146 250 153Z',
}
function brows(L: Parts) {
  const dyed = L.hairColour === 'teal' || L.hairColour === 'plum'
  const colour = L.hair === 'headscarf' || dyed ? mix(chosen(SKINS, L, 'skin').colour, '#1b1010', 0.75) : L.hairColour === 'white' || L.hairColour === 'grey' ? 'var(--h)' : 'var(--hd)'
  return fill(BROW[L.brows] ?? '', colour) + (L.browcut === 'cut' ? p('M188 139L194 153', '', { stroke: 'var(--s)', 'stroke-width': 3.4 }) : '')
}

const MOUTH: Record<string, string> = {
  smile: 'M209 218C224 226 247 225 264 215',
  calm: 'M210 220C226 226 248 225 263 217',
  level: 'M211 222C228 223 248 222 262 220',
  aside: 'M212 221C228 226 246 225 260 216',
  resting: 'M208 218C224 227 248 226 264 215',
}
function mouth(L: Parts) {
  if (L.face === 'grin') return fill('M212 217C224 214 246 214 262 213C256 231 247 237 237 237C227 237 217 229 212 217Z', 'var(--lip)') + fill('M218 219C231 221 246 220 257 216C252 225 245 228 236 228C229 228 222 225 218 219Z', '#eee6da') + ln('M211 217C228 222 248 221 264 212', 3)
  if (L.lips === 'full') {
    const flat = L.face === 'level'
    const up = flat ? 'M212 222C222 213 231 213 237 216C245 212 254 213 262 220C250 222 230 223 212 222Z' : 'M210 218C222 211 231 211 237 214C245 210 254 210 264 215C250 225 230 226 210 218Z'
    const corners = L.face === 'smile' ? 'M204 214C201 217 200 220 201 223' : ''
    return fill(flat ? 'M212 222C232 219 250 219 262 220C256 235 246 239 237 239C227 239 217 234 212 222Z' : 'M210 218C230 226 250 225 264 215C257 233 247 239 237 239C226 239 216 232 210 218Z', 'var(--lip)') +
      fill(up, 'var(--lip)') + fill(up, '#2b0d14', 0.22) + ln(flat ? 'M211 222C230 223 250 222 263 220' : L.face === 'smile' ? 'M206 216C226 229 251 228 268 211' : 'M209 218C228 227 250 226 265 214', 3) + (corners && p(corners, 'wr'))
  }
  const hairy = L.facialHair === 'beard' || L.facialHair === 'fullbeard'
  return fill('M219 227C232 231 248 230 257 223C254 232 247 235 238 235C229 235 222 232 219 227Z', 'var(--lip)') + ln(MOUTH[L.face] ?? '', 3.6) +
    (hairy ? '' : p('M226 242C234 245 243 244 249 241', 'wr') + (L.face === 'smile' ? p('M201 212C200 216 202 220 206 222', 'wr') : ''))
}

/** An open mouth while they talk: [left, right, top, bottom of the lips]. */
const TALK = [[219, 254, 217, 231], [216, 257, 216, 238], [215, 258, 214, 245]] as const
function talking(L: Parts, size: number) {
  const [x0, x1, top, bottom] = TALK[size] ?? TALK[0]
  const lip = L.lips === 'full' ? 5.5 : L.lipstick === 'none' ? 3 : 4
  const middle = (x0 + x1) / 2 + 1
  const shape = (by: number) => {
    const [l, r, t, b] = [x0 - by, x1 + by, top - by * 0.8, bottom + by]
    return `M${l} 219C${l + 9} ${r1(t + 1)} ${middle - 9} ${r1(t - 1)} ${middle} ${r1(t + 1)}C${middle + 9} ${r1(t - 2)} ${r - 8} ${r1(t - 1)} ${r} 216C${r - 1} ${r1(b - 8)} ${middle + 14} ${r1(b)} ${middle} ${r1(b)}C${middle - 15} ${r1(b)} ${l + 3} ${r1(b - 7)} ${l} 219Z`
  }
  const inside = shape(0)
  return ol(shape(lip), 'var(--lip)', 2.4) + fill(inside, '#35110f') +
    clip(inside, (size > 0 ? `<ellipse cx="${middle}" cy="${bottom + 3}" rx="12" ry="${size * 3 + 3}" fill="#a04c50"/>` : '') + (size > 0 ? fill(`M${x0 - 2} 208H${x1 + 2}V${top + 5}C${middle + 8} ${top + 7} ${middle - 8} ${top + 7} ${x0 - 2} ${top + 6}Z`, '#e8e0d3') : ''))
}

function lines(L: Parts) {
  if (L.age === 'young') return ''
  let d = 'M181 172L173 177M180 167L171 168M222 200C214 204 207 211 204 220'
  if (L.age === 'older') d += 'M182 176L175 183M176 110C196 104 220 103 244 106M184 122C202 117 224 116 250 119M191 183C200 188 211 187 219 182M256 181C262 184 270 183 275 180M206 230C203 236 203 242 205 247M272 204C274 208 274 213 272 218M166 206C168 216 173 226 180 233'
  return p(d, 'wr')
}

/** The same scatter every time. */
const STUBBLE = (() => {
  let seed = 7
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  return all(range(0, 150), () => `M${Math.round(146 + next() * 140)} ${Math.round(190 + next() * 74)}l1.500 2`)
})()

function beard(L: Parts) {
  if (L.facialHair === 'stubble') {
    const jaw = 'M130 146L160 148C160 172 166 188 178 197C190 203 203 203 214 201C224 194 236 198 243 203C250 198 262 200 270 204C280 202 286 194 296 180V290H120Z'
    return clip(skull(L), fill(jaw, 'var(--h)', 0.24) + clip(jaw, p(STUBBLE, 'hk', { style: 'stroke-width:1.8;opacity:.4' })))
  }
  if (L.facialHair === 'moustache') return ol('M243 205C234 197 220 199 208 209C202 215 198 222 200 228C212 226 222 218 240 217C254 217 262 221 272 222C274 214 270 207 264 203C256 198 249 199 243 205Z', 'var(--h)') + p('M212 214C220 208 228 206 236 208M250 208C257 206 262 208 266 212', 'hl')
  if (L.facialHair === 'beard') return ln('M145 152C142 164 141 176 142 190C144 220 156 247 181 263C204 276 234 280 255 267C280 247 290 214 289 186', 7.5) +
    solid('M144 148L161 148C160 172 166 188 178 197C190 203 203 203 214 201C224 194 236 198 243 203C250 198 262 200 270 204C278 203 285 196 289 184C290 214 280 247 255 267C234 280 204 276 181 263C156 247 144 220 142 190C141 174 142 160 144 148Z', 'var(--h)') +
    fill('M150 178C152 208 166 234 190 250C168 244 148 218 148 190Z', 'var(--hl)', 0.45) + p('M170 206C172 218 178 228 186 236M182 212C184 222 190 232 198 240M160 196C162 210 168 224 176 232M204 248C210 254 218 257 226 258M264 238C270 230 274 222 276 214', 'hl')
  if (L.facialHair !== 'fullbeard') return ''
  return ln('M138 150C136 160 137 170 137 180C134 206 138 238 152 262C168 290 200 306 228 308C246 304 264 292 274 274C290 248 296 214 292 184', 8) +
    solid('M141 146L161 148C160 170 166 187 178 196C190 202 203 202 214 200C224 193 236 197 243 202C250 197 262 199 271 203C281 201 288 194 292 184C296 214 290 248 274 274C264 292 246 304 228 308C200 306 168 290 152 262C138 238 134 206 137 180C137 166 138 156 141 146Z', 'var(--h)') +
    fill('M146 180C146 214 160 250 188 274C164 262 142 226 142 190Z', 'var(--hd)', 0.35) +
    p('M158 200C160 224 172 246 190 262M172 208C174 228 186 246 202 262M188 214C190 232 200 246 212 258M208 252C212 270 220 284 228 296M250 248C250 266 244 282 236 294M272 214C270 236 264 254 254 270M284 204C284 222 278 244 268 260M200 270C206 282 214 292 222 298', 'hl') +
    fill('M243 204C232 197 216 199 204 208C194 216 186 226 184 236C198 236 210 226 220 219C232 214 246 213 256 216C264 220 272 226 281 226C282 216 276 208 266 202C257 198 249 199 243 204Z', 'var(--hl)') +
    p('M184 236C198 236 210 226 220 219M281 226C272 226 264 220 256 216', 'hk') + p('M200 218C210 210 222 206 236 207M252 206C260 206 268 210 274 217', 'hk', { style: 'opacity:.45' })
}

function glasses(L: Parts) {
  if (L.glasses === 'none') return ''
  const colour = chosen(FRAMES, L, 'frames').colour
  const rims = L.glasses === 'round'
    ? '<circle cx="204" cy="165" r="25"/><ellipse cx="267" cy="164" rx="20" ry="24"/>'
    : '<path d="M178 148C194 143 216 143 230 147C231 162 229 178 224 186C210 191 194 191 183 187C178 176 177 160 178 148Z"/><path d="M248 147C262 143 278 143 288 147C290 162 288 176 284 185C274 190 260 190 252 186C248 176 247 160 248 147Z"/>'
  return `<g fill="#dff0ff" fill-opacity=".08" stroke="${INK}" stroke-width="7">${rims}</g><g fill="none" stroke="${colour}" stroke-width="4">${rims}</g>` +
    p('M229 160C235 154 241 154 247 160M179 160L146 166', 'limb', { stroke: colour, 'stroke-width': 4.5 }) + p('M190 176L202 152M256 175L266 153', 'limb', { stroke: '#fff', 'stroke-width': 2.4, opacity: 0.22 })
}

// ---- hair, in two pieces: behind the head and over it

const CURLS: readonly Blob[] = [[150, 132, 17], [146, 108, 18], [152, 84, 19], [168, 62, 20], [190, 46, 20], [216, 38, 20], [242, 42, 20], [264, 54, 20], [282, 74, 19], [290, 98, 17], [176, 88, 20], [200, 74, 21], [226, 68, 21], [252, 78, 20], [272, 94, 17]]
const ROUND: readonly Blob[] = [[118, 160, 22], [108, 126, 26], [112, 88, 28], [130, 54, 30], [160, 28, 30], [198, 12, 30], [238, 10, 30], [274, 26, 30], [300, 54, 29], [314, 90, 27], [314, 128, 24], [304, 158, 18]]
const curlMarks = (points: readonly Blob[]) => p(all(points, ([x, y, r]) => `M${Math.round(x - r * 0.5)} ${Math.round(y + r * 0.15)}a${Math.round(r * 0.5)} ${Math.round(r * 0.5)} 0 1 1 ${Math.round(r * 0.8)} ${Math.round(r * 0.25)}`), 'cm')

/** `capped` is hair under a beanie: only what would show below it. */
function hair(L: Parts, capped: boolean): { back: string; front: string } {
  const H = 'var(--h)'
  switch (L.hair) {
    case 'crop': return {
      back: '',
      front: ol('M146 156C138 134 132 100 144 74C156 42 190 22 226 23C268 25 298 52 294 104C292 110 290 114 288 117C284 106 278 98 270 93C242 100 208 100 180 92C170 104 165 118 163 134L160 152Z', H) + p('M170 74C184 54 206 42 230 40M186 82C200 64 222 56 246 56M214 84C228 72 246 70 264 74M156 96C160 84 166 76 172 70', 'hl') + p('M150 118C151 128 152 138 154 146M158 110C158 122 158 132 159 142', 'hk'),
    }
    case 'fade': return {
      back: '',
      front: fill('M146 156C140 134 140 112 146 92L172 90C166 108 163 126 161 152Z', H, 0.45) + fill('M144 128C141 112 143 98 148 86L172 88C168 100 166 112 164 128Z', H, 0.5) +
        ol('M146 100C138 70 146 38 172 26C200 12 250 12 276 30C294 46 298 78 291 108C284 98 276 92 268 90C240 95 204 95 176 89C166 93 156 98 146 100Z', H) +
        p(all([[160, 72], [166, 50], [184, 38], [182, 62], [200, 48], [204, 72], [220, 32], [224, 56], [240, 42], [244, 70], [260, 50], [266, 74], [278, 58], [200, 28], [252, 26]] as const, ([x, y]) => `M${x} ${y}q4 -7 9 -2`), 'hl'),
    }
    case 'curls': return { back: '', front: blobs(CURLS, H) + fill('M160 84C172 40 262 36 282 88L276 104C246 84 194 88 172 110Z', H) + curlMarks(CURLS) }
    case 'round': {
      const points = capped ? ROUND.filter(([, y]) => y > 80) : ROUND
      return {
        back: blobs(points, H) + `<ellipse cx="212" cy="${capped ? 126 : 96}" rx="98" ry="${capped ? 50 : 80}" fill="${H}"/>` + curlMarks(points),
        front: fill('M144 146C126 90 150 26 218 24C286 26 308 84 290 122C280 104 262 94 238 94C206 92 176 98 162 126Z', H) + ln('M162 126C176 98 206 92 238 94C262 94 280 104 290 122', 3.4),
      }
    }
    case 'locs': {
      const strands = [[146, 262], [134, 246], [158, 274]].map(([x = 0, y = 0]) => `M${x} 90C${x - 14} 140 ${x - 20} 200 ${x - 16} ${y}`).concat([[288, 246], [298, 232]].map(([x = 0, y = 0]) => `M${x} 90C${x + 10} 140 ${x + 10} 200 ${x + 8} ${y}`))
      const over = ['M212 34C184 50 160 84 152 128', 'M218 32C200 54 184 78 176 104', 'M226 30C222 52 214 72 206 92', 'M234 32C244 50 246 68 244 88', 'M242 34C264 50 274 72 278 98', 'M206 32C172 40 146 74 142 112']
      return {
        back: tubes(strands.map((d) => [d, 13]), H) + p(all([[127, 150], [124, 176], [121, 202], [121, 228], [138, 164], [135, 190], [134, 216], [134, 242], [112, 186], [111, 212], [113, 236], [300, 170], [300, 196], [299, 222]] as const, ([x, y]) => `M${x} ${y}l9 3`), 'hl'),
        front: ol('M146 142C136 82 160 26 220 24C278 24 302 70 291 118C280 98 262 86 238 82C208 86 170 104 162 130Z', H) + tubes(over.map((d) => [d, 12]), H) + p('M190 52l8 6M172 74l8 6M160 98l9 4M204 58l9 5M192 78l9 5M219 52l10 3M212 74l10 3M238 54l9 -2M241 72l9 -1M260 56l8 -5M270 76l8 -4M156 66l7 6M146 92l8 4', 'hl') + tubes([['M152 128C146 150 140 180 142 214', 13]], H) + p('M144 150l9 3M140 172l9 3M138 194l9 3', 'hl'),
      }
    }
    case 'braids': return {
      back: tubes([['M150 100C132 160 130 240 134 330', 22], ['M288 100C304 160 308 240 302 326', 22]], H) + p(all(range(0, 10), (i) => `M${r1(130 - i * 0.3)} ${150 + i * 18}q9 9 18 0M${r1(290 + i * 0.6)} ${150 + i * 18}q9 9 18 0`), 'hk', { style: 'stroke-width:3.4' }) + tubes([['M134 330V346', 9], ['M302 326V342', 9]], H),
      front: ol('M146 142C136 82 160 26 220 24C278 24 302 70 291 118C280 98 262 86 238 82C208 86 170 104 162 130Z', H) + p('M220 26C216 48 214 66 214 86M196 34C182 54 168 84 160 116M208 28C198 50 190 70 186 98M234 28C240 46 242 62 242 80M250 32C264 50 272 70 274 94', 'hk', { style: 'stroke-width:3' }),
    }
    case 'chin': return {
      back: ol('M156 52C120 84 122 160 120 226C122 246 134 256 150 254C170 254 184 246 192 236L258 238C272 250 296 250 312 232C318 176 316 92 280 54Z', H) + fill('M126 180C126 206 128 226 134 240L176 246C166 220 160 190 158 160Z', 'var(--hd)', 0.4),
      front: ol('M228 22C170 16 130 50 125 126C120 166 116 200 118 232C128 246 148 252 160 246C154 220 150 186 156 150C166 142 174 130 180 116L184 128C194 120 202 110 208 100L214 118C224 110 232 102 236 92L246 112C254 108 260 102 262 96C274 104 284 114 290 128C296 146 296 170 296 192C314 164 312 112 302 82C290 44 262 24 228 22Z', H) +
        p('M212 30C174 40 148 74 142 122C136 160 134 200 138 238M222 30C194 48 178 74 172 108M232 32C216 52 206 72 202 94M242 34C240 54 236 68 234 84M256 40C266 58 270 72 272 92M274 54C288 74 294 94 298 124', 'hl') + p('M130 128C126 164 124 204 126 238M150 128C144 166 142 206 148 244M204 28C178 42 162 62 154 94', 'hk'),
    }
    case 'long': return {
      back: ol('M160 50C112 76 104 128 112 168C118 200 88 220 90 258C92 290 70 306 80 342C100 376 150 380 186 352H262C288 382 336 376 348 344C356 308 330 292 336 258C340 226 314 204 320 168C328 124 322 82 280 48Z', H) +
        p('M108 200C114 230 92 250 98 284C102 312 84 326 92 350M124 214C130 246 108 268 114 300C118 326 104 344 112 364M316 206C308 236 330 252 326 286C322 312 340 328 332 352M300 220C294 250 316 270 312 302C308 330 322 344 314 364M146 250C148 276 132 296 138 322C142 344 134 356 140 370M284 246C282 274 298 292 292 320C288 344 296 356 290 370', 'hl') + p('M116 206C122 238 100 258 106 292C110 318 94 336 102 358M308 212C300 244 324 262 318 294C314 320 332 336 322 358', 'hk'),
      front: ol('M238 22C172 8 122 48 118 120C116 158 130 178 118 206C106 232 94 250 102 288C130 276 150 246 156 214C162 186 154 168 164 144C176 112 208 92 242 60C260 84 280 104 290 134C298 158 292 180 306 210C328 184 316 150 316 120C316 82 292 28 238 22Z', H) +
        p('M228 28C176 34 140 74 136 126C134 162 146 180 134 212C126 234 114 250 112 272M234 40C196 60 164 92 152 136C146 160 154 180 146 208C142 226 134 240 126 252M250 34C284 52 300 86 302 126C304 154 300 170 308 192', 'hl') + p('M220 24C164 34 130 74 127 126C126 162 138 180 126 210M240 50C208 72 176 92 160 128M246 44C272 66 290 92 296 124C300 150 296 166 304 188', 'hk'),
    }
    case 'tied': return {
      back: capped ? '' : blobs([[196, 14, 30]], H) + p('M178 14C184 0 204 -4 214 8M182 22C194 10 208 12 214 22', 'hl'),
      front: ol('M146 150C134 100 146 40 214 30C274 28 300 66 291 116C282 96 264 84 238 80C206 82 172 96 164 126L160 146Z', H) + p('M204 34C176 50 158 82 154 124M212 34C194 52 178 74 172 104M224 36C214 50 206 66 202 88M236 36C246 48 256 62 260 86', 'hl'),
    }
    case 'headscarf': {
      const cloth = 'M214 22C158 20 124 64 126 130C128 178 132 214 128 244C112 262 96 282 92 306C104 334 150 356 204 362C258 362 316 346 342 312C338 290 322 270 304 254C298 218 306 180 305 134C303 66 268 22 214 22ZM164 128C172 92 202 80 230 81C262 83 284 98 288 124C292 152 291 186 281 212C268 244 244 259 224 258C194 254 166 226 159 190C154 166 158 146 164 128Z'
      return {
        back: '',
        front: `<path fill="var(--w)" fill-rule="evenodd" d="${cloth}"/><path class="ol" fill="${lit()}" fill-rule="evenodd" d="${cloth}"/>` +
          clip(cloth, p('M288 40C330 100 296 200 316 262C330 300 326 330 300 344C290 300 282 260 284 220C296 190 300 100 262 50Z', 'sh') + fill('M146 90C154 60 178 38 206 34C180 50 164 74 158 104C152 130 144 120 146 90Z', 'var(--wl)', 0.6) + fill('M150 250C160 290 200 306 250 300C220 316 160 310 138 270Z', 'var(--wl)', 0.4), 'evenodd') +
          ln('M156 132C164 86 200 70 232 72C266 74 292 92 296 122', 2.6, 0.55) + folds([294, 180, 294, 256, 220, 284, 6], [220, 284, 170, 290, 134, 246, 5], [304, 254, 284, 312, 190, 322, 6], [190, 322, 140, 322, 104, 300, 4], [128, 246, 146, 300, 216, 340, 4], [134, 150, 140, 200, 156, 232, 4], [222, 24, 178, 36, 150, 78, 3], [310, 296, 280, 334, 230, 342, 4]),
      }
    }
    case 'turban': {
      const cloth = 'M138 130C112 96 120 30 176 8C226 -10 296 6 312 56C320 88 308 112 294 126C286 112 270 98 246 86C224 78 206 80 190 90C168 102 150 116 138 130Z'
      return {
        back: '',
        front: ol(cloth, 'var(--w)') + clip(cloth, p('M270 0C320 30 326 90 294 130L270 104C290 70 290 30 256 0Z', 'sh') + fill('M140 70C148 38 176 20 206 14C178 30 162 52 156 84Z', 'var(--wl)', 0.6)) +
          ln('M234 80C214 50 176 30 142 40M234 80C200 62 156 66 126 92M234 80C250 48 276 30 302 34M234 80C262 66 292 70 312 86M234 80C232 50 222 20 204 4') + folds([226, 60, 200, 34, 166, 26, 3], [206, 66, 170, 62, 136, 82, 3], [250, 58, 270, 44, 298, 52, 3], [258, 74, 284, 80, 302, 100, 3]) + ol('M224 72C230 66 240 66 246 72L244 88C238 84 230 84 226 88Z', 'var(--wl)'),
      }
    }
    default: return { back: '', front: '' }
  }
}

const BEANIE = '#a8483a'
const beanie = () =>
  ol('M138 104C136 54 170 22 218 20C264 20 292 50 293 96Z', BEANIE) + fill('M152 88C156 58 176 38 204 32C182 46 170 66 168 86Z', '#fff', 0.22) + p('M250 26C278 36 292 62 293 96L262 92C270 66 264 42 250 26Z', 'sh') +
  ol('M134 136C129 118 130 102 136 90C186 70 252 68 294 82C301 96 302 112 298 127C250 112 184 116 134 136Z', BEANIE) +
  p(all(range(0, 19), (t) => `M${144 + t * 8} ${Math.round(94 - 17 * Math.sin(Math.PI * ((t / 18) * 0.86 + 0.07)))}l${r1((t / 18 - 0.45) * 5)} 34`), 'rib') + p('M268 75L294 82C301 96 302 112 298 127L272 121C278 106 276 90 268 75Z', 'sh')

function head(L: Parts, capped: boolean, withMouth = true): { back: string; front: string } {
  const { back, front } = hair(L, capped)
  const over = capped ? (['long', 'chin', 'braids', 'locs'].includes(L.hair) ? front : '') + beanie() : front
  const freckles = L.freckles === 'freckles' ? p('M182 188l1 1M192 193l1 1M201 187l1 1M210 192l1 1M176 194l1 1M266 186l1 1M272 192l1 1M260 193l1 1M196 199l1 1M240 172l1 1M246 177l1 1', 'wr', { style: 'stroke-width:4;opacity:.7' }) : ''
  const sideburn = L.hair === 'none' && L.facialHair !== 'none' ? fill('M146 150C141 130 141 112 146 96L164 92C160 112 160 132 160 152Z', 'var(--h)', 0.28) : ''
  const face = headSkin(L, over) + freckles + lines(L) + sideburn + beard(L) + (withMouth ? mouth(L) : '') + nose(L) + eyes(L) + brows(L)
  return { back, front: face + over + glasses(L) }
}

// ---- body

/** Half widths at the shoulder, waist, hip and neck, and the width of an arm. */
interface Build { S: number; W: number; H: number; N: number; A: number }
const AVERAGE: Build = { S: 104, W: 88, H: 96, N: 38, A: 42 }
const BUILD: Record<string, Build> = {
  slim: { S: 92, W: 72, H: 84, N: 33, A: 36 },
  average: AVERAGE,
  curvy: { S: 106, W: 100, H: 118, N: 36, A: 46 },
  broad: { S: 122, W: 100, H: 102, N: 46, A: 52 },
  big: { S: 126, W: 130, H: 126, N: 48, A: 56 },
}
type Cloth = readonly [colour: string, dark: string, light: string]

const torsoPath = ({ S, W, H, N }: Build) =>
  `M${CX - N - 8} 286C${CX - S + 16} 296 ${CX - S + 2} 306 ${CX - S - 2} 326C${CX - S + 6} 366 ${CX - W - 2} 390 ${CX - W - 4} 430C${CX - W - 4} 462 ${CX - H - 2} 484 ${CX - H - 2} 512` +
  `C${Math.round(CX - H * 0.4)} 524 ${Math.round(CX + H * 0.4)} 524 ${CX + H + 2} 512C${CX + H + 2} 484 ${CX + W + 4} 462 ${CX + W + 4} 430C${CX + W + 2} 390 ${CX + S - 6} 366 ${CX + S + 2} 326C${CX + S - 2} 306 ${CX + S - 16} 296 ${CX + N + 8} 286Z`
const flip = (drawing: string) => `<g transform="translate(${2 * CX} 0) scale(-1 1)">${drawing}</g>`

function longSleeve({ S, A }: Build, [colour, dark, light]: Cloth) {
  const x = CX - S
  const d = `M${x + 30} 298C${x + 4} 304 ${x - 10} 322 ${x - 15} 352C${x - 24} 402 ${x - 28} 450 ${x - 26} 522L${x - 24 + A} 526C${x - 22 + A} 470 ${x - 14 + A} 424 ${x + A - 2} 372Z`
  return ol(d, colour) + clip(d, p(`M${x + A + 10} 330C${x + A - 12} 400 ${x + A - 26} 460 ${x + A - 34} 530H${x + A + 10}Z`, 'sh') + fill(`M${x + 6} 316C${x - 8} 340 ${x - 14} 380 ${x - 18} 420C${x - 4} 390 ${x + 2} 350 ${x + 16} 322Z`, light, 0.55)) +
    folds([x - 22, 428, x - 4, 440, x + A - 18, 430, 4], [x - 20, 408, x - 2, 416, x + A - 14, 404, 3], [x - 25, 492, x - 8, 502, x + A - 26, 496, 3], [x + 28, 330, x + 22, 356, x + 12, 376, 3]) +
    ol(`M${x - 28} 512C${x - 14} 518 ${x - 34 + A} 520 ${x - 22 + A} 516L${x - 24 + A} 538C${x - 36 + A} 543 ${x - 14} 541 ${x - 27} 535Z`, dark)
}
function shortSleeve({ S, A }: Build, [colour, , light]: Cloth) {
  const x = CX - S
  const d = `M${x + 30} 298C${x + 4} 304 ${x - 10} 322 ${x - 15} 350C${x - 19} 372 ${x - 23} 390 ${x - 25} 404C${x - 10} 414 ${x - 22 + A} 416 ${x - 10 + A} 410C${x - 6 + A} 396 ${x - 2 + A} 384 ${x + A} 368Z`
  return ol(d, colour) + clip(d, p(`M${x + A + 10} 330C${x + A - 8} 370 ${x + A - 20} 400 ${x + A - 24} 420H${x + A + 10}Z`, 'sh') + fill(`M${x + 6} 316C${x - 8} 336 ${x - 12} 360 ${x - 14} 382C${x - 2} 364 ${x + 4} 342 ${x + 16} 322Z`, light, 0.55)) +
    p(`M${x - 24} 396C${x - 10} 406 ${x - 22 + A} 408 ${x - 8 + A} 402`, 'st') + folds([x - 18, 372, x, 382, x + A - 14, 372, 3])
}
/** The turned-up cuff of a shirt sleeve. */
function rolled({ S, A }: Build, dark: string) {
  const x = CX - S
  return ol(`M${x - 27} 396C${x - 12} 406 ${x - 24 + A} 408 ${x - 7 + A} 402L${x - 9 + A} 420C${x - 24 + A} 427 ${x - 12} 425 ${x - 28} 414Z`, dark)
}

const tat = (d: string, width: number) => p(d, 'tat', { 'stroke-width': width })
function tattoo(id: string, x: number, A: number) {
  if (id === 'sleeve') return tat(`M${x - 24} 416C${x - 8} 424 ${x - 24 + A} 424 ${x - 12 + A} 418M${x - 24} 428C${x - 8} 436 ${x - 24 + A} 436 ${x - 13 + A} 430`, 5) + tat(`M${x - 4} 446l5 11 12 1 -9 8 3 12 -11 -6 -11 6 3 -12 -9 -8 12 -1Z`, 2.6) + tat(`M${x - 20} 494C${x - 12} 486 ${x - 4} 502 ${x + 4} 494C${x + 10} 488 ${x + 14} 498 ${x + 18} 494M${x - 20} 505C${x - 12} 497 ${x - 4} 513 ${x + 4} 505C${x + 10} 499 ${x + 14} 509 ${x + 17} 505`, 3.4)
  if (id === 'snake') return tat(`M${x - 14} 520C${x + 14} 516 ${x + 14} 498 ${x - 4} 492C${x - 24} 486 ${x - 14} 466 ${x + 4} 464C${x + 16} 460 ${x + 12} 448 ${x + 3} 444`, 6.5) + fill(`M${x - 2} 446C${x - 14} 446 ${x - 20} 438 ${x - 14} 432C${x - 6} 428 ${x + 2} 434 ${x + 2} 440Z`, 'var(--tat)', 0.86)
  if (id === 'bands') return tat(`M${x - 25} 470C${x - 12} 477 ${x - 26 + A} 477 ${x - 18 + A} 471M${x - 25} 484C${x - 12} 491 ${x - 26 + A} 491 ${x - 19 + A} 485`, 7)
  if (id === 'fern') return tat(`M${x + 2} 514C${x - 4} 490 ${x - 2} 460 ${x + 6} 430M${x - 1} 500l-12 -8M${x - 1} 500l12 -10M${x - 2} 484l-12 -8M${x - 2} 484l13 -10M${x} 466l-12 -7M${x} 466l12 -9M${x + 3} 450l-9 -6M${x + 3} 450l10 -7`, 3.2)
  return ''
}
const hand = (x: number, A: number) =>
  tubes([[`M${x - 6} 528L${x - 6} 552`, A * 0.56], [`M${x - 14} 554L${x - 11} 578`, 12], [`M${x - 3} 556L${x - 1} 580`, 12], [`M${x + 7} 552L${x + 9} 574`, 11], [`M${x + 8} 538L${x + 19} 558`, 11]], 'var(--s)') + ln(`M${x - 8} 560L${x - 6} 576M${x + 2} 560L${x + 4} 576`, 2.4)
function forearm({ S, A }: Build, art: string) {
  const x = CX - S
  const d = `M${x - 22} 398C${x - 26} 440 ${x - 24} 490 ${x - 20} 532L${Math.round(x - 22 + A * 0.72)} 534C${x - 18 + A} 490 ${x - 10 + A} 450 ${x - 12 + A} 400Z`
  return hand(x, A) + ol(d, 'var(--s)') + clip(d, p(`M${x - 16 + A} 390C${x - 16 + A} 440 ${x - 30 + A} 490 ${x - 34 + A} 540H${x + A}Z`, 'ssh') + tattoo(art, x, A))
}

function neck(L: Parts, { N }: Build) {
  const d = `M${CX - N - 2} 206V288C${CX - N + 16} 326 ${CX + N - 10} 326 ${CX + N + 4} 288V214Z`
  return ol(d, 'var(--s)') + clip(d, p(`M${CX - N - 2} 232C${CX - 10} 276 ${CX + 20} 286 ${CX + N + 6} 260V330H${CX + 6}C${CX} 300 ${CX - 20} 276 ${CX - N - 2} 262Z`, 'ssh')) +
    (L.age === 'older' ? p(`M${CX - N + 8} 274C${CX - N + 18} 284 ${CX - 10} 290 ${CX} 292M${CX - 6} 270C${CX - 4} 282 ${CX} 292 ${CX + 4} 300`, 'wr') : '') +
    (L.neck === 'star' ? tat('M192 270l5 9 10 1 -7 7 2 10 -10 -5 -9 5 2 -10 -7 -7 9 -1Z', 2.8) : '')
}

function garment(L: Parts, b: Build) {
  const { S, W, H, N } = b
  const [C, D] = ['var(--c)', 'var(--cd)']
  const torso = torsoPath(b)
  let inside = p(`M${CX + S + 20} 290C${CX + W - 20} 360 ${CX + W - 10} 440 ${CX + W - 34} 540H${CX + S + 30}Z`, 'sh')
  if (L.chest === 'full') inside += p(`M${CX - S + 18} 404C${CX - S + 40} 424 ${CX - 24} 424 ${CX - 8} 404C${CX + 14} 424 ${CX + S - 36} 422 ${CX + S - 16} 400C${CX + S - 28} 440 ${CX + 10} 440 ${CX - 6} 420C${CX - 30} 442 ${CX - S + 30} 438 ${CX - S + 18} 404Z`, 'sh') + folds([CX - S + 8, 392, CX - S + 26, 414, CX - S + 54, 418, 3])
  const grid = (from: number) => all(range(from, 360, 32), (x) => `M${x} 280V530`) + all(range(from + 200, 530, 32), (y) => `M60 ${y}H380`)
  if (L.pattern === 'stripe') inside = p(all(range(340, 520, 26), (y) => `M60 ${y}C140 ${y + 12} 300 ${y + 12} 380 ${y}`), 'limb', { stroke: D, 'stroke-width': 9, opacity: 0.8 }) + inside
  if (L.pattern === 'check') inside = p(grid(100), 'limb', { stroke: D, 'stroke-width': 10, opacity: 0.55 }) + p(grid(116), 'limb', { stroke: 'var(--cl)', 'stroke-width': 2.4, opacity: 0.7 }) + inside
  let out = ol(torso, C) + clip(torso, inside) + folds([CX + W - 4, 430, CX + W - 30, 450, CX + W - 64, 452, 4], [CX - W + 2, 440, CX - W + 24, 458, CX - W + 52, 462, 4], [CX + W - 2, 470, CX + W - 22, 484, CX + W - 48, 488, 3])
  const hemRib = (from: number, n: number) => p(all(range(0, n + 1), (t) => `M${Math.round(CX - H + (t * 2 * H) / n)} ${Math.round(from + 6 * Math.sin((Math.PI * t) / n))}v18`), 'rib')
  if (L.pattern === 'sun' && L.clothing !== 'shirt') out += '<g opacity=".92"><circle cx="216" cy="404" r="30" fill="#e8b04a"/><path d="M170 418L200 388L216 406L236 378L266 418Z" fill="#23282f"/><path d="M178 426H258M190 435H246" stroke="#e8b04a" stroke-width="4" stroke-linecap="round"/></g>'
  switch (L.clothing) {
    case 'tee':
      return out + ol(`M${CX - N - 10} 284C${CX - N + 8} 334 ${CX + N - 8} 334 ${CX + N + 12} 284L${CX + N + 20} 290C${CX + N} 350 ${CX - N} 350 ${CX - N - 18} 290Z`, D)
    case 'knit':
      return out + (L.pattern === 'sun' ? '' : clip(torso, p(all([CX - 40, CX + 4, CX + 48], (x) => `M${x} 330${'c12 9 12 18 0 27c-12 9 -12 18 0 27'.repeat(4)}M${x} 330${'c-12 9 -12 18 0 27c12 9 12 18 0 27'.repeat(4)}`), 'rib', { style: 'stroke-width:2.8;opacity:.34' }))) + hemRib(498, 22) +
        ol(`M${CX - N - 10} 252C${CX - N - 14} 270 ${CX - N - 14} 286 ${CX - N - 10} 300C${CX - N + 14} 326 ${CX + N - 10} 326 ${CX + N + 12} 298C${CX + N + 16} 284 ${CX + N + 14} 268 ${CX + N + 10} 252C${CX + N - 10} 282 ${CX - N + 14} 284 ${CX - N - 10} 252Z`, C) +
        p(all(range(1, 12), (t) => `M${Math.round(CX - N - 6 + (t * (2 * N + 12)) / 12)} ${Math.round(264 + 18 * Math.sin((Math.PI * t) / 12))}l0 22`), 'rib')
    case 'shirt': {
      const open = `M${CX - N - 6} 280L${CX + 15} 350L${CX + N + 8} 280Z`
      return out + ln(`M${CX + 8} 330C${CX + 4} 400 ${CX + 4} 460 ${CX + 6} 522M${CX + 26} 330C${CX + 22} 400 ${CX + 22} 460 ${CX + 24} 522`, 2.6) + all([356, 394, 432, 470, 506], (y) => `<circle cx="${CX + 15}" cy="${y}" r="4" fill="#efe7d6" stroke="${INK}" stroke-width="2"/>`) +
        ol(`M${CX + 44} 372H${CX + 80}V404L${CX + 62} 414L${CX + 44} 404Z`, C, 2.6) + p(`M${CX + 44} 382H${CX + 80}`, 'st') +
        ol(open, 'var(--s)') + clip(open, p(`M${CX - N - 10} 276H${CX + N + 12}V292C${CX + 20} 310 ${CX - 10} 304 ${CX - N - 10} 286Z`, 'ssh')) + p(`M${CX - N + 1} 276H${CX + N}V286H${CX - N + 1}Z`, 'ssh') +
        ol(`M${CX - N - 4} 266C${CX - N - 22} 278 ${CX - N - 28} 292 ${CX - N - 24} 304L${CX - 30} 356L${CX + 13} 350C${CX - 14} 332 ${CX - N + 2} 300 ${CX - N - 4} 266Z`, C) + ol(`M${CX + N + 4} 266C${CX + N + 22} 278 ${CX + N + 28} 292 ${CX + N + 24} 302L${CX + 58} 352L${CX + 17} 350C${CX + 36} 330 ${CX + N + 4} 300 ${CX + N + 4} 266Z`, C)
    }
    default: {
      const pocket = `M${CX - 70} 500L${CX - 50} 436C${CX - 46} 426 ${CX - 40} 422 ${CX - 32} 422H${CX + 36}C${CX + 46} 422 ${CX + 50} 428 ${CX + 54} 438L${CX + 72} 498C${CX + 30} 508 ${CX - 30} 510 ${CX - 70} 500Z`
      const near = `M${CX - N - 34} 304C${CX - N - 46} 270 ${CX - N - 26} 246 ${CX - N - 4} 242C${CX - N - 6} 282 ${CX - 22} 322 ${CX + 10} 344C${CX - 10} 358 ${CX - 46} 348 ${CX - 64} 330C${CX - N - 30} 320 ${CX - N - 32} 312 ${CX - N - 34} 304Z`
      const far = `M${CX + N + 36} 300C${CX + N + 48} 268 ${CX + N + 30} 246 ${CX + N + 4} 242C${CX + N + 10} 282 ${CX + 36} 322 ${CX + 10} 344C${CX + 26} 358 ${CX + 58} 344 ${CX + 70} 328C${CX + N + 32} 318 ${CX + N + 34} 308 ${CX + N + 36} 300Z`
      return out + (L.pattern === 'sun' ? '' : ol(pocket, C) + p(pocket, 'st')) + ol(`M${CX - H - 6} 490C${CX - 50} 506 ${CX + 50} 506 ${CX + H + 6} 490V518C${CX + 50} 534 ${CX - 50} 534 ${CX - H - 6} 518Z`, D) + hemRib(502, 24) +
        ol(`M${CX - N - 4} 296C${CX - N + 14} 338 ${CX + N - 6} 338 ${CX + N + 4} 296L${CX + 10} 346Z`, '#e9e2d3') + ol(near, C) + ol(far, C) + clip(far, p(`M${CX + N + 4} 242C${CX + N + 22} 270 ${CX + N + 10} 310 ${CX + 40} 340L${CX + 90} 340V240Z`, 'sh')) +
        folds([CX - N - 26, 280, CX - N - 16, 306, CX - 40, 326, 4], [CX + N + 26, 276, CX + N + 20, 304, CX + 50, 324, 4]) + tubes([[`M${CX - 20} 342C${CX - 24} 360 ${CX - 20} 388 ${CX - 23} 408`, 5]], '#e9e2d3') + tubes([[`M${CX + 36} 342C${CX + 32} 360 ${CX + 36} 378 ${CX + 33} 398`, 5]], '#e9e2d3')
    }
  }
}

function belt({ H }: Build) {
  const h = H - 2
  return ol(`M${CX - h} 498C${CX - 40} 510 ${CX + 40} 510 ${CX + h} 498L${CX + h + 8} 660H${CX - h - 8}Z`, '#4d5a70') + p(`M${CX + 40} 500H${CX + h + 10}V660H${CX + 50}Z`, 'sh') + ln(`M${CX + 4} 540C${CX + 8} 580 ${CX + 6} 620 ${CX + 2} 660`) + p(`M${CX + 16} 534C${CX + 20} 566 ${CX + 18} 616 ${CX + 14} 660`, 'st') +
    ol(`M${CX - h - 1} 500C${CX - 40} 513 ${CX + 40} 513 ${CX + h + 1} 500L${CX + h + 3} 524C${CX + 40} 538 ${CX - 40} 538 ${CX - h - 3} 524Z`, '#6b4527') + p(`M${CX - h + 4} 507C${CX - 40} 519 ${CX + 40} 519 ${CX + h - 4} 507M${CX - h + 4} 521C${CX - 40} 532 ${CX + 40} 532 ${CX + h - 4} 521`, 'st', { style: 'stroke:#d9a766;opacity:.7' }) +
    ol(`M${CX + 14} 506H${CX + 50}V540H${CX + 14}Z`, '#c9ccd0') + ol(`M${CX + 23} 514H${CX + 41}V532H${CX + 23}Z`, '#6b4527', 2.6)
}

/** The keyring clipped to the belt, one plastic tag for each colour, fanned out. */
function keytags(tags: readonly string[]) {
  if (tags.length === 0) return ''
  const spread = Math.min(17, 118 / Math.max(1, tags.length - 1))
  const middle = (tags.length - 1) / 2
  // The ends first, so the middle one is on top.
  const order = tags.map((_, i) => i).sort((a, b) => Math.abs(b - middle) - Math.abs(a - middle))
  return `<g transform="translate(${CX - 26} 538)">` +
    all(order, (i) => `<g transform="rotate(${r1((middle - i) * spread)}) translate(0 6)">${ol('M-7 8C-11 12 -13 18 -13 24V50C-13 56 -9 60 -3 60H3C9 60 13 56 13 50V24C13 18 11 12 7 8C4 5 -4 5 -7 8Z', tags[i] ?? '')}<circle cy="15" r="3.600" fill="${INK}"/>${p('M-8 24V50', 'limb', { stroke: '#fff', 'stroke-width': 3, opacity: 0.45 })}</g>`) +
    `<circle r="13" fill="none" stroke="${INK}" stroke-width="8"/><circle r="13" fill="none" stroke="#d3d7dc" stroke-width="4"/></g>`
}

function jacket({ S, W, H, N }: Build) {
  const [O, D, T] = ['var(--o)', 'var(--od)', 'var(--ol)']
  const left = `M${CX - N - 6} 282C${CX - S + 16} 292 ${CX - S} 302 ${CX - S - 6} 326C${CX - S + 2} 366 ${CX - W - 8} 392 ${CX - W - 10} 430C${CX - W - 12} 470 ${CX - H - 12} 500 ${CX - H - 10} 536C${CX - H + 14} 546 ${CX - 70} 548 ${CX - 52} 542C${CX - 44} 470 ${CX - 40} 390 ${CX - 26} 344Z`
  const right = `M${CX + N + 6} 282C${CX + S - 16} 292 ${CX + S} 302 ${CX + S + 6} 326C${CX + S - 2} 366 ${CX + W + 8} 392 ${CX + W + 10} 430C${CX + W + 12} 470 ${CX + H + 12} 500 ${CX + H + 10} 536C${CX + H - 14} 546 ${CX + 76} 548 ${CX + 62} 542C${CX + 58} 470 ${CX + 56} 390 ${CX + 40} 340Z`
  return ol(left, O) + ol(right, O) + clip(right, p(`M${CX + W + 20} 290C${CX + W - 20} 380 ${CX + W - 10} 460 ${CX + W - 26} 560H${CX + W + 60}Z`, 'sh')) + fill(`M${CX - S + 20} 312C${CX - S + 6} 326 ${CX - S + 4} 344 ${CX - S + 8} 364C${CX - S + 14} 340 ${CX - S + 30} 322 ${CX - S + 48} 314Z`, T, 0.55) +
    p(`M${CX - 34} 356C${CX - 46} 410 ${CX - 52} 470 ${CX - 60} 538M${CX + 48} 354C${CX + 62} 410 ${CX + 64} 470 ${CX + 70} 538M${CX - W - 4} 526C${CX - W + 30} 536 ${CX - 80} 538 ${CX - 60} 534M${CX + W + 4} 526C${CX + W - 30} 536 ${CX + 88} 538 ${CX + 70} 534`, 'st') +
    folds([CX - W - 4, 440, CX - W + 16, 456, CX - W + 36, 458, 3], [CX + W + 4, 440, CX + W - 14, 456, CX + W - 32, 458, 3]) +
    ol(`M${CX - N - 2} 258C${CX - N - 26} 270 ${CX - N - 34} 290 ${CX - N - 30} 306L${CX - 46} 366L${CX - 20} 344C${CX - 34} 322 ${CX - N + 4} 290 ${CX - N - 2} 258Z`, D) + ol(`M${CX + N + 4} 258C${CX + N + 26} 270 ${CX + N + 34} 290 ${CX + N + 30} 304L${CX + 60} 362L${CX + 34} 342C${CX + 46} 322 ${CX + N + 4} 290 ${CX + N + 4} 258Z`, D)
}

/** The far arm up: an open hand, or a coffee in it. */
function raisedArm({ S }: Build, [colour, dark]: Cloth, holding: string) {
  let out: string
  if (holding === 'coffee') {
    out = ol('M342 430C346 392 364 354 376 312H414C420 352 414 398 402 436Z', 'var(--s)') + p('M400 314H414C420 352 414 398 402 436L382 436C398 400 404 354 400 314Z', 'ssh') +
      `<g transform="rotate(4 392 280)">${ol('M368 232H418L412 320H374Z', '#e9e0cf')}${fill('M369.500 252H416.500L413.500 298H372.500Z', '#a9713f')}${p('M404 232H418L412 320H400Z', 'sh')}${ol('M364 232C363 224 366 220 372 219L374 210H412L414 219C420 220 423 224 422 232Z', '#25272c')}</g>` +
      fill('M404 252L424 254C430 276 428 302 416 322L394 326Z', 'var(--s)') + p('M422 254C428 272 428 300 416 326L410 324C422 300 424 276 416 254Z', 'ssh') +
      all(['M416 322C404 320 394 319 386 317C376 316 376 305 384 303C392 301 400 301 406 302', 'M406 304C396 303 388 303 380 303C370 303 368 291 377 288C388 285 398 285 410 286', 'M410 288C398 287 388 287 376 288C367 287 365 275 374 272C386 268 398 268 410 270', 'M410 271C398 270 390 270 378 271C369 271 368 259 376 256C388 251 406 250 422 254'], (d) => ol(d, 'var(--s)'))
  } else {
    out = tubes([['M390 326V296', 40], ['M376 290L368 252', 15], ['M388 286L386 242', 15.5], ['M401 288L405 246', 15], ['M412 296L422 260', 13.5], ['M374 316L352 294', 15]], 'var(--s)') + ln('M380 288L379 278M394 286L395 276M406 291L409 282', 2.4) + p('M381 306C387 312 398 312 404 305', 'wr') +
      ol('M342 430C346 394 360 360 374 332H408C416 362 412 402 402 436Z', 'var(--s)') + p('M398 334H408C416 362 412 402 402 436L382 436C396 400 401 366 398 334Z', 'ssh') + p('M390 312V335', '', { stroke: 'var(--s)', 'stroke-width': 33, fill: 'none' }) + p('M377 326C385 333 397 333 405 325', 'wr')
  }
  out += ol('M292 300C326 302 344 326 354 356C370 386 408 410 408 442C406 466 380 476 358 470C334 462 312 420 302 380Z', colour) + p('M354 356C370 386 408 410 408 442C406 466 380 476 358 470C346 466 334 452 326 436C350 448 372 444 376 426C378 402 356 384 346 336Z', 'sh') + folds([318, 404, 340, 404, 362, 388, 5], [328, 432, 352, 428, 374, 406, 5]) +
    ol('M336 420C334 412 336 402 341 398C362 392 392 400 413 414C416 420 414 432 409 437C388 424 360 416 336 420Z', dark) + p('M337 413C362 407 392 416 412 430M338 406C362 399 392 408 414 422', 'rib')
  return `<g transform="translate(${S - 104} 0)">${out}</g>`
}

/** Things found along the way, each in its own place on the body. */
function keepsake(id: string, { S, W, N }: Build) {
  if (id === 'scarf') return ol(`M${CX + 6} 316C${CX + 24} 350 ${CX + 26} 400 ${CX + 16} 446L${CX + 56} 452C${CX + 66} 400 ${CX + 62} 350 ${CX + 46} 312Z`, '#8a3240') + p(`M${CX + 20} 420L${CX + 60} 426M${CX + 18} 434L${CX + 58} 440`, '', { stroke: '#cfc3a9', 'stroke-width': 5 }) + ln(`M${CX + 20} 448v12M${CX + 30} 450v12M${CX + 40} 451v12M${CX + 50} 452v12`) +
    ol(`M${CX - N - 16} 268C${CX - N - 24} 292 ${CX - N - 18} 318 ${CX - 18} 330C${CX + 20} 340 ${CX + N + 10} 328 ${CX + N + 20} 298C${CX + N + 22} 284 ${CX + N + 18} 272 ${CX + N + 12} 264C${CX + N - 6} 290 ${CX - N + 8} 294 ${CX - N - 16} 268Z`, '#8a3240') + folds([CX - N - 14, 286, CX - 10, 318, CX + N + 10, 288, 4], [CX - N - 6, 306, CX, 330, CX + N, 312, 3])
  if (id === 'pin') return `<circle cx="${CX - 46}" cy="372" r="13" fill="#e8b04a" stroke="${INK}" stroke-width="3.400"/>${ln(`M${CX - 53} 372l5 5 9 -10`, 3.2)}`
  if (id === 'sprig') return ln(`M${CX - 40} 398C${CX - 46} 380 ${CX - 46} 364 ${CX - 38} 346`, 3.6) + ol(`M${CX - 44} 384c-14 0 -20 -8 -22 -16c12 0 20 6 22 16ZM${CX - 45} 372c12 -2 18 -10 19 -18c-11 2 -18 8 -19 18Z`, '#5d7f56', 2.6) + blobs([[CX - 40, 344, 6], [CX - 50, 352, 6], [CX - 32, 354, 5.5], [CX - 42, 360, 5.5]], '#e8b93a')
  if (id === 'tote') {
    const x = CX - S
    return tubes([[`M${x + 34} 300C${x + 40} 360 ${x + 30} 410 ${x + 8} 446`, 7]], '#d9cdb4') + ol(`M${x - 22} 444L${x + 62} 450L${x + 58} 560L${x - 26} 552Z`, '#e2d7bf') + p(`M${x + 42} 449L${x + 62} 450L${x + 58} 560L${x + 38} 558Z`, 'sh') + p(`M${x - 20} 456L${x + 60} 462`, 'st') + ln(`M${x} 510C${x + 10} 484 ${x + 26} 484 ${x + 38} 512M${x + 4} 520H${x + 36}`, 3.4)
  }
  if (id === 'notebook') {
    const x = CX - W
    return `<g transform="rotate(-9 ${x + 20} 470)">${ol(`M${x - 20} 424H${x + 48}V514H${x - 20}Z`, '#2f6b5c')}${ol(`M${x + 48} 429H${x + 54}V518H${x - 14}V514H${x + 48}Z`, '#efe7d6', 2.6)}${ln(`M${x + 34} 424V514`, 4)}${fill(`M${x - 8} 440H${x + 20}V456H${x - 8}Z`, '#efe7d6')}</g>`
  }
  return ''
}

// ---- patches

export interface PatchFace {
  look?: Look
  /** Sewn in letters when they have not said how they look. */
  initials: string
}
const RIMS = ['#e8b04a', '#d6402f', '#7fa6bd', '#5f9a6a', '#b98ac4', '#e9e2d3']
export const rimFor = (index: number) => RIMS[index % RIMS.length] ?? '#e8b04a'
const escape = (text: string) => text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

/** A stitched badge with someone's own face on it. */
function patchAt({ look, initials }: PatchFace, x: number, y: number, r: number, rim: string) {
  const ring = `<circle cx="${x}" cy="${y}" r="${r}" fill="${rim}" stroke="${INK}" stroke-width="${r1(Math.max(2.2, r * 0.09))}"/><circle cx="${x}" cy="${y}" r="${r1(r * 0.84)}" fill="#3b4654"/>`
  const stitches = `<circle cx="${x}" cy="${y}" r="${r1(r * 0.92)}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="${r1(Math.max(1, r * 0.045))}" stroke-dasharray="${r1(r * 0.16)} ${r1(r * 0.1)}"/>`
  if (!look) return `${ring}<text x="${x}" y="${y}" dy=".36em" font-size="${r1(r * 0.78)}" class="sewn">${escape(initials)}</text>${stitches}`
  const L = resolve(look)
  const { back, front } = head(L, false)
  const id = nextId()
  return `${ring}<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r1(r * 0.84)}"/></clipPath><g clip-path="url(#${id})"><g style="${colours(L)}" transform="translate(${x} ${y}) scale(${(r / 118).toFixed(3)}) translate(-216 -158)">${back}${neck(L, AVERAGE)}${front}</g></g>${stitches}`
}

/** Where patches go on the figure: jacket and long sleeves first, then the chest. */
export function patchSpots(look: Look, wearing: readonly string[]): readonly (readonly [x: number, y: number, r: number])[] {
  const L = resolve(look)
  const { S } = BUILD[L.build] ?? AVERAGE
  if (wearing.includes('jacket') || L.clothing === 'hoodie' || L.clothing === 'knit') return [[CX - S + 20, 374, 27], [CX + S - 19, 374, 27], [CX + S - 12, 434, 27], [CX - S + 13, 434, 27]]
  return [[CX - S + 12, 362, 24], [CX + S - 12, 362, 24], wearing.includes('scarf') ? [CX + 58, 496, 19] : [CX + 62, 446, 24], [CX - 50, 446, 24]]
}

// ---- the whole person

export interface PersonOptions {
  /** Unique on the page, for clip paths. */
  id: string
  wearing?: readonly string[]
  /** Colours of the keytags on the belt, oldest first. */
  tags?: readonly string[]
  patches?: readonly PatchFace[]
  waving?: boolean
}

/** One drawing for each thing that moves by itself, so moving it never means drawing it again. */
export interface PersonLayers {
  back: string
  body: string
  head: string
  /** Shut as they chose it, then three sizes of open. */
  mouths: readonly string[]
  lids: string
}

const TILT = 2

export function drawPerson(look: Look, { id, wearing = [], tags = [], patches = [], waving = false }: PersonOptions): PersonLayers {
  scope = id
  count = 0
  const L = resolve(look)
  const b = BUILD[L.build] ?? AVERAGE
  const style = colours(L)
  const wrap = (drawing: string) => `<g style="${style}">${volume()}${drawing}</g>`
  const turned = (drawing: string) => `<g transform="rotate(${TILT} 215 270)">${drawing}</g>`

  const jacketOn = wearing.includes('jacket')
  const { back, front } = head(L, wearing.includes('beanie') && !isWrapped(L), false)
  const hood = L.clothing === 'hoodie' ? ol(`M${CX - b.N - 34} 304C${CX - b.N - 50} 262 ${CX - 60} 232 ${CX - 36} 228H${CX + 42}C${CX + 66} 232 ${CX + b.N + 48} 266 ${CX + b.N + 36} 302Z`, 'var(--cd)') : ''

  let cloth: Cloth = jacketOn ? ['var(--o)', 'var(--od)', 'var(--ol)'] : ['var(--c)', 'var(--cd)', 'var(--cl)']
  let pattern = ''
  if (!jacketOn && (L.pattern === 'stripe' || L.pattern === 'check')) {
    const check = L.pattern === 'check'
    const patternId = nextId()
    const threads = check
      ? p('M4 0V32M0 4H32', '', { stroke: 'var(--cd)', 'stroke-width': 10, opacity: 0.55 }) + p('M20 0V32M0 20H32', '', { stroke: 'var(--cl)', 'stroke-width': 2.4, opacity: 0.7 })
      : p('M0 11H32', '', { stroke: 'var(--cd)', 'stroke-width': 9, opacity: 0.8 })
    pattern = `<pattern id="${patternId}" width="32" height="${check ? 32 : 26}" patternUnits="userSpaceOnUse" patternTransform="rotate(${check ? 6 : 4})"><path fill="var(--c)" d="M0 0H32V32H0Z"/>${threads}</pattern>`
    cloth = [`url(#${patternId})`, cloth[1], cloth[2]]
  }
  const x = CX - b.S
  const arm = (art: string) => {
    if (jacketOn || L.clothing === 'hoodie' || L.clothing === 'knit') return hand(x, b.A) + longSleeve(b, cloth)
    return forearm(b, art) + shortSleeve(b, cloth) + (L.clothing === 'shirt' ? rolled(b, cloth[1]) : '')
  }
  const raised = waving || L.holding === 'coffee'
  const spots = patchSpots(L, wearing)
  let body = pattern + belt(b) + neck(L, b) + garment(L, b)
  if (jacketOn) body += jacket(b)
  body += keytags(tags)
  if (wearing.includes('notebook')) body += keepsake('notebook', b)
  body += arm(L.tattoo) + (raised ? raisedArm(b, cloth, waving ? '' : L.holding) : flip(arm(L.tattoo === 'sleeve' ? 'bands' : 'none')))
  body += all(patches.slice(0, spots.length), (face, i) => {
    const [px, py, r] = spots[i] ?? [0, 0, 0]
    return patchAt(face, px, py, r, rimFor(i))
  })
  body += all(wearing.filter((item) => item !== 'notebook'), (item) => keepsake(item, b))

  return {
    back: wrap(hood + turned(back)),
    body: wrap(body),
    head: wrap(turned(front)),
    mouths: [mouth(L), ...range(0, TALK.length).map((size) => talking(L, size))].map((drawing) => wrap(turned(drawing))),
    lids: wrap(turned(lids(L))),
  }
}

/** All of it in one drawing, for small pictures that never move. */
export function drawStill(look: Look, options: PersonOptions): string {
  const { back, body, head: face, mouths } = drawPerson(look, options)
  return back + body + face + (mouths[0] ?? '')
}

/** Head and neck only, for choosing between faces. */
export function drawHead(look: Look, id: string): string {
  scope = id
  count = 0
  const L = resolve(look)
  const { back, front } = head(L, false)
  return `<g style="${colours(L)}">${volume()}${back}${neck(L, AVERAGE)}${front}</g>`
}

/** A patch by itself, drawn about 0,0 with a radius of 50. */
export function drawPatch(face: PatchFace, id: string, rim: string): string {
  scope = id
  count = 0
  return volume() + patchAt(face, 0, 0, 48, rim)
}

/** A keepsake by itself. */
export function drawKeepsake(item: string): string {
  scope = `keepsake-${item}`
  count = 0
  const cloth: Cloth = ['var(--o)', 'var(--od)', 'var(--ol)']
  const sleeve = longSleeve(AVERAGE, cloth)
  const piece = item === 'jacket' ? jacket(AVERAGE) + sleeve + flip(sleeve) : item === 'beanie' ? beanie() : keepsake(item, AVERAGE)
  return `<g style="${colours(resolve({}))}">${volume()}${piece}</g>`
}
