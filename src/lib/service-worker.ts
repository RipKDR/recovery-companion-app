import { Capacitor } from '@capacitor/core'
import { useSyncExternalStore } from 'react'

let registered = false
let takingOver = false
let waiting = false
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

/** True once a newer version is downloaded and waiting for the member to take it. */
export const useUpdateWaiting = () => useSyncExternalStore(subscribe, () => waiting)

/** Asks the waiting version to take over; the page reloads when it does. It stays waiting while another window is open. */
export async function applyUpdate() {
  const registration = await navigator.serviceWorker.getRegistration()
  if (!registration?.waiting) return window.location.reload()
  takingOver = true
  registration.waiting.postMessage({ type: 'SKIP_WAITING_IF_ALONE' })
}

// An installed app can stay open for weeks and only looks for a new version when it loads, so look on the way back too.
function checkOnReturn() {
  let checked = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - checked < 60_000) return
    checked = Date.now()
    // Offline is the usual reason this fails; the next return tries again.
    void navigator.serviceWorker.getRegistration().then((registration) => registration?.update()).catch(() => {})
  })
}

// Watched on the registration itself, so a download that fails leaves us listening for the next one.
function watch(registration: ServiceWorkerRegistration) {
  // With no active worker it is the first install, not an update.
  const announce = () => {
    if (!registration.waiting || !registration.active) return
    waiting = true
    listeners.forEach((listener) => listener())
  }
  const follow = () => registration.installing?.addEventListener('statechange', announce)
  registration.addEventListener('updatefound', follow)
  follow()
  announce()
}

export function registerServiceWorker() {
  // Native builds ship their assets locally and dev has no /sw.js, so there is nothing to register.
  if (Capacitor.isNativePlatform() || !import.meta.env.PROD || !('serviceWorker' in navigator) || registered) return
  registered = true
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (takingOver) window.location.reload()
  })
  checkOnReturn()
  const register = async () => {
    const registration = await navigator.serviceWorker.register('/sw.js')
    watch(registration)
    // Navigation can start before activation and finish after clients.claim(). Keep the open page and its drafts.
    if (!navigator.serviceWorker.controller) {
      registration.active?.postMessage({ type: 'CLAIM_CLIENTS' })
      return
    }
    // A fresh window after the old ones closed: let a waiting update take over, unless another window is open.
    if (registration.waiting && registration.active) {
      takingOver = true
      registration.waiting.postMessage({ type: 'SKIP_WAITING_IF_ALONE' })
    }
  }
  const start = () => void register().catch((error) => console.error('Service worker registration failed:', error))
  // After the page has loaded, so the download of the shell does not compete with the first screen.
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
}

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>
}

declare global {
  interface Window {
    deferredPrompt?: InstallPrompt
  }
}

/** Captures the PWA install prompt so a page can show it later via window.deferredPrompt. */
export function captureInstallPrompt() {
  window.addEventListener('appinstalled', () => { delete window.deferredPrompt })
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    if ('prompt' in event && typeof event.prompt === 'function') window.deferredPrompt = event as InstallPrompt
  })
}