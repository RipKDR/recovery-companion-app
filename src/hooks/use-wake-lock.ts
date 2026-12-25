import { useEffect } from 'react'

/** Keeps the screen awake while something needs watching, where the phone allows it. Taken again after the app was away. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let sentinel: WakeLockSentinel | null = null
    let over = false
    const take = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock
        .request('screen')
        .then((lock) => {
          if (over) void lock.release()
          else sentinel = lock
        })
        .catch(() => {
          // Battery saver or an unsupported browser: everything else still works.
        })
    }
    take()
    document.addEventListener('visibilitychange', take)
    return () => {
      over = true
      document.removeEventListener('visibilitychange', take)
      void sentinel?.release()
    }
  }, [active])
}
