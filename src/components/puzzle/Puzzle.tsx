import { useContext, useEffect, useRef, useState, type PointerEvent } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Images, Undo2 } from 'lucide-react'
import { SupportDialog } from '@/components/emergency/support-dialog'
import { HumanSupport } from '@/components/emergency/HumanSupport'
import { CloseOnBack } from '@/components/ui/close-on-back'
import { useBackCloses } from '@/components/voices/useBackCloses'
import { haptics } from '@/lib/haptics'
import { empty, fits, goal, place, play, restore, scenes, shapes, start, type Game } from './board'
import { Scene } from './Scene'
import './puzzle.css'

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
  const drag = useRef<{ id: number; x: number; y: number; box: DOMRect; at?: number }>(null)
  const { board, tray, count } = game
  const finished = count === goal
  const stuck = !tray.some(s => board.some((_, i) => fits(board, s, i)))

  const scene = scenes[game.scene]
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
    change(move.next, move.full.length ? `${move.full.length} ${move.full.length === 1 ? 'line' : 'lines'} cleared` : 'Shape placed')
    if (move.full.length) {
      haptics.success()
      if (!document.documentElement.hasAttribute('data-still') && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (const line of move.full) for (const i of line) {
          grid.current?.children[i].animate([{ backgroundColor: '#ffcf78', transform: 'scale(.8)' }, {}], 260)
        }
      }
    }
  }

  function resetDrag() {
    drag.current = null
    ghost.current?.replaceChildren()
    grid.current?.querySelectorAll('[data-snap]').forEach(cell => cell.removeAttribute('data-snap'))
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
    if (at === d.at) return
    d.at = at
    const overlay = ghost.current!
    grid.current!.querySelectorAll('[data-snap]').forEach(cell => cell.removeAttribute('data-snap'))
    if (at < 0) {
      overlay.hidden = true
      return
    }
    if (!overlay.firstChild) overlay.append(e.currentTarget.firstElementChild!.cloneNode(true))
    overlay.hidden = false
    overlay.style.transform = 'translate3d(' + at % 8 * 12.5 + '%, ' + Math.floor(at / 8) * 12.5 + '%, 0)'
    const valid = fits(board, tray[slot], at)
    const nodes = grid.current!.children
    if (valid) for (const line of place(board, tray[slot], at, slot + 1).full) {
      for (const i of line) nodes[i].setAttribute('data-snap', 'line')
    }
    overlay.classList.toggle('pz-invalid', !valid)
  }

  const hint = selected < 0 ? 'Drag or tap. Fill a row or column to clear it.' : 'Tap where the marked dot goes.'
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) back() }}>
      <Dialog.Portal>
        <Dialog.Content className="pz-shell" aria-describedby={undefined}>
          <CloseOnBack />
          <div className={rest && active ? "pz-body pz-rest" : "pz-body"}>
            <div className="pz-bar">
              {gallery ? <button onClick={back}>Back</button> :
                <button onClick={() => showGallery(true)}><Images size={18} /> Gallery</button>}
              <Dialog.Title className="font-serif text-xl">{gallery ? 'Gallery' : scene.name}</Dialog.Title>
              <HumanSupport testId="puzzle-talk" label="Talk" />
            </div>
            {unsaved && <p role="alert">Changes to this puzzle won’t be saved.</p>}
            {gallery ? (
              game.completed ? scenes.slice(0, game.completed).map((picture, i) => (
                <figure key={picture.name}>
                  <Scene scene={i} count={goal} />
                  <figcaption>{picture.name}</figcaption>
                </figure>
              )) : <p>Your finished scenes will appear here.</p>
            ) : <>
              <Scene scene={game.scene} count={count} />
              {finished ? <>
                <p role="status">Picture complete. Saved in Gallery{unsaved ? ' for this game' : ''}.</p>
                <button className="pz-next" onClick={() => {
                  setUndo(undefined)
                  change(start((game.scene + 1) % scenes.length, game.completed), 'New picture')
                }}>{game.scene === scenes.length - 1 ? 'Play again' : 'Next'}</button>
              </> : <>
                <div className="pz-caption">
                  <div className="pz-meter" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} data-lit={i < count % 12} />)}</div>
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
                {rest ? <div className="pz-bar text-sm">
                  <span>A good time to pause.</span>
                  <button onClick={() => { remaining.current = 20 * 60 * 1000; offerRest(false) }}>Keep going</button>
                </div> : <p className="text-sm" role="status">{stuck ? 'No space? Make room or undo.' : message === 'Try a different space.' ? message : hint}</p>}
                <div className="pz-tray">
                  {tray.map((s, slot) => (
                    <button key={slot} disabled={s < 0} aria-label={s < 0 ? 'Placed' : shapes[s].name} aria-pressed={selected === slot}
                      onPointerDown={e => {
                        if (!e.isPrimary || e.button !== 0) return
                        e.currentTarget.setPointerCapture(e.pointerId)
                        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, box: grid.current!.getBoundingClientRect() }
                      }}
                      onPointerMove={e => preview(e, slot)} onPointerCancel={resetDrag}
                      onPointerUp={e => {
                        if (drag.current?.id !== e.pointerId) return
                        preview(e, slot)
                        const at = drag.current.at
                        resetDrag()
                        if (at !== undefined && at >= 0) drop(slot, at)
                      }}
                      onClick={e => {
                        if (e.detail && e.clientY < e.currentTarget.getBoundingClientRect().top) return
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
              <div className="pz-bar">
                {!finished && <button disabled={!undo} onClick={() => { if (undo) change(undo, 'Move undone'); setUndo(undefined) }}><Undo2 size={18} />Undo</button>}
                {stuck && <button onClick={() => { setUndo(game); change({ ...game, board: empty }, 'Board cleared') }}>Make room</button>}
                <button className="pz-done" onClick={close}>Done</button>
              </div>
              <span className="sr-only" role="status">{message}</span>
            </>}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
