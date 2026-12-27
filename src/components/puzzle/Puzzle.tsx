import { useContext, useEffect, useRef, useState, type PointerEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Images, Undo2 } from 'lucide-react'
import { SupportDialog } from '@/components/emergency/support-dialog'
import { HumanSupport } from '@/components/emergency/HumanSupport'
import { CloseOnBack } from '@/components/ui/close-on-back'
import { useBackCloses } from '@/components/voices/useBackCloses'
import { haptics } from '@/lib/haptics'
import { isStill } from '@/lib/motion'
import { empty, fits, goal, place, play, restore, scenes, shapes, start, type Game } from './board'
import { Scene } from './Scene'
import './puzzle.css'

const easeOut = 'cubic-bezier(.23, 1, .32, 1)'

// Chrome counts a quick flick as a fling and swallows the next tap anywhere. React's own touch listeners cannot prevent it.
const noFling = (e: TouchEvent) => e.preventDefault()
const holdTouches = (tray: HTMLElement | null) => tray?.addEventListener('touchmove', noFling, { passive: false })

export default function Puzzle({ close }: { close: () => void }) {
  const [initial] = useState(() => {
    try { return restore(localStorage.getItem('rc-puzzle')) }
    catch { return null }
  })
  const [game, setGame] = useState(initial ?? start())
  const [unsaved, warn] = useState(!initial)
  const [hidden, setHidden] = useState(document.hidden)
  const talking = useContext(SupportDialog).active
  const remaining = useRef(20 * 60 * 1000)
  const [rest, offerRest] = useState(false)
  const [undo, setUndo] = useState<Game>()
  const [selected, select] = useState(-1)
  const [gallery, showGallery] = useState(false)
  const [message, announce] = useState('')
  const grid = useRef<HTMLDivElement>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const picture = useRef<HTMLDivElement>(null)
  const lifted = useRef<HTMLDivElement>(null)
  const dragged = useRef(false)
  const drag = useRef<{ id: number; x: number; y: number; box: DOMRect; at?: number }>(null)
  const { board, tray, count } = game
  const finished = count === goal
  const stuck = !finished && !tray.some(s => board.some((_, i) => fits(board, s, i)))

  const scene = scenes[game.scene]
  const pausing = rest && !finished && !stuck
  const following = (game.scene + 1) % scenes.length
  const active = !gallery && !finished && !hidden && !talking
  useEffect(() => {
    const visibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('resize', resetDrag)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('resize', resetDrag)
    }
  }, [])
  useEffect(() => {
    if (!active) {
      resetDrag()
      return
    }
    if (rest) return
    const since = performance.now()
    const timer = setTimeout(() => offerRest(true), remaining.current)
    return () => {
      clearTimeout(timer)
      remaining.current -= performance.now() - since
    }
  }, [active, rest])

  function back() {
    if (talking) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      return true
    }
    if (!gallery) return close()
    showGallery(false)
    return true
  }
  useBackCloses(true, back)

  function change(next: Game, message: string) {
    if (initial) {
      try {
        localStorage.setItem('rc-puzzle', JSON.stringify(next))
        warn(false)
      } catch { warn(true) }
    }
    setGame(next)
    select(-1)
    announce(message)
  }

  function drop(slot: number, at: number) {
    if (!active) return
    if (slot < 0) return announce('Pick a shape first.')
    const move = play(game, slot, at)
    if (!move) return announce('Try a different space.')
    setUndo(game)
    const part = Math.floor(count / 12)
    const coloured = Math.floor(move.next.count / 12) > part
    change(move.next, coloured ? `You coloured the ${scene.parts[part]}.` :
      move.full.length ? `${move.full.length} ${move.full.length === 1 ? 'line' : 'lines'} cleared` : 'Shape placed')
    if (move.full.length) haptics.success()
    else haptics.light()
    if (isStill()) return
    const cells = grid.current!.children
    const cleared = new Set(move.full.flat())
    for (const offset of shapes[tray[slot]].cells) {
      if (!cleared.has(at + offset)) cells[at + offset].animate([{ transform: 'scale(.8)' }, {}], { duration: 140, easing: easeOut })
    }
    // The clear runs outwards from the shape that made it.
    for (const i of cleared) {
      const away = Math.abs(i % 8 - at % 8) + Math.abs(Math.floor(i / 8) - Math.floor(at / 8))
      cells[i].animate([
        { backgroundColor: `var(--tone-${board[i] || slot + 1})` },
        { backgroundColor: '#ffe3a3', transform: 'scale(1.06)', offset: .3 },
        { backgroundColor: '#ffcf78', transform: 'scale(.3)', opacity: 0, offset: .8 },
        {},
      ], { duration: 280, delay: Math.min(away, 7) * 17, fill: 'backwards' })
    }
    if (coloured) picture.current?.animate([{}, { transform: 'scale(1.025)' }, {}], { duration: 450, easing: 'ease-in-out' })
  }

  function putDown() {
    lifted.current?.replaceChildren()
    document.querySelector('.pz-tray [data-lifted]')?.removeAttribute('data-lifted')
  }

  function resetDrag() {
    drag.current = null
    lifted.current?.getAnimations().forEach(a => a.cancel())
    putDown()
    ghost.current?.replaceChildren()
    grid.current?.querySelectorAll('[data-snap]').forEach(cell => cell.removeAttribute('data-snap'))
  }

  /** Let go where it cannot land: the shape glides back to its place in the tray. */
  function sendHome(button: HTMLElement) {
    const piece = lifted.current!
    const shape = piece.firstElementChild?.cloneNode(true)
    const from = piece.getBoundingClientRect()
    const to = button.firstElementChild!.getBoundingClientRect()
    resetDrag()
    if (!shape || isStill()) return
    piece.append(shape)
    button.setAttribute('data-lifted', '')
    piece.animate([
      { transform: `translate3d(${from.x}px, ${from.y}px, 0)` },
      { transform: `translate3d(${to.x}px, ${to.y}px, 0) scale(${to.width / from.width})` },
    ], { duration: 200, easing: easeOut }).onfinish = putDown
  }

  function preview(e: PointerEvent, slot: number) {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    if (d.at === undefined && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return
    const cells = shapes[tray[slot]].cells
    const size = d.box.width / 8
    const x = (e.clientX - d.box.left) / size
    const y = (e.clientY - 60 - d.box.top) / size
    const w = Math.max(...cells.map(i => i % 8)) + 1
    const h = Math.floor(Math.max(...cells) / 8) + 1
    const at = x < -.4 || x > 8.4 || y < -.4 || y > 8.4 ? -1 :
      Math.max(0, Math.min(8 - h, Math.round(y - h / 2))) * 8 + Math.max(0, Math.min(8 - w, Math.round(x - w / 2)))
    const piece = lifted.current!
    if (d.at === undefined) {
      const shape = e.currentTarget.firstElementChild!.cloneNode(true) as HTMLElement
      piece.style.setProperty('--cell', size + 'px')
      piece.append(shape)
      dragged.current = true
      select(-1)
      e.currentTarget.setAttribute('data-lifted', '')
      if (!isStill()) shape.animate([{ transform: 'scale(.75)' }, {}], { duration: 140, easing: easeOut })
      haptics.light()
    }
    piece.style.transform = `translate3d(${e.clientX - w * size / 2}px, ${e.clientY - 60 - h * size / 2}px, 0)`
    if (at === d.at) return
    d.at = at
    const overlay = ghost.current!
    grid.current!.querySelectorAll('[data-snap]').forEach(cell => cell.removeAttribute('data-snap'))
    const valid = at >= 0 && fits(board, tray[slot], at)
    overlay.hidden = !valid
    if (!valid) return
    if (!overlay.firstChild) overlay.append(e.currentTarget.firstElementChild!.cloneNode(true))
    overlay.style.transform = 'translate3d(' + at % 8 * 12.5 + '%, ' + Math.floor(at / 8) * 12.5 + '%, 0)'
    const nodes = grid.current!.children
    for (const line of place(board, tray[slot], at, slot + 1).full) {
      for (const i of line) nodes[i].setAttribute('data-snap', 'line')
    }
  }

  const hint = selected < 0 ? 'Drag or tap. Fill a row or column to clear it.' : 'Tap where the marked dot goes.'
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) back() }}>
      <Dialog.Portal>
        <Dialog.Content className="pz-shell" aria-describedby={undefined}>
          <CloseOnBack />
          <div className={gallery || finished ? 'pz-body pz-page' : 'pz-body'}>
            <div className="pz-bar">
              {!gallery && <button onClick={() => showGallery(true)}><Images size={18} /> Gallery</button>}
              <Dialog.Title className="font-serif text-xl">{gallery ? 'Gallery' : scene.name}</Dialog.Title>
              <HumanSupport testId="puzzle-talk" label="Talk" />
            </div>
            {unsaved && <p role="alert">Changes to this puzzle won’t be saved.</p>}
            {gallery ? (
              <>{scenes.map(({ name }, i) => (
                <figure key={name}>
                  <Scene scene={i} count={i < game.completed ? goal : i === game.scene ? count : 0} />
                  <figcaption>{name}{i >= game.completed && ', still to colour'}</figcaption>
                </figure>
              ))}
              <div className="pz-bar pz-foot"><button className="pz-done" onClick={back}>Back</button></div></>
            ) : <>
              {finished ? <>
                <div className="pz-card">
                  <Scene scene={game.scene} count={count} />
                  <p role="status">You coloured {scene.name}. It’s in your Gallery{unsaved ? ' for this game' : ''}.</p>
                </div>
                <button className="pz-next" onClick={() => {
                  setUndo(undefined)
                  change(start(following, game.completed), 'New picture')
                }}>
                  <span aria-hidden="true"><Scene scene={following} count={0} /></span>
                  <span className="pz-go">Colour {scenes[following].name}{following ? '' : ' again'}</span>
                </button>
              </> : <>
                <div ref={picture}><Scene scene={game.scene} count={count} /></div>
                <div className="pz-caption">
                  <div className="pz-meter" aria-hidden="true">{scene.parts.map((part, i) => <i key={part}><b style={{ width: `${Math.max(0, Math.min(1, count / 12 - i)) * 100}%` }} /></i>)}</div>
                  <span>{12 - count % 12} {count % 12 === 11 ? 'line' : 'lines'} to colour the {scene.parts[Math.floor(count / 12)]}</span>
                </div>
                <div className="pz-grid" ref={grid} onKeyDown={e => {
                  const i = Array.prototype.indexOf.call(e.currentTarget.children, e.target)
                  const offset = { ArrowDown: 8, ArrowUp: -8, ArrowRight: 1, ArrowLeft: -1 }[e.key]
                  if (offset) {
                    e.preventDefault()
                    const cell = e.currentTarget.children[i + offset]
                    if (cell instanceof HTMLButtonElement) cell.focus()
                  }
                }}>
                  {board.map((colour, i) => (
                    <button key={i} tabIndex={i === 0 ? 0 : -1} data-tone={colour} onClick={() => drop(selected, i)}
                      aria-label={`Row ${Math.floor(i / 8) + 1}, column ${i % 8 + 1}, ${colour ? 'filled' : 'empty'}`} />
                  ))}
                  <div ref={ghost} className="pz-ghost" aria-hidden="true" />
                </div>
                <p className="text-sm" role="status">{pausing ? `A good time to pause.${unsaved ? '' : ' Your picture is saved.'}` : stuck ? 'No space? Make room keeps your colours.' : /^(Try|You)/.test(message) ? message : hint}</p>
                <div className="pz-tray" ref={holdTouches}>
                  {tray.map((s, slot) => (
                    <button key={slot} disabled={s < 0} aria-label={s < 0 ? 'Placed' : shapes[s].name} aria-pressed={selected === slot}
                      onPointerDown={e => {
                        if (!e.isPrimary || e.button !== 0) return
                        resetDrag()
                        dragged.current = false
                        e.currentTarget.setPointerCapture(e.pointerId)
                        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, box: grid.current!.getBoundingClientRect() }
                      }}
                      onPointerMove={e => preview(e, slot)} onPointerCancel={resetDrag}
                      onPointerUp={e => {
                        if (drag.current?.id !== e.pointerId) return
                        preview(e, slot)
                        const at = drag.current.at
                        if (at === undefined) return resetDrag()
                        if (at < 0 || !fits(board, s, at)) sendHome(e.currentTarget)
                        else resetDrag()
                        if (at >= 0) drop(slot, at)
                      }}
                      onClick={e => {
                        // Letting go of a drag over the tray also clicks it. Enter and Space have no pointer (detail 0).
                        if (e.detail && dragged.current) return
                        select(slot)
                        if (e.detail === 0) (grid.current?.firstElementChild as HTMLButtonElement)?.focus()
                        announce('')
                      }}>
                      <span className="pz-piece">
                        {s >= 0 && shapes[s].cells.map(i => <i key={i} data-tone={slot + 1} style={{ gridArea: `${1 + Math.floor(i / 8)} / ${1 + i % 8}` }} />)}
                      </span>
                    </button>
                  ))}
                </div>
              </>}
              <div className="pz-bar pz-foot">
                {/* ponytail: replaying an undone line counts it twice. No scores or prizes, and taking colour back would feel worse. */}
                {!finished && <button disabled={!undo} onClick={() => { if (undo) change({ ...undo, count }, 'Move undone'); setUndo(undefined) }}><Undo2 size={18} />Undo</button>}
                {pausing ? <button onClick={() => { remaining.current = 20 * 60 * 1000; offerRest(false) }}>Keep going</button> : stuck && <button onClick={() => { setUndo(game); change({ ...game, board: empty }, 'Board cleared') }}>Make room</button>}
                <button className="pz-done" onClick={close}>Done</button>
              </div>
              <span className="sr-only" role="status">{message}</span>
            </>}
          </div>
          <div ref={lifted} className="pz-lifted" aria-hidden="true" />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
