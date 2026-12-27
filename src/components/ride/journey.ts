import { board, clear, launch, step, tilt, STEP, HOME, RADIUS, type Point } from './course'

export function begin(number = 0, startTime = 0, firstId = '') {
  const course = board(number, startTime)
  return { number, startTime, firstId, course, ball: launch(course) }
}

export type Journey = ReturnType<typeof begin>

export function resume() {
  try {
    const saved = JSON.parse(localStorage.getItem('rc-ride') ?? 'null')
    if (saved && Number.isSafeInteger(saved.number) && saved.number >= 0 &&
        typeof saved.firstId === 'string' && Number.isFinite(saved.startTime) && saved.startTime >= 0 &&
        saved.startTime < HOME && Number.isFinite(saved.age) && saved.age >= 0 &&
        Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
      const trip = begin(saved.number, saved.startTime, saved.firstId)
      if (clear(trip.course, saved)) {
        Object.assign(trip.ball, { x: saved.x, y: saved.y, age: saved.age, vx: 0, opening: saved.open ? 1 : 0, falls: [1, 2].includes(saved.falls) ? saved.falls : 0 })
        return trip
      }
    }
  } catch { /* A private tab may block storage. */ }
  return begin()
}

export function save(trip: Journey | null) {
  try {
    if (!trip) localStorage.removeItem('rc-ride')
    else {
      const { number, startTime, firstId, ball: { x, y, age, opening, falls } } = trip
      localStorage.setItem('rc-ride', JSON.stringify({ number, startTime, firstId, age, x, y, falls, open: opening >= .85 }))
    }
    return true
  } catch { return false }
}

export function play(trip: Journey, marble: HTMLElement, gate: SVGGElement | null, pit: SVGGElement | null,
  useTilt: boolean, noMotion: () => void, arrive: () => void, saveFailed: () => void) {
  const { ball, course } = trip
  const field = marble.parentElement!
  let centre: Point | undefined
  let anchor: Point | undefined
  let input = { x: 0, y: 0 }
  let pointer: number | undefined
  let frame = 0
  let previous = performance.now()
  let remainder = 0
  let wake: WakeLockSentinel | undefined
  let stopped = false
  let lastSave = ball.age
  let angle = 0
  const timeout = window.setTimeout(() => { if (useTilt && !centre) noMotion() }, 1600)

  function orient({ gamma, beta }: DeviceOrientationEvent) {
    if (gamma === null || beta === null || !Number.isFinite(gamma) || !Number.isFinite(beta)) return
    const rotation = screen.orientation?.angle ?? window.orientation ?? 0
    if (!centre || angle !== rotation) {
      angle = rotation
      centre = { x: gamma, y: beta }
    }
    input = tilt(beta, gamma, centre, angle)
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary) return
    field.setPointerCapture(e.pointerId)
    pointer = e.pointerId
    anchor = { x: e.clientX, y: e.clientY }
  }
  function move(e: PointerEvent) {
    if (!anchor || pointer !== e.pointerId) return
    input = { x: (e.clientX - anchor.x) / 38, y: (e.clientY - anchor.y) / 38 }
  }
  function release(e: PointerEvent) {
    if (pointer !== e.pointerId) return
    anchor = undefined
    input = { x: 0, y: 0 }
  }
  function key(e: KeyboardEvent) {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    const on = e.type === 'keydown' ? 1 : 0
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') input.y = e.key === 'ArrowUp' ? -on : on
    else input.x = e.key === 'ArrowLeft' ? -on : on
  }
  function draw() {
    if (pit) pit.style.display = ball.falls >= 2 || ball.age > 45 ? 'none' : ''
    marble.style.transform = `translate3d(${(ball.x - RADIUS) * 100 / 28}%,${(ball.y - RADIUS) * 100 / 28}%,0)`
  }
  function tick(now: number) {
    remainder += Math.max(0, Math.min(0.1, (now - previous) / 1000))
    previous = now
    const opening = ball.opening
    while (remainder >= STEP) {
      remainder -= STEP
      if (step(ball, course, input)) {
        draw()
        arrive()
        return
      }
    }
    draw()
    if (gate && opening !== ball.opening) gate.setAttribute('transform', `scale(1 ${1 - ball.opening})`)

    if (ball.age - lastSave >= 1) {
      if (!save(trip)) saveFailed()
      lastSave = ball.age
    }
    frame = requestAnimationFrame(tick)
  }
  draw()
  if (gate) gate.setAttribute('transform', `scale(1 ${1 - ball.opening})`)
  if (useTilt) window.addEventListener('deviceorientation', orient)
  else {
    field.addEventListener('pointerdown', down)
    field.addEventListener('pointermove', move)
    field.addEventListener('lostpointercapture', release)
  }
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', key)
  navigator.wakeLock?.request('screen').then(lock => {
    if (stopped) void lock.release()
    else wake = lock
  }).catch(() => {})
  frame = requestAnimationFrame(tick)
  return () => {
    stopped = true
    cancelAnimationFrame(frame)
    clearTimeout(timeout)
    void wake?.release()
    window.removeEventListener('deviceorientation', orient)
    window.removeEventListener('keydown', key)
    window.removeEventListener('keyup', key)
    field.removeEventListener('pointerdown', down)
    field.removeEventListener('pointermove', move)
    field.removeEventListener('lostpointercapture', release)
  }
}
