import { useEffect } from 'react'

/** Chrome's close signal, which Android's Back button and gesture send. Not in the DOM types yet. */
interface Watcher {
  onclose: (() => void) | null
  destroy: () => void
}

declare global {
  interface Window {
    CloseWatcher?: new () => Watcher
  }
}

/**
 * Inside a sheet or dialog: in the installed web app, system Back closes it instead of leaving the screen under it.
 * It answers as Escape, which only the top layer hears. The Android app does the same from lib/native.ts, and iOS has
 * no Back button.
 */
export function CloseOnBack() {
  useEffect(() => {
    const CloseWatcher = window.CloseWatcher
    if (!CloseWatcher) return
    let watcher: Watcher
    let again: ReturnType<typeof setTimeout>
    const watch = () => {
      watcher = new CloseWatcher()
      watcher.onclose = () => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        // A layer that stayed open still wants the next Back. One that closed takes this with it.
        again = setTimeout(watch)
      }
    }
    watch()
    return () => {
      clearTimeout(again)
      watcher.destroy()
    }
  }, [])
  return null
}
