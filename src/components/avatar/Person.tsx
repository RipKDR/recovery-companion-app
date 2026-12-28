import { memo, useEffect, useId, useMemo, useRef, type RefObject } from 'react'
import type { Look } from '@/store/types'
import { drawHead, drawKeepsake, drawPatch, drawPerson, drawStill, type PatchFace, type PersonOptions } from './art'
import './person.css'

const useDrawingId = () => `p${useId().replace(/\W/g, '')}`
const markup = (html: string) => ({ __html: html })

/** A little grain, so it reads as printed. Costs too much for a wall of small ones. */
const GRAIN =
  '<feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="5" result="n"/><feColorMatrix in="n" values=".8 0 0 0 .1 .8 0 0 0 .1 .8 0 0 0 .1 0 0 0 0 1" result="g"/>' +
  '<feComposite in="SourceGraphic" in2="g" operator="arithmetic" k1=".2" k2=".9" result="t"/><feComposite in="t" in2="SourceAlpha" operator="in" result="tex"/>'
/** The same, with a fine line around the whole shape, a soft shadow on whatever is behind it and a cool light catching
 *  the far edge. Not for a mouth or an eyelid, which would look drawn twice. */
const PRINT =
  `${GRAIN}<feMorphology in="SourceAlpha" operator="dilate" radius="1" result="o"/><feFlood flood-color="#120e0d"/><feComposite in2="o" operator="in" result="line"/><feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/><feOffset in="b" dx="4" dy="7" result="away"/><feFlood flood-color="#0d0710" flood-opacity=".34"/><feComposite in2="away" operator="in" result="cast"/><feOffset in="SourceAlpha" dx="-4" dy="1.5" result="shift"/><feComposite in="SourceAlpha" in2="shift" operator="out" result="side"/><feFlood flood-color="#a9cdf0" flood-opacity=".34"/><feComposite in2="side" operator="in" result="rim"/><feMerge><feMergeNode in="cast"/><feMergeNode in="line"/><feMergeNode in="tex"/><feMergeNode in="rim"/></feMerge>`
const filter = (id: string, steps: string) => `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">${steps}</filter>`

/** Above each of these the mouth opens one size wider. */
const OPENS_AT = [0.14, 0.4, 0.7]
/** A mouth changes this often at most, or speech reads as a flicker. */
const HOLD_MS = 70

interface PersonProps extends Omit<PersonOptions, 'id'> {
  look: Look
  /** The part of the drawing to show. */
  view: string
  className?: string
  /** Leave out when something beside it already says who it is. */
  label?: string
  /** Blinks, and talks while `playing`. Off for reduced motion. */
  moves: boolean
  playing?: boolean
  /** How loud their voice is right now, 0 to 1. Read each frame, so it is not state. */
  loudness?: () => number
}

/** Turns the head and opens the mouth as far as the voice is loud. Only transform and opacity change, so nothing is drawn again. */
function useTalking(root: RefObject<HTMLDivElement | null>, { moves, playing, loudness, view }: Pick<PersonProps, 'moves' | 'playing' | 'loudness' | 'view'>, drawn: unknown) {
  useEffect(() => {
    const figure = root.current
    if (!figure || !moves) return
    const turning = figure.querySelectorAll<HTMLElement>('[data-turns]')
    const mouths = figure.querySelectorAll<HTMLElement>('.person-mouth')
    const [x = 0, y = 0, width = 1, height = 1] = view.split(' ').map(Number)
    const pivot = `${((215 - x) / width) * 100}% ${((270 - y) / height) * 100}%`
    turning.forEach((layer) => { layer.style.transformOrigin = pivot })
    let shown = 0
    const open = (size: number) => {
      if (size === shown) return
      mouths.forEach((layer, i) => { layer.dataset.shown = String(i === size) })
      shown = size
    }

    let frame = 0
    let last = 0
    let changed = 0
    let phase = 0
    let loud = 0
    const step = (now: number) => {
      const dt = Math.min(64, now - (last || now))
      last = now
      const heard = loudness?.() ?? 0
      loud += (heard - loud) * (heard > loud ? 0.55 : 0.25)
      phase += dt / 1000
      if (now - changed > HOLD_MS) {
        const size = OPENS_AT.filter((at) => loud > at).length
        if (size !== shown) changed = now
        open(size)
      }
      const turn = `rotate(${(Math.sin(phase * 2.1) * loud * 1.8 - loud * 1.1).toFixed(2)}deg)`
      turning.forEach((layer) => { layer.style.transform = turn })
      frame = requestAnimationFrame(step)
    }
    const rest = () => {
      cancelAnimationFrame(frame)
      frame = 0
      last = 0
      open(0)
      turning.forEach((layer) => { layer.style.transform = '' })
    }
    // Scrolled away there is nobody to see it.
    const watcher = new IntersectionObserver(([entry]) => {
      const here = entry?.isIntersecting ?? true
      figure.dataset.away = String(!here)
      if (!here) rest()
      else if (playing && loudness && !frame) frame = requestAnimationFrame(step)
    })
    watcher.observe(figure)
    return () => {
      watcher.disconnect()
      rest()
    }
  }, [root, moves, playing, loudness, view, drawn])
}

/** Someone, drawn large: grain, a blink, and a mouth that follows their own voice. */
export function Person({ look, view, className = '', label, moves, playing = false, loudness, wearing, tags, patches, waving }: PersonProps) {
  const id = useDrawingId()
  const root = useRef<HTMLDivElement>(null)
  const key = JSON.stringify([look, wearing, tags, patches, waving])
  // Drawn from the words rather than the objects, which are new on every render.
  const layers = useMemo(() => {
    const [look, wearing, tags, patches, waving] = JSON.parse(key) as [Look, string[]?, string[]?, PatchFace[]?, boolean?]
    return drawPerson(look, { id, wearing: wearing ?? [], tags: tags ?? [], patches: patches ?? [], waving: waving ?? false })
  }, [id, key])
  useTalking(root, { moves, playing, loudness, view }, layers)

  const sheet = (drawing: string, print: 'print' | 'grain', first = false) => (
    <svg
      viewBox={view}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      dangerouslySetInnerHTML={markup(`${first ? filter(`${id}-print`, PRINT) + filter(`${id}-grain`, GRAIN) : ''}<g filter="url(#${id}-${print})">${drawing}</g>`)}
    />
  )
  return (
    <div
      ref={root}
      className={`person relative ${moves ? 'person-moves' : ''} ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-testid="person"
    >
      <div className="person-layer" data-turns>{sheet(layers.back, 'print', true)}</div>
      <div className="person-layer">{sheet(layers.body, 'print')}</div>
      <div className="person-layer" data-turns>{sheet(layers.head, 'print')}</div>
      {layers.mouths.map((mouth, size) => (
        <div key={size} className="person-layer person-mouth" data-turns data-shown={size === 0}>{sheet(mouth, 'grain')}</div>
      ))}
      <div className="person-layer person-lids" data-turns>{sheet(layers.lids, 'grain')}</div>
    </div>
  )
}

interface StillProps {
  look: Look
  view: string
  className?: string
}

/** Looks are put together afresh on each render, so what is in them is compared rather than the objects. */
const sameDrawing = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b)

/** Head only, for choosing between faces. */
export const HeadPicture = memo(function HeadPicture({ look, view, className = '' }: StillProps) {
  const id = useDrawingId()
  return <svg viewBox={view} className={`person ${className}`} aria-hidden="true" dangerouslySetInnerHTML={markup(drawHead(look, id))} />
}, sameDrawing)

/** The whole figure without movement or grain, for small pictures. */
export const StillPerson = memo(function StillPerson({ look, view, className = '', wearing }: StillProps & { wearing?: readonly string[] }) {
  const id = useDrawingId()
  return <svg viewBox={view} className={`person ${className}`} aria-hidden="true" data-testid="figure" dangerouslySetInnerHTML={markup(drawStill(look, { id, wearing }))} />
}, sameDrawing)

/** Someone's stitched badge. */
export const Patch = memo(function Patch({ face, rim, className = '' }: { face: PatchFace; rim: string; className?: string }) {
  const id = useDrawingId()
  return <svg viewBox="-51 -51 102 102" className={`person ${className}`} aria-hidden="true" data-testid="patch" dangerouslySetInnerHTML={markup(drawPatch(face, id, rim))} />
}, sameDrawing)

/** A keepsake by itself, for its row in the drawer. */
export function KeepsakePicture({ id, view, className = '' }: { id: string; view: string; className?: string }) {
  return <svg viewBox={view} className={`person ${className}`} aria-hidden="true" dangerouslySetInnerHTML={markup(drawKeepsake(id))} />
}
