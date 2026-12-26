import { Capacitor } from '@capacitor/core'
import { Workbox } from 'workbox-window'

let workbox: Workbox | null = null
let takingOver = false

// Registers /sw.js; calls onUpdateWaiting when a new worker is installed and waiting.
export function registerServiceWorker(onUpdateWaiting?: (worker: ServiceWorker) => void) {
  // Native builds ship their assets locally and dev has no /sw.js, so there is nothing to register.
  if (Capacitor.isNativePlatform() || !import.meta.env.PROD || !('serviceWorker' in navigator)) return
  if (!('__updateReloadBound' in window)) {
    ;(window as Window & { __updateReloadBound?: boolean }).__updateReloadBound = true
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (takingOver) window.location.reload()
    })
  }
  workbox = new Workbox('/sw.js')
  workbox.addEventListener('waiting', () => {
    console.log('New service worker waiting')
    if (onUpdateWaiting && workbox) {
      workbox.getSW().then((worker) => {
        if (worker) onUpdateWaiting(worker)
      })
    }
  })
  workbox.addEventListener('activated', (event) => {
    console.log(event.isUpdate ? 'Service worker updated successfully' : 'Service worker activated for first time')
  })
  workbox.register().then(async () => {
    // A fresh window after the old ones closed: let a waiting update take over, unless another window is open.
    const registration = await navigator.serviceWorker.getRegistration()
    if (registration?.waiting && !registration.active) return
    if (registration?.waiting) {
      takingOver = true
      registration.waiting.postMessage({ type: 'SKIP_WAITING_IF_ALONE' })
    }
  }).catch((error) => {
    console.error('Service worker registration failed:', error)
  })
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