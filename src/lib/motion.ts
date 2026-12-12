import { useEffect, useState } from 'react'
import { useRecoveryStore } from '@/store'

const QUERY = '(prefers-reduced-motion: reduce)'

function systemReduces(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches
}

/** True when the phone asks for less motion, or the member turned motion down in Settings. Follows both live. */
export function useReduceMotion(): boolean {
  const inApp = useRecoveryStore((state) => state.settings.reducedMotion)
  const [system, setSystem] = useState(systemReduces)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia(QUERY)
    const update = () => setSystem(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  return inApp || system
}
