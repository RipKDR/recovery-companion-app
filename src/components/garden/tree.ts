import { addDays, format } from 'date-fns'

/** The scene is drawn on a grid of square cells. */
export const SCENE = { width: 48, height: 52, ground: 40 } as const
export const LEAVES_IN_A_YEAR = 365

export interface Leaf {
  x: number
  y: number
  /** Which clean day it is, counting from 1. */
  day: number
  tone: 0 | 1 | 2 | 3
}
export interface Tree {
  leaves: Leaf[]
  wood: { x: number; y: number; width: number; height: number }[]
  /** One for every whole year. */
  blossoms: { x: number; y: number }[]
}

/** The same number every time for the same cell, so the tree never shuffles between visits. */
function grain(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

/** Where the canopy bunches out, as shares of its radius from the middle. */
const LOBES = [[0, 0], [-0.75, 0.25], [0.8, 0.2], [-0.35, -0.6], [0.45, -0.55]] as const

/** A leaf for every day clean. After the first year it holds the last year's leaves, and each year done is a blossom. */
export function growTree(days: number): Tree {
  const count = Math.min(Math.max(days, 0), LEAVES_IN_A_YEAR)
  const years = Math.floor(days / LEAVES_IN_A_YEAR)
  const share = count / LEAVES_IN_A_YEAR
  const radius = Math.sqrt(count / Math.PI) * 1.02
  const trunkHeight = Math.round(2 + 11 * share ** 0.55)
  const middle = SCENE.width / 2
  const centreY = SCENE.ground - trunkHeight - radius * 0.72

  const cells: { x: number; y: number; score: number }[] = []
  const reach = Math.ceil(radius * 1.9) + 1
  for (let y = Math.floor(centreY) - reach; y < SCENE.ground - Math.min(trunkHeight, 3) + 1; y++) {
    for (let x = middle - reach; x <= middle + reach; x++) {
      const dx = x + 0.5 - middle, dy = y + 0.5 - centreY
      const nearest = Math.min(...LOBES.map(([lx, ly]) => Math.hypot(dx - lx * radius, (dy - ly * radius) * 1.12) + (lx === 0 ? 0 : radius * 0.16)))
      cells.push({ x, y, score: nearest + grain(x, y) * (0.6 + radius * 0.14) })
    }
  }
  cells.sort((a, b) => a.score - b.score)
  const first = days - count
  const leaves = cells.slice(0, count).map(({ x, y }, index): Leaf => {
    // Lit from the upper left.
    const light = (y - centreY + (x - middle) * 0.6) / (radius + 1) + (grain(y, x) - 0.5) * 1.1
    return { x, y, day: first + index + 1, tone: light < -0.7 ? 0 : light < 0.05 ? 1 : light < 0.75 ? 2 : 3 }
  })

  const girth = days < 60 ? 1 : days < 240 ? 2 : Math.min(3 + Math.floor(years / 3), 5)
  const left = Math.round(middle - girth / 2)
  const top = Math.round(centreY)
  const wood = days < 1 ? [] : [{ x: left, y: top, width: girth, height: SCENE.ground - top }]
  if (girth > 1) {
    wood.push({ x: left - 1, y: SCENE.ground - 1, width: girth + 2, height: 1 })
    const arm = Math.round(radius * 0.6)
    for (let step = 1; step <= arm; step++) {
      wood.push({ x: left - step, y: SCENE.ground - trunkHeight + 1 - step, width: 1, height: 2 })
      wood.push({ x: left + girth - 1 + step, y: SCENE.ground - trunkHeight - step, width: 1, height: 2 })
    }
  }
  const inner = leaves.filter(({ y }) => y < centreY + radius * 0.6)
  const blossoms = Array.from({ length: Math.min(years, 40) }, (_, index) => inner[(41 + index * 67) % inner.length]).filter(Boolean)
  return { leaves, wood, blossoms }
}

/** The calendar day of a clean day: day 1 is the clean date itself. */
export const dateOfDay = (clean: Date, day: number): Date => addDays(clean, day - 1)
export const dayKey = (date: Date): string => format(date, 'yyyy-MM-dd')
