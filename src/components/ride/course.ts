export const STEP = 1 / 120
export const HOME = 600
export const RADIUS = 14

// Each shelf leaves a channel on alternate sides. Its signed length chooses the bank.
const courses = [
  [216, -221, 215], [-177, 236, -200], [202, -154, 226], [-224, 194, -151],
  [192, -217], [-173, 224], [160, -187], [-192, 146],
  [157, -170], [-140, 161], [129], [-115],
]

export function board(number: number, startTime: number) {
  const phase = Math.min(2, Math.floor(startTime / 200))
  const lengths = courses[phase * 4 + number % 4]
  const gap = 400 / (lengths.length + 1)
  const walls = lengths.map((length, i) => ({
    left: length > 0 ? 0 : 320 + length,
    right: length > 0 ? length : 320,
    y: 400 - gap * (i + 1),
  }))
  const start = { x: lengths[0] > 0 ? 52 : 268, y: 400 - gap / 2 }
  const goal = { x: lengths[lengths.length - 1] > 0 ? 55 : 265, y: gap / 2 }
  const crossing = 400 - gap * 1.5
  return {
    walls, start, goal, phase,
    slope: number % 3 === 1 ? Math.sign(lengths[0]) : 0,
    gate: number % 3 === 2 ? crossing : 0,
    // A bridge runs along the lower side of the deep water.
    pit: startTime >= 180 && phase < 2 && number % 3 !== 2 ? crossing - 24 : 0,
  }
}

export type BoardSpec = ReturnType<typeof board>
export type Point = { x: number; y: number }

export function launch(course: BoardSpec) {
  return { ...course.start, vx: course.start.x < 160 ? 86 : -86, vy: 0, safe: course.start, opening: 0, falls: 0, age: 0 }
}

export type Ball = ReturnType<typeof launch>

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))

export function clear(course: BoardSpec, p: Point) {
  return p.x >= RADIUS && p.x <= 320 - RADIUS && p.y >= RADIUS && p.y <= 400 - RADIUS &&
    course.walls.every(({ left, right, y }) => Math.hypot(p.x - clamp(p.x, left, right), p.y - y) >= RADIUS + 7 - 1e-6)
}

// Inputs are fractions of full tilt. At 120 Hz even full speed travels under two units per tick.
export function step(b: Ball, course: BoardSpec, input: Point) {
  b.age += STEP
  const ease = b.falls >= 2 || b.age > 45
  const speed = 218 - course.phase * 25
  const drift = Math.abs(b.y - course.start.y) < 24 && Math.abs(b.x - 160) < 56 ? course.slope * .25 : 0
  const x = input.x + drift
  const scale = speed / Math.max(1, Math.hypot(x, input.y))
  b.vx += (x * scale - b.vx) * .085
  b.vy += (input.y * scale - b.vy) * .085
  b.x = clamp(b.x + b.vx * STEP, RADIUS, 320 - RADIUS)
  b.y = clamp(b.y + b.vy * STEP, RADIUS, 400 - RADIUS)
  for (const wall of course.walls) {
    const dx = b.x - clamp(b.x, wall.left, wall.right)
    const dy = b.y - wall.y
    const distance = Math.hypot(dx, dy)
    if (distance >= RADIUS + 7) continue
    const nx = dx / distance
    const ny = dy / distance
    const into = Math.min(0, b.vx * nx + b.vy * ny)
    b.x += (RADIUS + 7 - distance) * nx
    b.y += (RADIUS + 7 - distance) * ny
    b.vx -= into * nx
    b.vy -= into * ny
  }
  if (course.gate && b.opening < 1 && Math.hypot(b.x - 160, b.y - course.gate) < 72) {
    b.opening = Math.min(1, b.opening + STEP * 2)
    if (b.opening < .85 && Math.abs(b.x - 160) < 18 && Math.abs(b.y - course.gate) < 55) {
      b.x = b.x < 160 ? 142 : 178
      b.vx = 0
    }
  }
  if (course.pit && !ease) {
    const distance = Math.hypot(b.x - 160, b.y - course.pit)
    if (distance < 19) {
      Object.assign(b, b.safe, { vx: 0, vy: 0 })
      b.falls++
    } else if (distance > 65) b.safe = { x: b.x, y: b.y }
  }
  return Math.hypot(b.x - course.goal.x, b.y - course.goal.y) < (ease ? 34 : 21)
}

export function tilt(beta: number, gamma: number, centre: Point, angle: number): Point {
  const axis = (degrees: number) => Math.sign(degrees) * clamp((Math.abs(degrees) - 2.5) / 22.5, 0, 1)
  // Around vertical the same hold has a second Euler representation, with beta shifted half a turn.
  if (Math.abs(gamma - centre.x) > 90) {
    gamma = Math.sign(centre.x) * 180 + gamma
    beta += 180
  }
  const x = axis(gamma - centre.x)
  const y = axis((beta - centre.y + 540) % 360 - 180)
  const radians = angle * Math.PI / 180
  return { x: x * Math.cos(radians) + y * Math.sin(radians), y: y * Math.cos(radians) - x * Math.sin(radians) }
}
