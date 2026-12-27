import { memo, useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import { CREATURES, PlantShape } from './art'
import { PLOTS, spotOf, type DayMark, type Visitor } from './garden'
import { BASE, SCENE, dateOfDay, dayKey, grain, grown, growTree, type Tree } from './tree'

/** One light for each time of day, taken from the phone's clock. */
interface Light {
  sky: readonly [string, string, string]
  /** The sun or the moon. */
  disc: { x: number; y: number; r: number; fill: string; glow: string }
  cloud: readonly [string, string]
  ridge: readonly [string, string]
  line: readonly [string, string]
  lawn: readonly [string, string]
  soil: readonly [string, string]
  /** Leaves from lit to shaded. */
  leaves: readonly [string, string, string, string]
  mass: string
  bark: readonly [string, string]
  rim: string
  fore: string
  /** Laid over plants and visitors so they sit in the same light. */
  wash: string
  night: boolean
}

const DAY: Light = {
  sky: ['#4f9fe0', '#9fd3f2', '#eaf7ee'], disc: { x: 318, y: 112, r: 21, fill: '#fff6c4', glow: '#ffe88a' }, cloud: ['#ffffff', '#d5ebf6'],
  ridge: ['#b4d3e4', '#96bfce'], line: ['#6fa39a', '#548a7d'], lawn: ['#a9d06c', '#5f9a45'], soil: ['#a7744c', '#6c4530'],
  leaves: ['#b3cc8e', '#86aa76', '#618c66', '#47725a'], mass: '#54805f', bark: ['#f0e6d4', '#b39b80'], rim: '#fff6c2', fore: '#487a40', wash: 'none', night: false,
}
const DAWN: Light = {
  sky: ['#6a77b8', '#d3a3c2', '#ffd9aa'], disc: { x: 62, y: 262, r: 22, fill: '#fff0cf', glow: '#ffc48a' }, cloud: ['#ffe1d2', '#d8a9c0'],
  ridge: ['#c6a6c2', '#a98cb0'], line: ['#77718f', '#5c5f7c'], lawn: ['#a3ad64', '#607c47'], soil: ['#95644b', '#5f3e33'],
  leaves: ['#d8d384', '#98af6a', '#63875b', '#44694f'], mass: '#4d6f52', bark: ['#f7dccd', '#a98380'], rim: '#ffd2a6', fore: '#35502f', wash: 'brightness(0.95) sepia(0.12)', night: false,
}
const DUSK: Light = {
  sky: ['#383a7c', '#b3608f', '#ffb267'], disc: { x: 334, y: 268, r: 24, fill: '#ffe2a8', glow: '#ff9d4d' }, cloud: ['#ffb38a', '#8d5388'],
  ridge: ['#a45f88', '#80507f'], line: ['#5c3f67', '#432f54'], lawn: ['#86803f', '#4a5a35'], soil: ['#7f4b3d', '#4a2b2d'],
  leaves: ['#e3ad57', '#8b8a45', '#53704a', '#345043'], mass: '#3b5541', bark: ['#f4bd95', '#7d5660'], rim: '#ff9f5a', fore: '#27361f', wash: 'brightness(0.9) sepia(0.2)', night: false,
}
const NIGHT: Light = {
  sky: ['#080d28', '#16224e', '#34477c'], disc: { x: 320, y: 100, r: 19, fill: '#f2f0d8', glow: '#8ea4ea' }, cloud: ['#2b3a6b', '#1c2752'],
  ridge: ['#283866', '#202d58'], line: ['#152447', '#101c39'], lawn: ['#2c5650', '#183630'], soil: ['#443647', '#271f30'],
  leaves: ['#8ebfa6', '#54907f', '#356b63', '#224e4f'], mass: '#24494b', bark: ['#a9abc4', '#565876'], rim: '#b9ccff', fore: '#0c201f', wash: 'brightness(0.86) saturate(0.85)', night: true,
}

export function lightAt(hour: number): Light {
  if (hour >= 5 && hour < 8) return DAWN
  if (hour >= 8 && hour < 17) return DAY
  if (hour >= 17 && hour < 20) return DUSK
  return NIGHT
}

/** The part of the scene a box shows, in scene units. */
export interface View { x: number; y: number; width: number; height: number }
export const WHOLE: View = { x: 0, y: 0, ...SCENE }

/** Home's cut: wide enough for the tree as it stands now, closer in while it is small. */
export function cropFor(days: number): View {
  const tall = 236 + 100 * Math.max(0, (growTree(days).scale - 0.55) / 0.45)
  return { x: BASE.x - tall * 0.8, y: BASE.y + 22 - tall, width: tall * 1.6, height: tall }
}

/** Where a box of the scene falls in the view, as percentages for an element laid over it. */
export const place = (view: View, x: number, y: number, width: number, height: number): CSSProperties => ({
  left: `${((x - view.x) / view.width) * 100}%`,
  top: `${((y - view.y) / view.height) * 100}%`,
  width: `${(width / view.width) * 100}%`,
  height: `${(height / view.height) * 100}%`,
})

const LEAF = 'M0 0C4.6 5 5.4 14 1 24C-3.8 16-4.4 6 0 0Z'
const petal = (x: number, y: number) => `M${x - 4} ${y}a4 4 0 1 0 8 0a4 4 0 1 0-8 0Z`
const BLOSSOM = [petal(0, -4.6), petal(4.4, -1.4), petal(2.7, 3.7), petal(-2.7, 3.7), petal(-4.4, -1.4)].join('')
const MARKS: Record<DayMark, string> = { meeting: '#ffc62e', wrote: '#ff7862' }

/** Meetings are golden blossom and written days coral, ringed dark so they read against any leaf in any light. */
const LeafShape = memo(function LeafShape({ x, y, angle, size, fill, edge, mark }: { x: number; y: number; angle: number; size: number; fill: string; edge?: string; mark?: DayMark }) {
  const spot = `translate(${x.toFixed(1)} ${y.toFixed(1)})`
  if (mark === 'meeting') {
    return (
      <g transform={`${spot} translate(0 ${(10 * size).toFixed(1)}) rotate(${angle.toFixed(0)}) scale(${(size * 0.74).toFixed(2)})`} data-mark="meeting">
        <path d={BLOSSOM} fill="none" stroke="#1f3d2b" strokeWidth="2.6" />
        <path d={BLOSSOM} fill={MARKS.meeting} />
        <circle r="2.8" fill="#9a5a10" />
      </g>
    )
  }
  return <path d={LEAF} transform={`${spot} rotate(${angle.toFixed(0)}) scale(${size.toFixed(2)})`} fill={mark ? MARKS.wrote : fill} stroke={mark ? '#1f3d2b' : edge} strokeWidth={mark || edge ? 1.4 : undefined} data-mark={mark} />
})

/** An uneven round, the same each time. */
function blob(x: number, y: number, r: number, seed: number) {
  const points = Array.from({ length: 11 }, (_, index) => {
    const turn = (index / 11) * Math.PI * 2
    const out = r * (0.82 + grain(seed, index) * 0.36)
    return [x + Math.cos(turn) * out, y + Math.sin(turn) * out * 0.76]
  })
  const mid = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`
  return `M${mid(points[10], points[0])}${points.map((point, index) => `Q${point[0].toFixed(1)} ${point[1].toFixed(1)} ${mid(point, points[(index + 1) % 11])}`).join('')}Z`
}

/** The trunk and the limbs out to each bunch that has started. It grows with the leaves. */
function Wood({ tree, light }: { tree: Tree; light: Light }) {
  const { scale } = tree
  const p = (x: number, y: number) => {
    const at = grown(x, y, scale)
    return `${at.x.toFixed(1)} ${at.y.toFixed(1)}`
  }
  const have = new Set(tree.leaves.map((leaf) => leaf.clump))
  const thick = 0.18 + 0.82 * scale ** 1.6
  // A trunk tapers, so it is drawn as a shape, half its width either side of its line.
  const t = (x: number, y: number, half: number) => p(x + (half * thick) / scale, y)
  const limbs: [number[], string, number][] = [
    [[5], 'Q198 262 196 214', 9], [[1, 3], 'Q176 236 130 190', 10], [[2, 4], 'Q214 226 266 182', 11],
    [[0, 6], 'Q206 220 198 150', 9], [[7], 'Q188 190 150 118', 6], [[6], 'Q214 168 242 116', 6],
    [[3], 'Q128 214 94 236', 5], [[4], 'Q262 214 306 232', 5],
  ]
  const from: Record<string, string> = { '7': p(197, 222), '6': p(203, 204), '3': p(152, 214), '4': p(236, 210) }
  return (
    <g>
      {scale < 0.6 && tree.leaves.length > 0 && <path d={`M${p(188, 394)}Q${p(194, 320)} ${p(196, 214)}`} fill="none" stroke={light.bark[1]} strokeWidth={1.6 + scale * 4} strokeLinecap="round" />}
      {limbs.map(([clumps, curve, width]) => {
        if (!clumps.some((clump) => have.has(clump))) return null
        const [, cx, cy, x, y] = /Q(\d+) (\d+) (\d+) (\d+)/.exec(curve)!
        const d = `M${from[clumps.join()] ?? p(194, 284)}Q${p(+cx, +cy)} ${p(+x, +y)}`
        return (
          <g key={curve} fill="none" strokeLinecap="round">
            <path d={d} stroke={light.bark[1]} strokeWidth={width * thick} />
            <path d={d} stroke={light.bark[0]} strokeWidth={width * thick * 0.45} transform={`translate(${-width * thick * 0.18} 0)`} />
          </g>
        )
      })}
      {tree.leaves.length > 0 && (
        <g>
          <path d={`M${t(188, 397, -32)}C${t(186, 392, -13)} ${t(180, 366, -13)} ${t(184, 340, -12)}C${t(188, 318, -11)} ${t(192, 302, -10)} ${t(193, 278, -9)}Q${t(194, 262, -7)} ${t(195, 252, -4)}L${t(197, 252, 5)}Q${t(196, 266, 9)} ${t(194, 284, 10)}C${t(191, 308, 10)} ${t(190, 330, 11)} ${t(191, 352, 12)}C${t(192, 376, 13)} ${t(190, 388, 16)} ${t(190, 397, 32)}Q${t(188, 389, 0)} ${t(188, 397, -32)}Z`} fill={light.bark[1]} />
          <path d={`M${t(188, 392, -20)}C${t(184, 386, -10)} ${t(180, 366, -10)} ${t(184, 340, -10)}C${t(188, 318, -9)} ${t(192, 300, -8)} ${t(193, 278, -7)}Q${t(194, 262, -5)} ${t(195, 253, -2)}L${t(196, 262, 0)}C${t(192, 300, 1)} ${t(184, 340, 1)} ${t(186, 366, 0)}Q${t(187, 384, -3)} ${t(188, 392, -20)}Z`} fill={light.bark[0]} />
          {/* Where the old bark has peeled away. */}
          {[[184, 356, 3, 11], [192, 318, -4, 9], [189, 290, 2, 8]].map(([x, y, off, long]) => {
            const at = grown(x, y, scale)
            return <ellipse key={y} cx={at.x + off * thick} cy={at.y} rx={3.2 * thick} ry={long * thick} fill={off > 0 ? light.bark[1] : light.bark[0]} opacity="0.55" />
          })}
        </g>
      )}
    </g>
  )
}

const SWAYS: readonly (readonly number[])[] = [[1, 3, 7], [2, 4, 6], [5, 0]]

const Layer = ({ view, className, style, children }: { view: View; className?: string; style?: CSSProperties; children: ReactNode }) => (
  <svg viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} preserveAspectRatio="none" className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${className ?? ''}`} style={style}>{children}</svg>
)

const STARS = Array.from({ length: 38 }, (_, index) => ({ x: grain(index, 1) * 390, y: 30 + grain(index, 2) * 230, r: 0.6 + grain(index, 3) * 1.1 }))
const CLOUD = 'M0 0c-2-9 8-16 17-12c3-13 24-17 31-5c11-6 24 1 22 10c10-1 15 5 12 9H5C1 2 0 1 0 0Z'
const tufts = (y: number, colour: string, seed: number, count: number, high: number) => Array.from({ length: count }, (_, index) => {
  const x = -90 + grain(seed, index) * 570, top = y + grain(index, seed) * 70
  return <path key={index} d={`M${x.toFixed(0)} ${top.toFixed(0)}q-2 ${-high} -6 ${-high - 2}M${x.toFixed(0)} ${top.toFixed(0)}q1 ${-high - 2} 1 ${-high - 5}M${x.toFixed(0)} ${top.toFixed(0)}q3 ${-high} 7 ${-high}`} fill="none" stroke={colour} strokeWidth="1.5" strokeLinecap="round" />
})

/** Sky, far ridge, treeline and bed. It only changes with the hour. */
const Land = memo(function Land({ view, hour, id }: { view: View; hour: number; id: string }) {
  const light = lightAt(hour)
  const { disc } = light
  return (
    <Layer view={view} className="will-change-transform">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="320" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={light.sky[0]} /><stop offset="0.62" stopColor={light.sky[1]} /><stop offset="1" stopColor={light.sky[2]} />
        </linearGradient>
        {/* The horizon leans to the colour of the member's milestone. */}
        <linearGradient id={`${id}-lean`} x1="0" y1="150" x2="0" y2="330" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: 'hsl(var(--primary))' }} stopOpacity="0" /><stop offset="1" style={{ stopColor: 'hsl(var(--primary))' }} stopOpacity="0.26" />
        </linearGradient>
        <radialGradient id={`${id}-glow`}><stop offset="0.2" stopColor={disc.glow} stopOpacity="0.85" /><stop offset="1" stopColor={disc.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-lawn`} x1="0" y1="330" x2="0" y2="500" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={light.lawn[0]} /><stop offset="1" stopColor={light.lawn[1]} /></linearGradient>
        <linearGradient id={`${id}-soil`} x1="0" y1="380" x2="0" y2="500" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={light.soil[0]} /><stop offset="1" stopColor={light.soil[1]} /></linearGradient>
      </defs>
      <rect x="-100" y="-100" width="590" height="460" fill={`url(#${id}-sky)`} />
      <rect x="-100" y="150" width="590" height="200" fill={`url(#${id}-lean)`} />
      {light.night && STARS.map(({ x, y, r }) => <circle key={x} cx={x} cy={y} r={r} fill="#eef1ff" opacity={r > 1.2 ? 0.95 : 0.55} />)}
      <circle cx={disc.x} cy={disc.y} r={disc.r * 3.2} fill={`url(#${id}-glow)`} />
      {light.night
        ? <><circle cx={disc.x} cy={disc.y} r={disc.r} fill={disc.fill} /><circle cx={disc.x - 6} cy={disc.y - 3} r="4" fill="#d9d8c2" /><circle cx={disc.x + 6} cy={disc.y + 6} r="2.6" fill="#d9d8c2" /></>
        : <circle cx={disc.x} cy={disc.y} r={disc.r} fill={disc.fill} />}
      {[[20, 154, 1, 1], [286, 194, 0.8, 0.85], [176, 70, 0.55, 0.7]].map(([x, y, scale, opacity]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
          <path d={CLOUD} fill={light.cloud[0]} opacity="0.72" />
        </g>
      ))}
      <path d="M-100 292C-60 270-30 262 8 270C40 244 66 250 96 270C132 286 160 262 196 268C228 250 262 240 296 262C326 252 360 244 392 262C424 254 456 262 490 272V360H-100Z" fill={light.ridge[0]} />
      <path d="M-100 306C-50 290-6 296 40 292C86 276 120 298 170 296C214 288 250 276 300 290C350 300 376 280 420 288C450 292 470 290 490 294V370H-100Z" fill={light.ridge[1]} />
      {/* The treeline: round crowns, packed. */}
      {Array.from({ length: 46 }, (_, index) => {
        const x = -96 + index * 13 + grain(index, 5) * 12, r = 5 + grain(index, 9) ** 2 * 17
        return <path key={index} d={blob(x, 326 - r * 0.62 + Math.sin(index / 4) * 5, r, index + 20)} fill={light.line[index % 2]} opacity="0.82" />
      })}
      <path d="M-100 326C40 316 130 336 210 328C300 318 380 330 490 322V520H-100Z" fill={`url(#${id}-lawn)`} />
      <path d="M-100 326C40 316 130 336 210 328C300 318 380 330 490 322" fill="none" stroke={light.rim} strokeWidth="1.5" opacity="0.45" />
      {tufts(344, light.lawn[1], 3, 16, 4)}
      {/* The bed, wider as it comes forward. */}
      <path d="M-20 404C60 372 330 372 410 404C440 440 440 480 430 520H-40C-50 480-50 440-20 404Z" fill={`url(#${id}-soil)`} />
      <path d="M-20 404C60 372 330 372 410 404" fill="none" stroke={light.rim} strokeWidth="2" opacity="0.35" />
      {Array.from({ length: 22 }, (_, index) => <ellipse key={index} cx={(grain(index, 31) * 440 - 25).toFixed(0)} cy={(396 + grain(index, 37) * 100).toFixed(0)} rx={1 + grain(index, 41) * 2.4} ry="1.2" fill={index % 3 ? light.soil[1] : light.rim} opacity={index % 3 ? 0.45 : 0.14} />)}
      {PLOTS.map((plot) => <ellipse key={`${plot.x}-${plot.y}`} cx={plot.x} cy={plot.y} rx={23 * plot.scale} ry={6 * plot.scale} fill="#1b0f08" opacity="0.2" />)}
    </Layer>
  )
})

/** Dark grasses framing the two near corners. */
function Fore({ view, colour, side }: { view: View; colour: string; side: 'left' | 'right' }) {
  const flip = side === 'right'
  return (
    <Layer view={view} className={`ambient-sway-grass ${flip ? 'ambient-late' : ''}`} style={{ transformOrigin: flip ? '100% 100%' : '0% 100%' }}>
      <g transform={flip ? 'translate(390 0) scale(-1 1)' : undefined} fill={colour}>
        {[[-6, -18, 36], [2, -8, 48], [8, 6, 30], [14, 16, 40], [20, 24, 22], [-2, 8, 56]].map(([x, lean, tall]) => (
          <path key={`${x}-${tall}`} d={`M${x - 5} 506Q${x - 2 + lean * 0.2} ${506 - tall * 0.7} ${x + lean} ${506 - tall}Q${x + 4 + lean * 0.3} ${506 - tall * 0.6} ${x + 6} 506Z`} />
        ))}
      </g>
    </Layer>
  )
}

/** A tree from an earlier clean date, smaller and further off, part of the treeline. */
function StandingTree({ days, x, colour }: { days: number; x: number; colour: readonly [string, string] }) {
  const tree = useMemo(() => growTree(days), [days])
  return (
    <g transform={`translate(${x} 336) scale(0.34) translate(${-BASE.x} ${-BASE.y})`}>
      <path d="M178 396Q192 300 196 214" fill="none" stroke={colour[1]} strokeWidth="14" strokeLinecap="round" />
      {tree.masses.map((mass) => <path key={mass.clump} d={blob(mass.x, mass.y, mass.r * 1.25, mass.clump)} fill={colour[mass.clump % 2]} />)}
    </g>
  )
}

interface GardenSceneProps {
  days: number
  clean: Date | null
  hour: number
  marks?: ReadonlyMap<string, DayMark>
  plots?: Readonly<Record<string, string>>
  visitors?: readonly Visitor[]
  standing?: readonly { id: string; days: number }[]
  /** The day being looked at, ringed in white. */
  picked?: number
  view?: View
  className?: string
  /** The spot just planted: what is there comes up out of the ground. */
  grew?: number
  /** A visitor just tapped, with a count so a second tap hops again. */
  hopped?: { id: Visitor['id']; times: number }
}

/** The sky carried up behind a phone's status bar, so the scene and its title start below a notch. */
export function SkyStrip({ hour }: { hour: number }) {
  return <div aria-hidden="true" className="h-[env(safe-area-inset-top)]" style={{ backgroundColor: lightAt(hour).sky[0] }} />
}

/**
 * The garden, at this hour. Drawn from the member's own record; nothing in it ever wilts. It is laid in flat layers so
 * that what moves is only slid about by the phone, never redrawn.
 */
export const GardenScene = memo(function GardenScene({ days, clean, hour, marks, plots = {}, visitors = [], standing = [], picked, view = WHOLE, className, grew, hopped }: GardenSceneProps) {
  const light = lightAt(hour)
  const tree = useMemo(() => growTree(days), [days])
  const root = useRef<HTMLDivElement>(null)
  // Gradient names are shared by the whole page, so each cut of the scene has its own.
  const id = `garden-${Math.round(view.width)}-${hour}`

  // Nothing moves off screen or with the app put away.
  useEffect(() => {
    const node = root.current
    if (!node) return
    let seen = true
    const sync = () => node.toggleAttribute('data-paused', !seen || document.hidden)
    const watcher = new IntersectionObserver(([entry]) => { seen = !!entry?.isIntersecting; sync() })
    watcher.observe(node)
    document.addEventListener('visibilitychange', sync)
    return () => {
      watcher.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  // The first few weeks' leaves are drawn big and ringed, so day one has something to see.
  const young = Math.max(0, 1 - tree.leaves.length / 40)
  const size = (0.62 + 0.38 * tree.scale) * (1 + young * 0.9)
  // The canopy is scaled as one piece, so growing redraws no leaf that is already out. Their own size moves in steps
  // for the same reason.
  const local = Math.exp(Math.round(Math.log(size / tree.scale) * 8) / 8)
  const canopy = `translate(${BASE.x * (1 - tree.scale)} ${BASE.y * (1 - tree.scale)}) scale(${tree.scale})`
  // Worked out once for each day: formatting a year of dates every frame makes the time-lapse stutter.
  const from = clean?.getTime()
  const dayMark = useMemo(() => {
    const found = new Map<number, DayMark | undefined>()
    return (day: number) => {
      if (from === undefined || !marks?.size) return undefined
      if (!found.has(day)) found.set(day, marks.get(dayKey(dateOfDay(new Date(from), day))))
      return found.get(day)
    }
  }, [from, marks])
  const ring = tree.leaves.find((leaf) => leaf.day === picked)

  return (
    <div ref={root} className={`garden-scene relative overflow-hidden ${className ?? ''}`} aria-hidden="true" data-days={days}>
      <Land view={view} hour={hour} id={id} />
      {/* Each layer is kept apart by the phone, so a change to the tree never repaints the land under it. */}
      <Layer view={view} className="will-change-transform">
        {standing.slice(-3).map((old, index) => <StandingTree key={old.id} days={old.days} x={[46, 346, 104][index]} colour={light.line} />)}
        <ellipse cx={BASE.x + 26 * tree.scale} cy={BASE.y + 2} rx={20 + 76 * tree.scale} ry={4 + 8 * tree.scale} fill="#0b1a12" opacity="0.22" />
        <Wood tree={tree} light={light} />
      </Layer>
      {SWAYS.map((clumps, layer) => {
        const origin = place(view, grown(195, 270, tree.scale).x, grown(195, 270, tree.scale).y, 0, 0)
        return (
          <Layer key={layer} view={view} className={`ambient-sway ambient-sway-${layer}`} style={{ transformOrigin: `${origin.left} ${origin.top}` }}>
            {/* Each bunch is a soft body, shaded underneath and lit from above, with the day's leaves hanging over it. */}
            {tree.masses.filter((mass) => clumps.includes(mass.clump)).map(({ clump, x, y, r }) => (
              <g key={clump}>
                <path d={blob(x + r * 0.08, y + r * 0.2, r, clump + 40)} fill={light.leaves[3]} opacity="0.9" />
                <path d={blob(x - r * 0.04, y - r * 0.02, r * 0.9, clump)} fill={light.mass} />
                <path d={blob(x - r * 0.2, y - r * 0.24, r * 0.56, clump + 80)} fill={light.leaves[1]} opacity="0.75" />
              </g>
            ))}
            <g transform={canopy}>
              {tree.leaves.filter((leaf) => clumps.includes(leaf.clump)).map((leaf) => (
                <LeafShape key={leaf.day} x={leaf.full.x} y={leaf.full.y} angle={leaf.angle} size={local} fill={light.leaves[leaf.tone]} edge={young > 0 ? light.leaves[3] : undefined} mark={dayMark(leaf.day)} />
              ))}
            </g>
            {tree.blossoms.filter((blossom) => clumps.includes(blossom.clump)).map(({ x, y }, index) => (
              <g key={index} transform={`translate(${x.toFixed(1)} ${(y + 8).toFixed(1)})`} data-testid="year-blossom">
                <path d={Array.from({ length: 16 }, (_, spoke) => `M0 0L${(Math.cos(spoke * 0.3927) * 10).toFixed(1)} ${(Math.sin(spoke * 0.3927) * 10).toFixed(1)}`).join('')} stroke="#fffdf4" strokeWidth="1.5" strokeLinecap="round" />
                <circle r="4" fill="#f2b33d" /><circle r="1.8" fill="#8a5a12" />
              </g>
            ))}
            {ring && clumps.includes(ring.clump) && <circle cx={ring.x} cy={ring.y + 9 * size} r="13" fill="none" stroke="#ffffff" strokeWidth="2.6" />}
          </Layer>
        )
      })}

      {PLOTS.map((plot, index) => {
        const seed = plots[index]
        if (!seed) return null
        const width = 64 * plot.scale, height = 78 * plot.scale
        const glow = seed === '1y' && light.night
        return (
          <div key={`${index}-${seed}`} className="pointer-events-none absolute" style={place(view, plot.x - width / 2, plot.y + 2 * plot.scale - height, width, height)}>
            {grew === index && <><span className="garden-seed absolute bottom-0 left-1/2 -ml-1 h-2.5 w-2 rounded-full bg-[#d8bb8f] opacity-0" />{[-1, 1].map((way) => <span key={way} className="garden-puff absolute bottom-0 left-1/2 -ml-2 size-4 rounded-full bg-[#e3c7a2] opacity-0" style={{ '--dx': `${way * 22}px` } as CSSProperties} />)}</>}
            <svg viewBox="-32 -76 64 78" className={`h-full w-full overflow-visible ${grew === index ? 'garden-grow' : 'ambient-sway-plant'}`} style={{ transformOrigin: '50% 100%', animationDelay: grew === index ? undefined : `${-index * 0.9}s`, filter: glow ? 'drop-shadow(0 0 7px #c9f59a)' : light.wash === 'none' ? undefined : light.wash }}>
              <ellipse cx="2" cy="0" rx="21" ry="4" fill="#160d08" opacity="0.28" />
              <PlantShape seed={seed} />
            </svg>
          </div>
        )
      })}
      {visitors.map((caller) => {
        const visitor = caller.id
        const spot = spotOf(caller, tree.scale)
        const { box: [wide, tall], art } = CREATURES[visitor]
        // The bee is small; the rest are as they were drawn.
        const shrink = visitor === 'bee' ? 0.7 : 1
        const width = wide * shrink, height = tall * shrink
        const hop = hopped?.id === visitor
        return (
          <div key={visitor} className={`pointer-events-none absolute ${visitor === 'bee' ? 'ambient-bee' : ''}`} style={place(view, spot.x - width / 2, spot.y - height, width, height)}>
            <svg key={hop ? hopped.times : 0} viewBox={`${-wide / 2} ${-tall} ${wide} ${tall}`} className={`h-full w-full overflow-visible ${hop ? 'garden-hop' : ''}`} style={{ filter: light.wash === 'none' ? undefined : light.wash }} data-creature={visitor}>
              {art}
            </svg>
          </div>
        )
      })}

      <Fore view={view} colour={light.fore} side="left" />
      <Fore view={view} colour={light.fore} side="right" />
      {light.night
        ? Array.from({ length: 7 }, (_, index) => <span key={index} className="ambient-firefly pointer-events-none absolute size-1.5 rounded-full bg-[#f7ee96] opacity-70 shadow-[0_0_8px_3px_rgba(247,238,150,0.55)]" style={{ left: `${8 + grain(index, 61) * 84}%`, top: `${48 + grain(index, 67) * 36}%`, animationDelay: `${-index * 1.7}s` }} />)
        : Array.from({ length: 3 }, (_, index) => <span key={index} className="ambient-petal pointer-events-none absolute h-1.5 w-2.5 rounded-[100%_0] bg-[#fff3d6] opacity-0" style={{ left: `${24 + index * 22}%`, top: `${30 + index * 7}%`, animationDelay: `${index * 3.6}s` }} />)}
    </div>
  )
})
