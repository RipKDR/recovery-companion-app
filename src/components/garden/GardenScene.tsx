import { memo, useMemo } from 'react'
import { PLOTS, type DayMark, type Visitor } from './garden'
import { VISITOR_SPRITES, plantFor, type Sprite } from './sprites'
import { SCENE, dateOfDay, dayKey, growTree } from './tree'

interface Sky {
  /** Top to bottom. */
  bands: readonly string[]
  leaves: readonly [string, string, string, string]
  grass: readonly [string, string]
  soil: readonly [string, string]
  hills: readonly [string, string]
  night: boolean
}

const DAY: Sky = {
  bands: ['#6fb4e0', '#84c1e6', '#9dcfea', '#b9deec', '#d6ecec'],
  leaves: ['#a5d867', '#6fb950', '#459447', '#2c703f'], grass: ['#7fb04f', '#5f9442'], soil: ['#8a6242', '#6f4c33'], hills: ['#8fbfb0', '#6fa58b'], night: false,
}
const DAWN: Sky = {
  bands: ['#6178b4', '#8f8ec2', '#c79fbd', '#f0b6a2', '#fbdcae'],
  leaves: ['#d3cf72', '#8fae56', '#5a8a4c', '#3b6644'], grass: ['#86a056', '#64844a'], soil: ['#84583f', '#684332'], hills: ['#b48da4', '#80829a'], night: false,
}
const DUSK: Sky = {
  bands: ['#33346a', '#5f4683', '#a4567f', '#e27c66', '#f7b56b'],
  leaves: ['#d7a655', '#839246', '#4d7443', '#30543f'], grass: ['#6d7f45', '#51683f'], soil: ['#70463a', '#55342f'], hills: ['#884a72', '#573f66'], night: false,
}
const NIGHT: Sky = {
  bands: ['#0c1230', '#111a3f', '#18244f', '#21305f', '#2d3f70'],
  leaves: ['#6fa58a', '#437d6c', '#2b5c56', '#1c4145'], grass: ['#2f5a4c', '#23463f'], soil: ['#3b3140', '#2d2634'], hills: ['#223158', '#1a2647'], night: true,
}

function skyAt(hour: number): Sky {
  if (hour >= 5 && hour < 8) return DAWN
  if (hour >= 8 && hour < 17) return DAY
  if (hour >= 17 && hour < 20) return DUSK
  return NIGHT
}

const MARKS: Record<DayMark, string> = { meeting: '#f7c93c', wrote: '#ff8c74' }
const BAND = [9, 8, 8, 7, 8]
const STARS = [[4, 4], [9, 11], [15, 3], [21, 8], [31, 5], [42, 13], [45, 4], [27, 14], [6, 19], [40, 21], [36, 10], [12, 24], [2, 13]] as const
/** Rounded hills behind the tree, as column heights. */
const hill = (x: number, phase: number, rise: number) => Math.round(rise + Math.sin(x / 7 + phase) * 1.6 + Math.sin(x / 3.3 + phase * 2) * 0.7)

export const Picture = memo(function Picture({ sprite, x = 0, y = 0 }: { sprite: Sprite; x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {sprite.rows.flatMap((row, dy) => [...row].map((letter, dx) => letter !== '.' && <rect key={`${dx}-${dy}`} x={dx} y={dy} width="1.03" height="1.03" fill={sprite.colours[letter]} />))}
    </g>
  )
})

/** A sprite on its own, sized by its box. */
export function SpriteIcon({ sprite, className }: { sprite: Sprite; className?: string }) {
  const width = Math.max(...sprite.rows.map((row) => row.length)), height = sprite.rows.length
  return <svg viewBox={`0 0 ${width} ${height}`} className={className} shapeRendering="crispEdges" aria-hidden="true"><Picture sprite={sprite} /></svg>
}

/** Stands behind today's tree: the same tree, smaller and further off. */
function StandingTree({ days, x }: { days: number; x: number }) {
  const tree = useMemo(() => growTree(days), [days])
  const scale = 0.42
  return (
    <g transform={`translate(${x - (SCENE.width / 2) * scale} ${SCENE.ground - SCENE.ground * scale - 0.4}) scale(${scale})`} opacity="0.8">
      {tree.wood.map((part) => <rect key={`${part.x}-${part.y}`} {...part} fill="#5b4a48" />)}
      {tree.leaves.map((leaf) => <rect key={leaf.day} x={leaf.x} y={leaf.y} width="1.1" height="1.1" fill={leaf.tone < 2 ? '#7d9a83' : '#5d7d70'} />)}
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
  /** Cut to the tree and its sky, for Home. */
  crop?: boolean
  className?: string
  /** The spot just planted: what is there comes up out of the ground. */
  grew?: number
  /** A visitor just tapped, with a count so a second tap hops again. */
  hopped?: { id: Visitor['id']; times: number }
}

/** The sky carried up behind a phone's status bar, so the scene and its title start below a notch. */
export function SkyStrip({ hour }: { hour: number }) {
  return <div aria-hidden="true" className="h-[env(safe-area-inset-top)]" style={{ backgroundColor: skyAt(hour).bands[0] }} />
}

/** The garden, at this hour. Drawn from the member's own record; nothing in it ever wilts. */
export const GardenScene = memo(function GardenScene({ days, clean, hour, marks, plots = {}, visitors = [], standing = [], picked, crop = false, className, grew, hopped }: GardenSceneProps) {
  const sky = skyAt(hour)
  const tree = useMemo(() => growTree(days), [days])
  const { width, height, ground } = SCENE
  const tops = BAND.map((_, index) => BAND.slice(0, index).reduce((sum, size) => sum + size, 0))
  // A small tree would be lost in a tall sky, so Home looks closer the younger it is.
  const viewHeight = crop ? 30 : height
  const viewY = crop ? Math.min(ground - viewHeight + 6, 14) : 0
  return (
    <svg viewBox={`0 ${viewY} ${width} ${viewHeight}`} preserveAspectRatio="xMidYMax slice" className={className} shapeRendering="crispEdges" aria-hidden="true" data-days={days}>
      {sky.bands.map((colour, index) => <rect key={colour} x="0" y={tops[index]} width={width} height={BAND[index] + 0.1} fill={colour} />)}
      {/* The edge between two bands, broken up the way old games did it. */}
      {sky.bands.slice(0, -1).map((colour, index) =>
        Array.from({ length: width / 2 }, (_, x) => <rect key={`${colour}-${x}`} x={x * 2 + (index % 2)} y={tops[index + 1]} width="1" height="1" fill={colour} />),
      )}
      {sky.night
        ? <>
            {STARS.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="0.6" height="0.6" fill="#e9edff" opacity={(x * y) % 3 === 0 ? 1 : 0.55} />)}
            <path d="M37 6h3v1h1v3h-1v1h-3v-1h2v-3h-2Z" fill="#f4eecf" />
          </>
        : <rect x={hour < 12 ? 6 : 38} y={hour < 8 || hour >= 17 ? 24 : 10} width="4" height="4" fill="#fff3c4" />}
      {Array.from({ length: width }, (_, x) => <rect key={`far-${x}`} x={x} y={ground - 3 - hill(x, 1, 3)} width="1.05" height="10" fill={sky.hills[0]} />)}
      {Array.from({ length: width }, (_, x) => <rect key={`near-${x}`} x={x} y={ground - 1 - hill(x, 4, 2)} width="1.05" height="8" fill={sky.hills[1]} />)}
      {standing.slice(-3).map((old, index) => <StandingTree key={old.id} days={old.days} x={[7, 41, 14][index]} />)}
      <rect x="0" y={ground} width={width} height="4" fill={sky.grass[0]} />
      {Array.from({ length: 24 }, (_, index) => <rect key={`blade-${index}`} x={(index * 7) % width} y={ground - ((index * 5) % 3 === 0 ? 1 : 0)} width="1" height="1" fill={sky.grass[index % 2]} />)}
      <rect x="0" y={ground + 3} width={width} height={height - ground} fill={sky.soil[0]} />
      {Array.from({ length: 40 }, (_, index) => <rect key={`soil-${index}`} x={(index * 13) % width} y={ground + 4 + ((index * 5) % 8)} width="2" height="1" fill={sky.soil[1]} />)}

      {tree.wood.map((part) => <rect key={`${part.x}-${part.y}`} {...part} fill={sky.night ? '#4b3f4a' : '#7b5638'} />)}
      {tree.leaves.map((leaf) => {
        const mark = clean && marks?.get(dayKey(dateOfDay(clean, leaf.day)))
        return <rect key={leaf.day} x={leaf.x} y={leaf.y} width="1.03" height="1.03" fill={mark ? MARKS[mark] : sky.leaves[leaf.tone]} />
      })}
      {tree.blossoms.map(({ x, y }, index) => (
        <g key={`blossom-${index}`} fill="#fff6f2">
          <rect x={x} y={y - 1} width="1" height="3" /><rect x={x - 1} y={y} width="3" height="1" /><rect x={x} y={y} width="1" height="1" fill="#f2b33d" />
        </g>
      ))}
      {tree.leaves.filter((leaf) => leaf.day === picked).map((leaf) => <rect key="picked" x={leaf.x - 0.25} y={leaf.y - 0.25} width="1.5" height="1.5" fill="none" stroke="#ffffff" strokeWidth="0.5" />)}

      {PLOTS.map((plot, index) => {
        const seed = plots[index]
        if (!seed) return null
        const plant = plantFor(seed)
        const across = Math.max(...plant.rows.map((row) => row.length))
        return <g key={seed} className={grew === index ? 'garden-grow' : undefined} style={{ filter: seed === '1y' && sky.night ? 'drop-shadow(0 0 1.2px #c9f59a)' : undefined }}><Picture sprite={plant} x={plot.x + Math.floor((6 - across) / 2)} y={plot.y - plant.rows.length} /></g>
      })}
      {visitors.map(({ id, spot }) => (
        <g key={hopped?.id === id ? `${id}-${hopped.times}` : id} className={hopped?.id === id ? 'garden-hop' : undefined}>
          <Picture sprite={VISITOR_SPRITES[id]} x={spot.x} y={spot.y - VISITOR_SPRITES[id].rows.length} />
        </g>
      ))}
    </svg>
  )
})
