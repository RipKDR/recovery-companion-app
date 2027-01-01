/**
 * The one signature moment: a new colour spreading through the app from where it came, the ring or the member's
 * finger. It never holds anything up: a tap during the wave ends it and still lands.
 */
export interface Point {
  x: number
  y: number
}

const WAVE_MS = 900
const CONTROLS = 'button, a, input, select, textarea, label, summary, [role="button"], [role="switch"], [role="radio"]'

let running: ViewTransition | null = null

// Where the last touch was, for a chosen colour to spread from. A key press clears it: keys get a plain change. Heard
// on the window so it is still known for a tap that lands during a wave.
let finger: Point | null = null
// A finger already down can't be passed on once a wave starts, so its tap would be lost: no wave while any is.
const down = new Set<number>()
const touched = (event: PointerEvent) => {
  finger = { x: event.clientX, y: event.clientY }
  if (event.type === 'pointerdown') down.add(event.pointerId)
  else down.delete(event.pointerId)
}
window.addEventListener('pointerdown', touched, true)
window.addEventListener('pointerup', touched, true)
window.addEventListener('pointercancel', (event) => down.delete(event.pointerId), true)
// Left with a finger down, the app may never hear it lift. Not captured: only the window's own blur counts.
window.addEventListener('blur', () => down.clear())
document.addEventListener('visibilitychange', () => document.hidden && down.clear())
window.addEventListener('keydown', () => (finger = null), true)

export const lastFinger = () => finger

/** While a wave runs, the browser hands every tap to the picture of the page. End the wave and pass the tap on. */
function passOn(event: PointerEvent) {
  running?.skipTransition()
  if (event.target !== document.documentElement || event.button !== 0 || !event.isPrimary) return
  // Stopped here, or an open sheet would take it for a tap outside itself and close.
  event.stopPropagation()
  event.preventDefault()
  // Never replay a cancelled gesture or an old tap on whatever happens to be there now.
  const { clientX, clientY, pointerId } = event
  const tap = new AbortController()
  const cancel = () => tap.abort()
  const options = { capture: true, signal: tap.signal }
  const moved = (point: PointerEvent) => Math.hypot(point.clientX - clientX, point.clientY - clientY) > 10
  const drag = (point: PointerEvent) => {
    if (point.pointerId === pointerId && moved(point)) cancel()
  }
  window.addEventListener('pointermove', drag, options)
  for (const type of ['pointerdown', 'pointercancel', 'keydown', 'contextmenu', 'pagehide', 'scroll']) {
    window.addEventListener(type, cancel, options)
  }
  document.addEventListener('visibilitychange', cancel, options)
  window.addEventListener(
    'pointerup',
    (up) => {
      window.removeEventListener('pointermove', drag, true)
      if (up.pointerId !== pointerId || moved(up)) return cancel()
      // The browser may land its own click once the wave is gone, before or after this one. Whichever is first counts:
      // two would ring a number twice, or turn a switch on and off again.
      let landed = false
      const own = (click: MouseEvent) => {
        // A key's click has no detail, and one on the page itself reached nothing.
        if (!click.isTrusted || click.detail === 0 || click.target === document.documentElement) return
        if (landed) {
          click.stopImmediatePropagation()
          click.preventDefault()
        }
        landed = true
      }
      window.addEventListener('click', own, options)
      window.setTimeout(cancel, 500)
      const land = (tries: number) => {
        if (landed || tap.signal.aborted) return
        const under = document.elementFromPoint(up.clientX, up.clientY)
        // A busy phone can take a few frames to let go of the picture.
        if (under === document.documentElement && tries > 0) {
          requestAnimationFrame(() => land(tries - 1))
          return
        }
        const control = under?.closest<HTMLElement>(CONTROLS)
        if (!control) return
        landed = true
        control.focus({ preventScroll: true })
        control.click()
      }
      requestAnimationFrame(() => land(20))
    },
    { ...options, once: true },
  )
}

/** Makes `change` (which must update the page before it returns) as a wave from `from`, or a plain cut. */
export function wave(change: () => void, from: Point, reduce: boolean) {
  const root = document.documentElement
  if (reduce || document.hidden || down.size) {
    running?.skipTransition()
    change()
    return
  }
  if (typeof document.startViewTransition !== 'function') {
    // No view transitions: the colours ease across instead.
    root.dataset.fade = ''
    change()
    window.setTimeout(() => delete root.dataset.fade, 450)
    return
  }
  root.dataset.wave = ''
  const transition = document.startViewTransition(change)
  let spread: Animation | undefined
  running = transition
  window.addEventListener('pointerdown', passOn, true)
  transition.ready.then(
    () => {
      const radius = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y))
      spread = root.animate(
        { clipPath: [`circle(0px at ${from.x}px ${from.y}px)`, `circle(${radius}px at ${from.x}px ${from.y}px)`] },
        { duration: WAVE_MS, easing: 'cubic-bezier(.45, .05, .25, 1)', fill: 'both', pseudoElement: '::view-transition-new(root)' },
      )
    },
    // Skipped, by a tap or a newer wave. The change is made either way.
    () => {},
  )
  const done = () => {
    // It holds its end state on a pseudo-element the next wave will make again.
    spread?.cancel()
    if (running !== transition) return
    running = null
    delete root.dataset.wave
    window.removeEventListener('pointerdown', passOn, true)
  }
  transition.finished.then(done, done)
}

/** Where the keytags are on screen, or the top of the page when they aren't. */
export function ringOrigin(): Point {
  const ring = document.querySelector('[data-testid="keyring"]')?.getBoundingClientRect()
  const pocket = document.querySelector('[data-testid="pocket-tags"]')?.getBoundingClientRect()
  // Something just unlocked is where its own colour comes from.
  const unlocked = document.querySelector('[data-ink-origin]')?.getBoundingClientRect()
  const at = unlocked
    ? { x: unlocked.left + unlocked.width / 2, y: unlocked.top + unlocked.height / 2 }
    : ring
    ? { x: ring.left + ring.width / 2, y: ring.top + 90 }
    : pocket
      ? { x: pocket.left + pocket.width / 2, y: pocket.top + pocket.height / 2 }
      : { x: innerWidth / 2, y: 0 }
  return { x: at.x, y: Math.min(innerHeight, Math.max(0, at.y)) }
}
