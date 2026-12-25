import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { flushSync } from 'react-dom'
import { haptics } from '@/lib/haptics'

/** How far round a turned leaf goes. Past here it is off the edge of the phone. */
const TURNED = -112
const DURATION = 300
const EASE = 'cubic-bezier(0.3, 0.7, 0.2, 1)'

const clamp = (value: number) => Math.min(Math.max(value, 0), 1)
const rotate = (turned: number) => `rotateY(${TURNED * turned}deg)`

interface Leaves {
  moving: HTMLDivElement
  under: HTMLDivElement
  shade: HTMLElement | null
  cast: HTMLElement | null
}

interface Drag {
  pointer: number
  x: number
  y: number
  at: number
  width: number
  /** 0 until the finger has shown which way it is going. */
  direction: -1 | 0 | 1
  progress: number
  lastX: number
  lastAt: number
  speed: number
}

/**
 * Turning leaves about the spine, by button, key or finger. Forward lifts the current page off; back lays the previous
 * one down on top. The DOM is moved directly, so a turn costs no rendering, and asking for another turn lands the one
 * in the air first.
 */
export function usePageTurn(initial: number, last: number, reduce: boolean) {
  const [page, setPage] = useState(initial)
  const pageRef = useRef(initial)
  const pages = useRef(new Map<number, HTMLDivElement>())
  const inFlight = useRef<(() => void) | null>(null)
  const drag = useRef<Drag | null>(null)

  const register = useCallback((number: number, element: HTMLDivElement | null) => {
    if (element) pages.current.set(number, element)
    else pages.current.delete(number)
  }, [])

  const show = useCallback((target: number) => {
    pageRef.current = target
    flushSync(() => setPage(target))
  }, [])

  const leaves = (direction: 1 | -1): Leaves | null => {
    const from = pageRef.current
    const moving = pages.current.get(direction > 0 ? from : from - 1)
    const under = pages.current.get(direction > 0 ? from + 1 : from)
    if (!moving || !under) return null
    return {
      moving,
      under,
      shade: moving.querySelector<HTMLElement>(':scope > .rc-turn-shade'),
      cast: under.querySelector<HTMLElement>(':scope > .rc-cast'),
    }
  }

  const clear = ({ moving, under, shade, cast }: Leaves) => {
    for (const leaf of [moving, under]) {
      leaf.style.transform = ''
      leaf.style.visibility = ''
    }
    if (shade) shade.style.opacity = ''
    if (cast) cast.style.opacity = ''
  }

  /** `progress` is how far through the turn, whichever way it goes. */
  const hold = (parts: Leaves, direction: 1 | -1, progress: number) => {
    const turned = direction > 0 ? progress : 1 - progress
    parts.moving.style.visibility = 'visible'
    parts.under.style.visibility = 'visible'
    parts.moving.style.transform = rotate(turned)
    if (parts.shade) parts.shade.style.opacity = String(turned * 0.9)
    if (parts.cast) parts.cast.style.opacity = String((1 - turned) * 0.55)
  }

  const settle = (parts: Leaves, direction: 1 | -1, from: number, to: 0 | 1) => {
    const start = direction > 0 ? from : 1 - from
    const end = direction > 0 ? to : 1 - to
    const options: KeyframeAnimationOptions = { duration: Math.max(130, DURATION * Math.abs(to - from)), easing: EASE, fill: 'forwards' }
    const target = pageRef.current + (to === 1 ? direction : 0)
    const moves = [
      parts.moving.animate([{ transform: rotate(start) }, { transform: rotate(end) }], options),
      ...(parts.shade ? [parts.shade.animate([{ opacity: start * 0.9 }, { opacity: end * 0.9 }], options)] : []),
      ...(parts.cast ? [parts.cast.animate([{ opacity: (1 - start) * 0.55 }, { opacity: (1 - end) * 0.55 }], options)] : []),
    ]
    const land = () => {
      if (inFlight.current !== land) return
      inFlight.current = null
      if (target !== pageRef.current) show(target)
      clear(parts)
      for (const move of moves) move.cancel()
    }
    inFlight.current = land
    moves[0].onfinish = land
  }

  /** The keyboard stays up only if the member was already writing: the focus moves to the page being turned to. */
  const carryFocus = (target: number) => {
    const active = document.activeElement
    if (!(active instanceof HTMLTextAreaElement)) return
    const leaf = pages.current.get(target)
    const field = leaf?.querySelector('textarea')
    if (!leaf || !field) return active.blur()
    leaf.inert = false
    leaf.style.visibility = 'visible'
    field.focus({ preventScroll: true })
    field.setSelectionRange(field.value.length, field.value.length)
  }

  const goTo = (target: number) => {
    inFlight.current?.()
    const from = pageRef.current
    if (target < 0 || target > last || target === from) return
    const neighbour = Math.abs(target - from) === 1
    if (neighbour) carryFocus(target)
    const direction = target > from ? 1 : -1
    const parts = neighbour && !reduce ? leaves(direction) : null
    if (!parts) {
      show(target)
      // Only now that the leaf is the current one: handing its visibility back earlier would hide it and drop the focus.
      const leaf = pages.current.get(target)
      if (leaf) leaf.style.visibility = ''
      return
    }
    hold(parts, direction, 0)
    settle(parts, direction, 0, 1)
  }

  /** One leaf on or back from wherever the book will be once the turn in the air has landed. */
  const turn = (by: 1 | -1) => {
    inFlight.current?.()
    goTo(pageRef.current + by)
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // A mouse selects words. Turning with one is what the buttons and arrow keys are for.
    if (event.pointerType === 'mouse' || !event.isPrimary || drag.current || !(event.target instanceof Element)) return
    if (event.target.closest('button, a, input')) return
    // Writing or choosing words is never a swipe.
    if (event.target instanceof HTMLTextAreaElement && document.activeElement === event.target) return
    if (window.getSelection()?.isCollapsed === false) return
    inFlight.current?.()
    drag.current = {
      pointer: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      at: event.timeStamp,
      width: event.currentTarget.clientWidth || 1,
      direction: 0,
      progress: 0,
      lastX: event.clientX,
      lastAt: event.timeStamp,
      speed: 0,
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const held = drag.current
    if (!held || event.pointerId !== held.pointer) return
    const across = event.clientX - held.x
    if (held.direction === 0) {
      const down = event.clientY - held.y
      if (Math.hypot(across, down) < 12) return
      const direction = across < 0 ? 1 : -1
      // Up and down is scrolling, a long press is selecting, and there is no page past either end.
      const sideways = Math.abs(across) > Math.abs(down) * 1.3 && event.timeStamp - held.at < 500
      if (!sideways || !leaves(direction)) {
        drag.current = null
        return
      }
      held.direction = direction
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    const parts = leaves(held.direction)
    if (!parts) return
    held.progress = clamp((-across * held.direction) / (held.width * 0.85))
    if (event.timeStamp > held.lastAt) held.speed = ((held.lastX - event.clientX) * held.direction) / (event.timeStamp - held.lastAt)
    held.lastX = event.clientX
    held.lastAt = event.timeStamp
    if (!reduce) hold(parts, held.direction, held.progress)
  }

  const release = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const held = drag.current
    if (!held || event.pointerId !== held.pointer) return
    drag.current = null
    if (held.direction === 0) return
    const parts = leaves(held.direction)
    if (!parts) return
    // A flick counts, but not one that had stopped before the finger lifted.
    const flicked = held.speed > 0.35 && event.timeStamp - held.lastAt < 80
    const turn = !cancelled && (held.progress > 0.35 || (flicked && held.progress > 0.04))
    if (turn) haptics.light()
    if (reduce) {
      if (turn) show(pageRef.current + held.direction)
      return
    }
    settle(parts, held.direction, held.progress, turn ? 1 : 0)
  }

  useEffect(() => () => {
    inFlight.current = null
  }, [])

  return {
    page,
    register,
    goTo,
    turn,
    swipe: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (event: PointerEvent<HTMLDivElement>) => release(event, false),
      onPointerCancel: (event: PointerEvent<HTMLDivElement>) => release(event, true),
    },
  }
}
