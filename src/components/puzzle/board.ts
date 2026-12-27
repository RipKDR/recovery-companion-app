export const scenes = [
  { name: 'Cape Otway', parts: ['sky', 'sea', 'lighthouse'] },
  { name: 'Red Centre', parts: ['sunset', 'ranges', 'desert oaks'] },
  { name: 'Ningaloo', parts: ['lagoon', 'reef', 'turtle'] },
]

export const shapes = [
  { name: 'Pebble', cells: [0] },
  { name: 'Pair across', cells: [0, 1] },
  { name: 'Pair down', cells: [0, 8] },
  { name: 'Corner', cells: [0, 8, 9] },
  { name: 'Shelf', cells: [0, 1, 9] },
  { name: 'Rail', cells: [0, 1, 2] },
  { name: 'Post', cells: [0, 8, 16] },
  { name: 'Window', cells: [0, 1, 8, 9] },
  { name: 'Cove', cells: [0, 2, 8, 9, 10] },
  { name: 'Steps', cells: [0, 8, 9, 17, 18] },
  { name: 'Bloom', cells: [0, 8, 9, 10, 16] },
]
export const goal = 36
const sequence = [[3, 5, 2], [7, 1, 4], [6, 3, 5], [8, 2, 0], [5, 4, 7], [9, 1, 6], [3, 2, 4], [10, 5, 0]]
export const empty = Array<number>(64).fill(0)
const range = Array.from({ length: 8 }, (_, i) => i)
const lines = [...range.map(y => range.map(x => y * 8 + x)), ...range.map(x => range.map(y => y * 8 + x))]

export function fits(board: number[], shape: number, at: number) {
  return shape >= 0 && shapes[shape].cells.every(i => at % 8 + i % 8 < 8 && board[at + i] === 0)
}

export function place(board: number[], shape: number, at: number, colour: number) {
  const next = board.slice()
  for (const offset of shapes[shape].cells) next[at + offset] = colour
  const full = lines.filter(line => line.every(i => next[i]))
  for (const line of full) for (const i of line) next[i] = 0
  return { board: next, full }
}

// A successful search is a witness. On a busy board prefer a smaller tray to a long search.
export function solvable(board: number[], tray: number[]) {
  let budget = 96
  function search(cells: number[], remaining: number[]): boolean {
    if (!remaining.length) return true
    if (--budget < 0) return false
    for (const shape of new Set(remaining)) {
      const rest = remaining.slice()
      rest.splice(rest.indexOf(shape), 1)
      for (let i = 0; i < 64; i++) {
        if (!fits(cells, shape, i)) continue
        if (search(place(cells, shape, i, 1).board, rest)) return true
        if (budget < 0) return false
      }
    }
    return false
  }
  return search(board, tray)
}

export function deal(board: number[], turn: number) {
  for (const tray of [sequence[turn % sequence.length], [1, 2, 0], [0, 0, 0]]) {
    if (solvable(board, tray)) return tray
  }
  throw Error('Board must have space after line clears')
}

export function start(scene = 0, completed = 0) {
  const turn = scene * 2
  return { scene, completed, turn, board: empty, tray: deal(empty, turn), count: 0 }
}

export type Game = ReturnType<typeof start>

export function play(game: Game, slot: number, at: number) {
  const shape = game.tray[slot]
  if (!fits(game.board, shape, at)) return
  const { board, full } = place(game.board, shape, at, slot + 1)
  const count = Math.min(goal, game.count + full.length)
  const tray = game.tray.slice()
  tray[slot] = -1
  const turn = game.turn + Number(tray.every(s => s < 0))
  return {
    full,
    next: { ...game, board, turn, count, tray: turn === game.turn ? tray : deal(board, turn),
      completed: count === goal ? Math.max(game.completed, game.scene + 1) : game.completed },
  }
}

export function restore(raw: string | null) {
  const total = scenes.length
  if (!raw) return start()
  const g = JSON.parse(raw)
  const between = (n: number, max: number, min = 0) => Number.isInteger(n) && n >= min && n <= max
  if (!g || !between(g.scene, total - 1) || !between(g.completed, total, g.scene) ||
    !between(g.count, goal) || (g.count === goal && g.completed <= g.scene) ||
    !between(g.turn, Number.MAX_SAFE_INTEGER - 1000) ||
    !Array.isArray(g.board) || g.board.length !== 64 || !g.board.every((n: number) => between(n, 3)) ||
    lines.some(line => line.every(i => g.board[i])) ||
    !Array.isArray(g.tray) || g.tray.length !== 3 || !g.tray.every((n: number) => between(n, shapes.length - 1, -1)) ||
    g.tray.every((s: number) => s < 0)) throw Error('Invalid puzzle')
  const { scene, completed, count, turn, board, tray } = g
  return { scene, completed, count, turn, board, tray } as Game
}
