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

/** While a wave runs, the browser hands every tap to the picture of the page. End the wave and pass the tap on. */
function passOn(event: PointerEvent) {
  running?.skipTransition()
  if (event.target !== document.documentElement) return
  // Stopped here, or an open sheet would take it for a tap outside itself and close.
  event.stopPropagation()
  event.preventDefault()
  const { clientX, clientY } = event
  window.addEventListener(
    'pointerup',
    (up) => {
      if (Math.hypot(up.clientX - clientX, up.clientY - clientY) > 10) return
      requestAnimationFrame(() => {
        const control = document.elementFromPoint(up.clientX, up.clientY)?.closest<HTMLElement>(CONTROLS)
        control?.focus({ preventScroll: true })
        control?.click()
      })
    },
    { once: true, capture: true },
  )
}

/** Makes `change` (which must update the page before it returns) as a wave from `from`, or a plain cut. */
export function wave(change: () => void, from: Point, reduce: boolean) {
  const root = document.documentElement
  if (reduce || document.hidden) {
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
  running = transition
  window.addEventListener('pointerdown', passOn, true)
  transition.ready.then(
    () => {
      const radius = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y))
      root.animate(
        { clipPath: [`circle(0px at ${from.x}px ${from.y}px)`, `circle(${radius}px at ${from.x}px ${from.y}px)`] },
        { duration: WAVE_MS, easing: 'cubic-bezier(.45, .05, .25, 1)', fill: 'both', pseudoElement: '::view-transition-new(root)' },
      )
    },
    // Skipped, by a tap or a newer wave. The change is made either way.
    () => {},
  )
  const done = () => {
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
  const at = ring
    ? { x: ring.left + ring.width / 2, y: ring.top + 90 }
    : pocket
      ? { x: pocket.left + pocket.width / 2, y: pocket.top + pocket.height / 2 }
      : { x: innerWidth / 2, y: 0 }
  return { x: at.x, y: Math.min(innerHeight, Math.max(0, at.y)) }
}
