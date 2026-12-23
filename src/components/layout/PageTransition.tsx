import type { ReactNode } from 'react'
import { useLocation } from 'wouter'
import { useReduceMotion } from '@/lib/motion'

/** Mount the destination immediately. An outgoing screen must never consume a new reminder. */
export function PageTransition({ children }: { children: ReactNode }) {
  const [route] = useLocation()
  const reduce = useReduceMotion()
  return <div key={route} className={reduce ? undefined : 'page-enter'}>{children}</div>
}
