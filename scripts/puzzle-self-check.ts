import assert from 'node:assert/strict'
import { deal, empty, fits, goal, play, restore, solvable, start } from '../src/components/puzzle/board.ts'

assert.deepEqual(restore(JSON.stringify(start())), start())
for (const bad of [{ board: [1] }, { tray: [0, 99, 1] }, { turn: -1 }, { scene: 3 }, { count: 50 }]) {
  assert.throws(() => restore(JSON.stringify({ ...start(), ...bad })))
}
const cross = empty.map((_, i) => Number(i > 0 && (i < 8 || i % 8 === 0)))
assert.equal(play({ ...start(), board: cross, tray: [0, 1, 2] }, 0, 0)?.full.length, 2)
assert.equal(fits(empty, 1, 7), false)
assert.equal(fits(empty, 2, 56), false)
assert.equal(fits(cross, 3, 0), false)
const diagonal = empty.map((_, i) => Number(i % 9 !== 0))
// Only the pebble fits initially. Clearing both lines makes room for the pairs.
assert.deepEqual(deal(diagonal, 0), [1, 2, 0])
const mesh = empty.map((_, i) => (i + Math.floor(i / 8)) % 2)
assert.deepEqual(deal(mesh, 0), [0, 0, 0])
assert.ok(solvable(diagonal, deal(diagonal, 0)))

for (let scene = 0; scene < 3; scene++) {
  let game = start(scene, scene)
  let moves = 0
  let last = 0
  let rooms = 0
  const intervals = []
  while (game.count < goal) {
    assert.ok(++moves < 240)
    if (!game.tray.includes(-1)) assert.ok(solvable(game.board, game.tray))
    let best
    for (let slot = 0; slot < 3; slot++) {
      for (let i = 0; i < 64; i++) {
        const move = play(game, slot, i)
        if (move && (!best || move.full.length > best.full.length)) best = move
      }
    }
    if (!best) {
      game = { ...game, board: empty }
      rooms++
      continue
    }
    if (Math.floor(best.next.count / 12) > Math.floor(game.count / 12)) {
      intervals.push(moves - last)
      last = moves
    }
    game = best.next
  }
  assert.equal(game.completed, scene + 1)
  console.log('PASS scene', scene + 1, 'moves per part', intervals, 'make room', rooms)
}
