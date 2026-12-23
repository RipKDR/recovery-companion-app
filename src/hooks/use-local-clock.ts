import { useEffect, useState } from 'react'

/** Align with wall-clock minutes, including after a suspended phone wakes. */
export function useLocalClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const refresh = () => {
      clearTimeout(timer)
      if (document.hidden) return
      setNow(new Date())
      timer = setTimeout(refresh, 60_000 - Date.now() % 60_000)
    }
    timer = setTimeout(refresh, 60_000 - Date.now() % 60_000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [])
  return now
}
