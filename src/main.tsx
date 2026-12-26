import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import '@fontsource-variable/newsreader/opsz.css'
import './index.css'
import App from './App.tsx'
import { FirstPeople } from '@/components/emergency/HumanSupport'
import { startMemberStore } from '@/store'
import { noteProblem } from '@/lib/problem-report'
import { captureInstallPrompt } from '@/lib/service-worker'
import { initNative } from '@/lib/native'
import { initTheme } from '@/lib/theme'
import { OFF_LIMITS, restorePaint } from '@/components/colour/ink'

// The static help list may stay open while the app is not yet mounted; load the member record there too.
if (!OFF_LIMITS.test(window.location.pathname)) startMemberStore()

window.addEventListener('error', () => noteProblem('App error'))
window.addEventListener('unhandledrejection', () => noteProblem('Background task failed'))
captureInstallPrompt()
initTheme()
restorePaint()
initNative()

// A member may already be reading or about to tap a number. Never replace the page under their finger.
const initial = document.querySelector<HTMLDetailsElement>('#first-contact')
const style = document.querySelector<HTMLLinkElement>('link[data-app-style]')
function mount() {
  if (initial?.open) return
  const restoreFocus = initial?.contains(document.activeElement)
  if (style) style.media = 'all'
  const root = createRoot(document.getElementById('root')!)
  flushSync(() => root.render(<App />))
  if (restoreFocus) document.querySelector<HTMLElement>('[data-testid="nav-emergency"]')?.focus({ preventScroll: true })
}

function ready() {
  if (initial?.open) {
    initial.dataset.ready = ''
    // Reserve space next to Close. Do not shift a call target as local contacts arrive.
    const slot = document.getElementById('first-people')
    const people = slot && !/^\/(sponsor|leave)\/?$/i.test(location.pathname) ? createRoot(slot) : null
    people?.render(<FirstPeople />)
    const onToggle = () => {
      if (initial.open) return
      initial.removeEventListener('toggle', onToggle)
      people?.unmount()
      mount()
    }
    initial.addEventListener('toggle', onToggle)
    initial.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') initial.open = false
    })
  } else {
    mount()
  }
}

// If the stylesheet is missing the standalone list stays usable rather than opening an unstyled app.
if (!style || style.sheet) ready()
else style.addEventListener('load', ready, { once: true })
