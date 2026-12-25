import { useEffect, useState } from 'react'
import { useRecoveryStore } from '@/store'

const QUERY = '(prefers-reduced-motion: reduce)'

function systemReduces(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches
}

/** The strong ease-out used wherever something arrives or settles. */
export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'

/** For code outside React's render: the same answer as useReduceMotion, read off the page. */
export const isStill = (): boolean => systemReduces() || document.documentElement.hasAttribute('data-still')

/** Puts the answer on <html>, so CSS honours the in-app setting too. Mounted once, with the toasts. */
export function useStillAttribute(): void {
  const reduce = useReduceMotion()
  useEffect(() => {
    document.documentElement.toggleAttribute('data-still', reduce)
  }, [reduce])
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
