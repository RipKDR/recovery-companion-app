import { useCallback, useEffect, useRef, useState } from 'react'
import { haptics } from '@/lib/haptics'

/** How long a removed item can be brought back. Paused while the undo button has focus or the pointer. */
const UNDO_MS = 8000

export interface DeferredRemoval {
  /** The id waiting on its undo: already gone from the screen, not yet from the store. */
  pending: string | null
  remove: (id: string) => void
  undo: () => void
  /** Pauses the countdown (pointer over the bar, focus on Undo) or lets it run again. */
  hold: (held: boolean) => void
}

/**
 * Removes something with an undo. The removal is held back until the undo window closes, the screen is left, or
 * something else is removed. If the app is killed in that window the item survives: the safe way round for anything
 * a member wrote down.
 */
export function useDeferredRemoval(commit: (id: string) => void): DeferredRemoval {
  const [pending, setPending] = useState<string | null>(null)
  const [held, setHeld] = useState(false)
  const pendingRef = useRef<string | null>(null)
  const commitRef = useRef(commit)

  useEffect(() => {
    commitRef.current = commit
  }, [commit])

  const flush = useCallback(() => {
    const id = pendingRef.current
    if (!id) return
    pendingRef.current = null
    commitRef.current(id)
  }, [])

  const remove = useCallback(
    (id: string) => {
      flush()
      pendingRef.current = id
      setPending(id)
      setHeld(false)
      haptics.medium()
    },
    [flush],
  )

  const undo = useCallback(() => {
    pendingRef.current = null
    setPending(null)
    setHeld(false)
    haptics.light()
  }, [])

  useEffect(() => {
    if (!pending || held) return
    const timer = setTimeout(() => {
      flush()
      setPending(null)
    }, UNDO_MS)
    return () => clearTimeout(timer)
  }, [pending, held, flush])

  useEffect(() => () => flush(), [flush])

  return { pending, remove, undo, hold: setHeld }
}
