import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { BookCover } from '@/store/types'
import { BookObject } from './BookObject'
import { usePicture } from './picture'

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

const DURATION = 820
/** When the shelf gives way to the pages underneath. By now the backdrop hides the change. */
const SWAP = 330
const LIFT = 'cubic-bezier(0.32, 0.72, 0, 1)'
const SWING = 'cubic-bezier(0.55, 0, 0.2, 1)'
const SHELF_ANGLE = 'rotateX(-6deg) rotateY(22deg)'
const FLAT = 'rotateX(0deg) rotateY(0deg)'

/** Where the lifted book comes to rest: over the page it is about to become. */
function restingBox(): Box {
  const top = 88
  const room = window.innerHeight - top - 110
  const width = Math.max(140, Math.min(Math.min(window.innerWidth, 672) - 48, room / 1.38))
  return { left: (window.innerWidth - width) / 2, top, width, height: width * 1.38 }
}

/** Sends the whole timeline one way or the other from where it stands, or from its far end. */
function run(timeline: Animation[], backwards: boolean, fromEnd: boolean) {
  for (const animation of timeline) {
    if (fromEnd) animation.currentTime = DURATION
    animation.playbackRate = backwards ? -1 : 1
    animation.play()
  }
}

interface BookOpenerProps {
  cover: BookCover
  /** Where the book stands on the shelf. */
  from: Box
  /** True runs it back. Turning true part way through reverses from there. */
  closing: boolean
  onSwap: (showPages: boolean) => void
  onDone: () => void
}

/**
 * The book lifts off the shelf, the cover swings on its spine, and the first page settles into the screen. One
 * timeline, so closing is the same thing played backwards from wherever it had got to. A tap skips to the end.
 */
export function BookOpener({ cover, from, closing, onSwap, onDone }: BookOpenerProps) {
  const picture = usePicture(cover.pictureId)
  const [to] = useState(restingBox)
  const root = useRef<HTMLDivElement>(null)
  const backdrop = useRef<HTMLDivElement>(null)
  const flyer = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLSpanElement>(null)
  const leaf = useRef<HTMLSpanElement>(null)
  const page = useRef<HTMLSpanElement>(null)
  const shade = useRef<HTMLSpanElement>(null)
  const timeline = useRef<Animation[]>([])
  const started = useRef(false)

  useLayoutEffect(() => {
    const play = (element: Element | null, frames: Keyframe[]) =>
      element ? [element.animate(frames, { duration: DURATION, fill: 'both' })] : []
    const shut = `translateZ(${(to.width * 0.13) / 2}px) rotateY(0deg)`
    const open = `translateZ(${(to.width * 0.13) / 2}px) rotateY(-158deg)`
    const stretch = Math.max(1, (window.innerHeight - 100 - to.top) / to.height)
    const shelf = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`
    timeline.current = [
      ...play(root.current, [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]),
      ...play(backdrop.current, [{ opacity: 0 }, { opacity: 1, offset: 0.38 }, { opacity: 1, offset: 0.45 }, { opacity: 0, offset: 0.82 }, { opacity: 0 }]),
      ...play(flyer.current, [{ transform: shelf, easing: LIFT }, { transform: 'none', offset: 0.45 }, { transform: 'none' }]),
      ...play(body.current, [{ transform: SHELF_ANGLE, easing: LIFT }, { transform: FLAT, offset: 0.45 }, { transform: FLAT }]),
      ...play(leaf.current, [{ transform: shut }, { transform: shut, offset: 0.26, easing: SWING }, { transform: open, offset: 0.86 }, { transform: open }]),
      // The cover's shadow on the first page draws back towards the spine as the cover goes over.
      ...play(shade.current, [
        { opacity: 0.8, transform: 'scaleX(1)' },
        { opacity: 0.8, transform: 'scaleX(1)', offset: 0.26, easing: SWING },
        { opacity: 0, transform: 'scaleX(0.2)', offset: 0.86 },
        { opacity: 0, transform: 'scaleX(0.2)' },
      ]),
      // The back board carries the closed book, then clears the real landing page as the cover swings away.
      ...Array.from(flyer.current?.querySelectorAll('.rc-back') ?? []).flatMap((back) =>
        play(back, [{ opacity: 1 }, { opacity: 1, offset: 0.46 }, { opacity: 0, offset: 0.7 }, { opacity: 0 }]),
      ),
      // The page edges are only there while it is a closed object; laid flat they would be two stray lines.
      ...Array.from(flyer.current?.querySelectorAll('.rc-top, .rc-edge') ?? []).flatMap((edge) =>
        play(edge, [{ opacity: 1 }, { opacity: 1, offset: 0.4 }, { opacity: 0, offset: 0.55 }, { opacity: 0 }]),
      ),
      // The real landing page is underneath from the start. This block only carries its paper through the swing.
      ...play(page.current, [
        { transform: 'none', opacity: 1 },
        { transform: 'none', opacity: 1, offset: 0.46, easing: LIFT },
        { transform: `scaleY(${stretch})`, opacity: 0, offset: 0.7 },
        { transform: `scaleY(${stretch})`, opacity: 0 },
      ]),
    ]
    return () => {
      for (const animation of timeline.current) animation.cancel()
      started.current = false
    }
  }, [from, to])

  useEffect(() => {
    const lead = timeline.current[0]
    if (!lead) return
    // Mounted already open (the pages were reached another way): start from the far end.
    run(timeline.current, closing, closing && !started.current)
    started.current = true
    const now = Number(lead.currentTime ?? 0)
    const timer = window.setTimeout(() => onSwap(!closing), Math.max(0, closing ? now - SWAP : SWAP - now))
    lead.onfinish = () => onDone()
    return () => {
      window.clearTimeout(timer)
      lead.onfinish = null
    }
  }, [closing, onSwap, onDone])

  const skip = () => {
    onSwap(!closing)
    onDone()
  }

  return (
    <div ref={root} className="rc-opener" onClick={skip} data-testid="book-opener" data-closing={closing || undefined} aria-hidden="true">
      <div ref={backdrop} className="rc-opener-backdrop" />
      <div ref={flyer} className="rc-flyer" style={{ left: to.left, top: to.top, ['--w' as string]: `${to.width}px` }}>
        <BookObject cover={cover} picture={picture} bodyRef={body} coverRef={leaf} pageRef={page} shadeRef={shade} />
      </div>
    </div>
  )
}
