import { addDays, format } from 'date-fns'

/** The scene's own units: the picture is drawn 390 wide by 500 tall and scaled to the screen. */
export const SCENE = { width: 390, height: 500 } as const
export const LEAVES_IN_A_YEAR = 365
/** Where the trunk meets the ground. The whole tree grows out from here. */
export const BASE = { x: 188, y: 394 } as const

export interface Leaf {
  x: number
  y: number
  /** Which clean day it is, counting from 1. */
  day: number
  /** 0 catches the light, 3 is in shade. */
  tone: 0 | 1 | 2 | 3
  /** Degrees from hanging straight down. */
  angle: number
  clump: number
}
/** A leaf that is out: where it is now, and where it is on the full-grown tree, which never changes. */
export type LeafOnTree = Leaf & { full: { x: number; y: number } }
export interface Tree {
  leaves: LeafOnTree[]
  /** How big it has got, 1 at a year. */
  scale: number
  /** Soft masses behind the leaves, one for each clump that has any. */
  masses: { clump: number; x: number; y: number; r: number }[]
  /** One for every whole year. */
  blossoms: { x: number; y: number; clump: number }[]
}

/** The same number every time for the same input, so the tree never shuffles between visits. */
export function grain(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/** A full year's canopy: where each bunch sits, how big it is, and how many leaves are out before it starts. */
export const CLUMPS = [
  { x: 198, y: 145, r: 52, from: 34 },
  { x: 130, y: 182, r: 54, from: 8 },
  { x: 266, y: 174, r: 56, from: 18 },
  { x: 92, y: 236, r: 40, from: 76 },
  { x: 308, y: 232, r: 42, from: 124 },
  { x: 196, y: 214, r: 44, from: 0 },
  { x: 242, y: 112, r: 36, from: 236 },
  { x: 148, y: 110, r: 36, from: 180 },
] as const

/** Every leaf of a full year, in the order they come out: branch by branch, and none ever moves once it is there. */
const YEAR: readonly Omit<Leaf, 'day'>[] = (() => {
  const held = CLUMPS.map(() => 0)
  const total = CLUMPS.reduce((sum, { r }) => sum + r * r, 0)
  return Array.from({ length: LEAVES_IN_A_YEAR }, (_, index) => {
    const full = (at: number) => held[at] / (CLUMPS[at].r ** 2 / total)
    const clump = CLUMPS.reduce((best, { from }, at) => (from <= index && full(at) < full(best) ? at : best), 5)
    const { x, y, r } = CLUMPS[clump]
    const nth = held[clump]++
    const share = (CLUMPS[clump].r ** 2 / total) * LEAVES_IN_A_YEAR
    const out = r * Math.min(1.08, Math.sqrt((nth + 0.6) / share)) * (0.88 + grain(index, 3) * 0.24)
    const turn = nth * 2.39996 + grain(index, 7) * 0.7
    const dx = Math.cos(turn) * out, dy = Math.sin(turn) * out * 0.78
    // Lit from above and to the left.
    const shade = (dy / r) * 1.1 + (dx / r) * 0.5 + (grain(index, 11) - 0.5) * 0.9
    return {
      x: x + dx,
      y: y + dy - 8,
      clump,
      angle: (grain(index, 13) - 0.5) * 70 - (dx / r) * 22,
      tone: (shade < -0.55 ? 0 : shade < 0.05 ? 1 : shade < 0.6 ? 2 : 3) as Leaf['tone'],
    }
  })
})()

/** A sapling on day one, and only ever bigger. */
export const treeScale = (days: number): number => 0.3 + 0.7 * (Math.min(Math.max(days, 0), LEAVES_IN_A_YEAR) / LEAVES_IN_A_YEAR) ** 0.42

/** A point of the full-grown tree, at the size the tree is now. */
export const grown = (x: number, y: number, scale: number) => ({ x: BASE.x + (x - BASE.x) * scale, y: BASE.y + (y - BASE.y) * scale })

/** A leaf for every day clean. After the first year it holds the last year's leaves, and each year done is a blossom. */
export function growTree(days: number): Tree {
  const count = Math.min(Math.max(Math.floor(days), 0), LEAVES_IN_A_YEAR)
  const years = Math.floor(days / LEAVES_IN_A_YEAR)
  const scale = treeScale(days)
  const first = days - count
  const leaves = YEAR.slice(0, count).map((leaf, index): LeafOnTree => ({ ...leaf, ...grown(leaf.x, leaf.y, scale), day: first + index + 1, full: leaf }))
  const masses = CLUMPS.flatMap(({ x, y, r }, clump) => {
    const have = YEAR.slice(0, count).filter((leaf) => leaf.clump === clump).length
    if (have < 6) return []
    const share = have / YEAR.filter((leaf) => leaf.clump === clump).length
    return [{ clump, ...grown(x, y - 6, scale), r: r * scale * (0.45 + 0.4 * share) }]
  })
  const blossoms = Array.from({ length: Math.min(Math.max(years, 0), 40) }, (_, index) => {
    const leaf = leaves[(41 + index * 67) % leaves.length]
    return { x: leaf.x, y: leaf.y, clump: leaf.clump }
  })
  return { leaves, scale, masses, blossoms }
}

/** The leaf under a finger, if one is close. */
export function nearestLeaf(tree: Tree, x: number, y: number, reach = 16): Leaf | undefined {
  let best: Leaf | undefined
  let near = reach
  // A leaf hangs from its stem, so its middle is a little below it.
  for (const leaf of tree.leaves) {
    const far = Math.hypot(leaf.x - x, leaf.y + 8 - y)
    if (far < near) [best, near] = [leaf, far]
  }
  return best
}

/** The calendar day of a clean day: day 1 is the clean date itself. */
export const dateOfDay = (clean: Date, day: number): Date => addDays(clean, day - 1)
export const dayKey = (date: Date): string => format(date, 'yyyy-MM-dd')
