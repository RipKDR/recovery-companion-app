/**
 * How the member got to this page, and how far down they were on the ones behind it. Kept in memory only.
 * The listeners go on when the app loads, so they hear a move before React has swapped the page out.
 */
type Arrival = 'cut' | 'deeper' | 'back'

const TABS = ['/', '/meetings', '/garden', '/more']
const left = new Map<string, number>()
let trail: string[] = []
let here = typeof window === 'undefined' ? '/' : window.location.pathname
let came: Arrival = 'cut'
let top = 0
let fromBar = false

function moved(popped: boolean) {
  const to = window.location.pathname
  if (to === here) return
  left.set(here, window.scrollY)
  if (fromBar) {
    came = 'cut'
    trail = []
  } else if (popped || trail[trail.length - 1] === to) {
    came = 'back'
    trail.pop()
  } else {
    came = TABS.includes(to) && TABS.includes(here) ? 'cut' : 'deeper'
    trail.push(here)
  }
  top = came === 'back' ? left.get(to) ?? 0 : 0
  here = to
  fromBar = false
}

if (typeof window !== 'undefined') {
  // The browser's own restoring would race the router's scroll to the top.
  window.history.scrollRestoration = 'manual'
  window.addEventListener('popstate', () => moved(true))
  // wouter announces its own moves with these.
  window.addEventListener('pushState', () => moved(false))
  window.addEventListener('replaceState', () => moved(false))
}

/** The bar says so before it navigates. A tap on the tab already open moves nothing, so it is not remembered. */
export function arrivingByTab(path: string) {
  fromBar = path !== window.location.pathname
}
export const arrival = (): Arrival => came
export const scrollToReturnTo = (): number => top
