import { useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'wouter'
import { arrival, scrollToReturnTo } from './arrival'
import '@/motion.css'

/**
 * Mount the destination immediately. An outgoing screen must never consume a new reminder.
 * A tap on the bar is a plain cut, since it happens all day and the bar's mark already shows the move. Going deeper
 * comes in from the right, coming back from the left, and back puts the page where it was left.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const [route] = useLocation()
  const [view, setView] = useState({ route, from: 'cut' as ReturnType<typeof arrival> })
  if (view.route !== route) setView({ route, from: arrival() })

  useEffect(() => {
    const top = scrollToReturnTo()
    if (!top) return
    // The router scrolls a new page to the top in an effect that runs after this one.
    const frame = requestAnimationFrame(() => window.scrollTo(0, top))
    return () => cancelAnimationFrame(frame)
  }, [route])

  return (
    <div className="page-slides">
      <div key={route} className={view.from === 'cut' ? undefined : `page-${view.from}`} data-arrival={view.from}>
        {children}
      </div>
    </div>
  )
}
