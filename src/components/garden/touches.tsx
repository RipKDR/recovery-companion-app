import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { isStill } from '@/lib/motion'
import { SCENE, growTree } from './tree'

/** The leaf already shown growing since the app opened. In memory only, so nothing new is kept on the phone. */
let grown = 0

/**
 * Today's leaf coming out, drawn over the scene so the picture itself is never repainted. It waits until the tree is on
 * screen with the app in front, and happens once.
 */
export function NewLeaf({ days, viewY = 0, viewHeight = SCENE.height }: { days: number; viewY?: number; viewHeight?: number }) {
  const leaf = useMemo(() => growTree(days).leaves.find((item) => item.day === days), [days])
  const [due] = useState(() => grown !== days && !isStill())
  const [seen, setSeen] = useState(false)
  const at = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const node = at.current
    if (!due || !node) return
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting || document.hidden) return
      grown = days
      setSeen(true)
      watcher.disconnect()
    }, { threshold: 1 })
    watcher.observe(node)
    return () => watcher.disconnect()
  }, [due, days])

  if (!due || !leaf) return null
  return (
    <span
      ref={at}
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{ left: `${(leaf.x / SCENE.width) * 100}%`, top: `${((leaf.y - viewY) / viewHeight) * 100}%`, width: `${100 / SCENE.width}%`, height: `${100 / viewHeight}%` }}
      data-testid="new-leaf"
    >
      {seen && <span className="garden-bud block h-full w-full bg-[#e8f7a8]" />}
    </span>
  )
}

export interface Touch {
  id: number
  x: number
  y: number
}

/** Where each speck drifts to, in pixels from the finger. */
const DRIFTS = [[-26, -30], [-9, -46], [12, -38], [28, -22], [3, -20]] as const

const drift = (x: number, y: number): CSSProperties & Record<'--dx' | '--dy', string> => ({ '--dx': `${x}px`, '--dy': `${y}px` })

/** A few specks lift off where the scene was touched: fireflies at night, seed fluff by day. */
export function Motes({ touch, night, onDone }: { touch: Touch; night: boolean; onDone: () => void }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute" style={{ left: touch.x, top: touch.y }} data-testid="garden-motes">
      {DRIFTS.map(([dx, dy], index) => (
        <span
          key={index}
          className={`garden-mote absolute -left-1 -top-1 size-2 opacity-0 ${night ? 'bg-[#f7e98a]' : 'bg-[#fff3c4]'}`}
          style={drift(dx, dy)}
          onAnimationEnd={index === 0 ? onDone : undefined}
        />
      ))}
    </span>
  )
}
