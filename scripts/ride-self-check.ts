import assert from 'node:assert/strict'
import { board, clear, launch, step, tilt } from '../src/components/ride/course.ts'

assert.deepEqual(tilt(2, 1, { x: 0, y: 0 }, 0), { x: 0, y: 0 })
assert.equal(tilt(25, 0, { x: 0, y: 0 }, 90).x, 1)
assert.equal(tilt(0, 25, { x: 0, y: 0 }, 0).x, 1)
const upright = tilt(180, 85, { x: -80, y: 0 }, 90)
assert.ok(Math.abs(upright.x) < .01 && upright.y > .5 && upright.y < .6)
let count = 0
for (const time of [0, 179, 180, 200, 400, 599]) {
  for (let i = 0; i < 12; i++) {
    const course = board(i, time)
    if (time < 180) assert.equal(course.pit, 0)
    const ball = launch(course)
    const path = course.walls.flatMap(({ right, y }, index) => {
      const x = right === 320 ? 40 : 280
      const gap = 400 / (course.walls.length + 1)
      const offset = course.pit && index === 0 ? 13 : 0
      return [{ x, y: y + gap / 2 }, { x, y: y - gap / 2 + offset }]
    })
    path.push(course.goal)
    let hit = false
    for (const target of path) {
      for (let tick = 0; tick < 450 && !hit; tick++) {
        const x = target.x - ball.x
        const y = target.y - ball.y
        if (Math.hypot(x, y) < 6) break
        hit = step(ball, course, { x: x / 40, y: y / 40 })
        assert.ok(clear(course, ball))
      }
    }
    assert.ok(hit && ball.falls === 0 && ball.age < 30, JSON.stringify({ i, time, ball }))
    for (const wall of course.walls) {
      for (const side of [-1, 1]) {
        Object.assign(ball, { x: (wall.left + wall.right) / 2, y: wall.y + side * 23, vx: 0, vy: 0 })
        for (let n = 0; n < 240; n++) {
          step(ball, course, { x: 0, y: -side })
          assert.ok(clear(course, ball) && (ball.y - wall.y) * side >= 21 - 1e-6)
        }
      }
    }
    count++
  }
}
const course = board(3, 210)
const ball = launch(course)
Object.assign(ball, { x: 160, y: course.pit })
step(ball, course, { x: 0, y: 0 })
assert.equal(ball.falls, 1)
assert.equal(ball.x, course.start.x)
console.log('PASS', count, 'routes, wall impacts both ways, safe return and rotated tilt')
