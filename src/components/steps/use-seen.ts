import { useEffect, useState } from 'react'

function read() {
  const view = window.visualViewport
  if (!view) return { height: window.innerHeight, below: 0 }
  return { height: Math.round(view.height), below: Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop)) }
}

/**
 * The part of the screen that can be seen, and how much is covered under it. An open keyboard shrinks the page on
 * Android but only covers it on iOS, and this reads the same on both.
 */
export function useSeen() {
  const [seen, setSeen] = useState(read)
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const update = () => setSeen((now) => {
      const next = read()
      return next.height === now.height && next.below === now.below ? now : next
    })
    view.addEventListener('resize', update)
    view.addEventListener('scroll', update)
    return () => {
      view.removeEventListener('resize', update)
      view.removeEventListener('scroll', update)
    }
  }, [])
  return seen
}

/** Too little showing for anything but the writing: a keyboard is up, or the phone is on its side. */
export const SHORT = 480
