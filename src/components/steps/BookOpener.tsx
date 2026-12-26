import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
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
const SHELF_ANGLE = 'rotateY(22deg)'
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

/** The book's way from the shelf, to rest in front of the reader, and on to the page it turns into. */
function flight(shelf: string, page = 'none'): Keyframe[] {
  return [
    { transform: shelf, easing: LIFT },
    { transform: 'none', offset: 0.45 },
    { transform: 'none', offset: 0.52, easing: LIFT },
    { transform: page, offset: 0.86 },
    { transform: page },
  ]
}

/** The reader's page as it stands: the question they are on, or else the contents. */
function landingPage() {
  // Until the shelf gives way, the reader waits below it and its page is not where it will end up.
  if (!document.querySelector('[data-testid=shelf][hidden]')) return null
  const reader = '[data-testid=book-reader]'
  return document.querySelector<HTMLElement>(`${reader} .rc-page[data-side=current], ${reader} [data-testid=book-contents] > .rc-paper`)
}

/** A still, nameless copy of a page, so nothing can find, focus or read the same thing twice. */
function stillCopy(page: HTMLElement) {
  const copy = page.cloneNode(true)
  if (!(copy instanceof HTMLElement)) return null
  for (const node of [copy, ...copy.querySelectorAll('*')]) {
    for (const name of ['id', 'data-testid', 'data-side', 'for']) node.removeAttribute(name)
  }
  const written = page.querySelectorAll('textarea')
  copy.querySelectorAll('textarea').forEach((field, index) => (field.value = written[index].value))
  copy.inert = true
  return copy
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
  const inside = useRef<HTMLElement | null>(null)
  const started = useRef(false)

  useLayoutEffect(() => {
    const play = (element: Element | null, frames: Keyframe[]) =>
      element ? [element.animate(frames, { duration: DURATION, fill: 'both' })] : []
    const shut = `translateZ(${(to.width * 0.13) / 2}px) rotateY(0deg)`
    const open = `translateZ(${(to.width * 0.13) / 2}px) rotateY(-158deg)`
    const shelf = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`
    timeline.current = [
      ...play(flyer.current, flight(shelf)),
      ...play(root.current, [{ opacity: 1 }, { opacity: 1, offset: 0.88 }, { opacity: 0 }]),
      ...play(backdrop.current, [{ opacity: 0 }, { opacity: 1, offset: 0.36 }, { opacity: 1, offset: 0.62 }, { opacity: 0, offset: 0.88 }, { opacity: 0 }]),
      ...play(body.current, [{ transform: SHELF_ANGLE, easing: LIFT }, { transform: FLAT, offset: 0.45 }, { transform: FLAT }]),
      ...play(leaf.current, [{ transform: shut }, { transform: shut, offset: 0.26, easing: SWING }, { transform: open, offset: 0.86 }, { transform: open }]),
      // The cover's shadow on the first page draws back towards the spine as the cover goes over.
      ...play(shade.current, [
        { opacity: 0.8, transform: 'scaleX(1)' },
        { opacity: 0.8, transform: 'scaleX(1)', offset: 0.26, easing: SWING },
        { opacity: 0, transform: 'scaleX(0.2)', offset: 0.86 },
        { opacity: 0, transform: 'scaleX(0.2)' },
      ]),
      // The back board stays under the pages for as long as the cover is swinging.
      ...Array.from(flyer.current?.querySelectorAll('.rc-back') ?? []).flatMap((back) =>
        play(back, [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0, offset: 0.88 }, { opacity: 0 }]),
      ),
      // The closed object's own edges give way to the leaves of the page inside, which would otherwise be doubled.
      ...Array.from(flyer.current?.querySelectorAll('.rc-top, .rc-edge') ?? []).flatMap((edge) =>
        play(edge, [{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0, offset: 0.62 }, { opacity: 0 }]),
      ),
    ]
    return () => {
      for (const animation of timeline.current) animation.cancel()
      started.current = false
      inside.current?.remove()
      inside.current = null
    }
  }, [from, to])

  /** Puts the page they will land on inside the book, and steers the book onto the real one. */
  const showInside = useCallback(() => {
    const block = page.current
    const real = landingPage()
    if (inside.current) return true
    if (!block || !real?.offsetWidth) return false
    const at = real.getBoundingClientRect()
    const copy = stillCopy(real)
    if (!copy) return false
    Object.assign(copy.style, {
      position: 'absolute', left: '0', top: '0', margin: '0', width: `${at.width}px`, height: `${at.height}px`,
      transform: `scale(${to.width / at.width})`, transformOrigin: '0 0',
    })
    block.prepend(copy)
    block.style.background = 'none'
    inside.current = copy
    const effect = timeline.current[0]?.effect
    const shelf = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width})`
    const onto = `translate(${at.left - to.left}px, ${at.top - to.top}px) scale(${at.width / to.width})`
    if (effect instanceof KeyframeEffect) effect.setKeyframes(flight(shelf, onto))
    return true
  }, [from, to])

  useEffect(() => {
    const lead = timeline.current[0]
    if (!lead) return
    // Mounted already open (the pages were reached another way): start from the far end.
    const fromEnd = closing && !started.current
    if (fromEnd) showInside()
    run(timeline.current, closing, fromEnd)
    started.current = true
    const now = Number(lead.currentTime ?? 0)
    let frame = 0
    const timer = window.setTimeout(() => {
      onSwap(!closing)
      // The reader is laid out a frame later, a step's questions sometimes a few after that. Once the book has set off
      // for the page it is too late to steer it without a jump.
      const look = () => {
        if (!showInside() && Number(lead.currentTime ?? 0) < DURATION * 0.52) frame = requestAnimationFrame(look)
      }
      if (!closing) frame = requestAnimationFrame(look)
    }, Math.max(0, closing ? now - SWAP : SWAP - now))
    lead.onfinish = () => onDone()
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
      lead.onfinish = null
    }
  }, [closing, onSwap, onDone, showInside])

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
