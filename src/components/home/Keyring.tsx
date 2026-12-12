import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { haptics } from '@/lib/haptics'
import { keytagsFromIds, type KeytagSpec } from './keytags'

interface Pt {
  x: number
  y: number
  px: number
  py: number
}

interface Body {
  tag: KeytagSpec
  h: Pt // hole: slides on the ring
  t: Pt // tail: hangs under the hole
  pitch: number
}

interface Grab {
  body: Body | null // null: the press started on empty space or the ring
  id: number
  offX: number
  offY: number
  x: number
  y: number
  startX: number
  startY: number
  startAt: number
  moved: boolean
}

const W = 82 // tag width
const H = 140 // tag height
const HOLE_Y = 17 // hole centre from the top edge
const HOLE_R = 7.5
const LEN = H - HOLE_Y - 22 // hole to tail point
const RING_R = 27
const GRAVITY = 0.55
const DAMP = 0.988
const TAIL_GAP = 24
const HOLE_GAP = 6
const HEIGHT = 292

function point(x: number, y: number): Pt {
  return { x, y, px: x, py: y }
}

function makeAudio() {
  const Ctor = window.AudioContext
  return Ctor ? new Ctor() : null
}

/** A short struck-plastic-on-steel click: three inharmonic partials with fast decays. */
function clink(audio: AudioContext | null, pitch: number, strength: number) {
  if (!audio || audio.state === 'closed') return
  const t = audio.currentTime
  const vol = Math.min(0.16, 0.025 + strength * 0.012)
  for (const [mult, decay] of [
    [1, 0.22],
    [2.76, 0.12],
    [5.4, 0.06],
  ] as const) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.value = pitch * mult
    gain.gain.setValueAtTime(vol / mult, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + decay + 0.02)
  }
}

function tagPath(ctx: CanvasRenderingContext2D) {
  ctx.beginPath()
  ctx.roundRect(-W / 2, -HOLE_Y, W, H, [W / 2.6, W / 2.6, 16, 16])
  ctx.moveTo(HOLE_R, 0)
  ctx.arc(0, 0, HOLE_R, 0, Math.PI * 2)
}

function drawRing(ctx: CanvasRenderingContext2D, ax: number, ay: number) {
  ctx.lineCap = 'round'
  ctx.lineWidth = 6.5
  ctx.strokeStyle = '#2b2f34'
  ctx.beginPath()
  ctx.arc(ax, ay, RING_R, 0, Math.PI * 2)
  ctx.stroke()
  const steel = ctx.createLinearGradient(ax - RING_R, ay - RING_R, ax + RING_R, ay + RING_R)
  steel.addColorStop(0, '#f4f6f8')
  steel.addColorStop(0.45, '#a3aab2')
  steel.addColorStop(1, '#4d535a')
  ctx.lineWidth = 4.6
  ctx.strokeStyle = steel
  ctx.stroke()
  // second coil of the split ring
  ctx.lineWidth = 1.4
  ctx.strokeStyle = 'rgba(0,0,0,.45)'
  ctx.beginPath()
  ctx.arc(ax + 1.2, ay + 1.4, RING_R, Math.PI * 0.15, Math.PI * 1.35)
  ctx.stroke()
  ctx.lineWidth = 1.2
  ctx.strokeStyle = 'rgba(255,255,255,.75)'
  ctx.beginPath()
  ctx.arc(ax, ay, RING_R - 1, Math.PI * 1.1, Math.PI * 1.55)
  ctx.stroke()
}

function drawStrap(ctx: CanvasRenderingContext2D, ax: number, ay: number, dark: boolean) {
  const top = -12
  const bottom = ay - RING_R + 10
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,.35)'
  ctx.shadowBlur = 10
  ctx.shadowOffsetY = 4
  ctx.fillStyle = dark ? '#272b30' : '#2d3136'
  ctx.beginPath()
  ctx.roundRect(ax - 12, top, 24, bottom - top, [0, 0, 10, 10])
  ctx.fill()
  ctx.restore()
  ctx.setLineDash([3, 3])
  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgba(255,255,255,.16)'
  ctx.beginPath()
  ctx.moveTo(ax - 8, top)
  ctx.lineTo(ax - 8, bottom - 8)
  ctx.moveTo(ax + 8, top)
  ctx.lineTo(ax + 8, bottom - 8)
  ctx.stroke()
  ctx.setLineDash([])
  const clamp = ctx.createLinearGradient(ax - 13, 0, ax + 13, 0)
  clamp.addColorStop(0, '#5b6168')
  clamp.addColorStop(0.35, '#e7eaee')
  clamp.addColorStop(1, '#6b7178')
  ctx.fillStyle = clamp
  ctx.beginPath()
  ctx.roundRect(ax - 13, bottom - 34, 26, 12, 3)
  ctx.fill()
}

function drawTag(ctx: CanvasRenderingContext2D, b: Body, dpr: number, dark: boolean, tiltX: number, ax: number, ay: number) {
  const { h, t, tag } = b
  const theta = Math.atan2(t.x - h.x, t.y - h.y)
  const phi = -theta
  const cos = Math.cos(phi)
  const sin = Math.sin(phi)
  // world-fixed light from the upper left, expressed in tag space
  const lx = -0.45 * cos + -0.9 * sin
  const ly = 0.45 * sin + -0.9 * cos
  const cy = H / 2 - HOLE_Y

  if (tag.glow && dark) {
    const mx = h.x + Math.sin(theta) * cy
    const my = h.y + Math.cos(theta) * cy
    const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 120)
    halo.addColorStop(0, 'rgba(196,255,150,.28)')
    halo.addColorStop(1, 'rgba(196,255,150,0)')
    ctx.fillStyle = halo
    ctx.fillRect(mx - 120, my - 120, 240, 240)
  }

  ctx.save()
  ctx.translate(h.x, h.y)
  ctx.rotate(phi)

  tagPath(ctx)
  ctx.save()
  ctx.shadowColor = dark ? 'rgba(0,0,0,.55)' : 'rgba(20,22,24,.28)'
  ctx.shadowBlur = 16 * dpr
  ctx.shadowOffsetY = 9 * dpr
  ctx.fillStyle = tag.colour
  ctx.fill('evenodd')
  ctx.restore()

  const shade = ctx.createLinearGradient(lx * -90, cy + ly * -90, lx * 90, cy + ly * 90)
  shade.addColorStop(0, 'rgba(255,255,255,.34)')
  shade.addColorStop(0.42, 'rgba(255,255,255,0)')
  shade.addColorStop(1, 'rgba(0,0,0,.3)')
  ctx.fillStyle = shade
  ctx.fill('evenodd')

  const k = Math.min(0.9, Math.max(0.1, 0.5 + theta * 0.9 + tiltX * 0.35))
  const spec = ctx.createLinearGradient(-W / 2, -HOLE_Y, W / 2, H - HOLE_Y)
  spec.addColorStop(Math.max(0, k - 0.14), 'rgba(255,255,255,0)')
  spec.addColorStop(k, 'rgba(255,255,255,.26)')
  spec.addColorStop(Math.min(1, k + 0.14), 'rgba(255,255,255,0)')
  ctx.fillStyle = spec
  ctx.fill('evenodd')

  // bevel
  const bevel = ctx.createLinearGradient(lx * -70, cy + ly * -70, lx * 70, cy + ly * 70)
  bevel.addColorStop(0, 'rgba(255,255,255,.55)')
  bevel.addColorStop(1, 'rgba(0,0,0,.35)')
  ctx.lineWidth = 1.6
  ctx.strokeStyle = bevel
  ctx.beginPath()
  ctx.roundRect(-W / 2 + 1, -HOLE_Y + 1, W - 2, H - 2, [W / 2.6 - 1, W / 2.6 - 1, 15, 15])
  ctx.stroke()
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(0,0,0,.4)'
  ctx.beginPath()
  ctx.arc(0, 0, HOLE_R, 0, Math.PI * 2)
  ctx.stroke()

  // stamped figure and unit
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const big = tag.figure.length > 2 ? 30 : 46
  ctx.font = `800 ${big}px "Geist Variable", system-ui, sans-serif`
  ctx.letterSpacing = '-1.5px'
  const fy = 74
  ctx.fillStyle = 'rgba(255,255,255,.28)'
  ctx.fillText(tag.figure, 0, fy + 1)
  ctx.fillStyle = 'rgba(0,0,0,.35)'
  ctx.fillText(tag.figure, 0, fy - 1)
  ctx.fillStyle = tag.ink
  ctx.fillText(tag.figure, 0, fy)
  ctx.font = `600 9px "Geist Mono Variable", ui-monospace, monospace`
  ctx.letterSpacing = '1.8px'
  ctx.fillStyle = tag.ink
  ctx.fillText(tag.unit, 1, fy + 19)
  ctx.letterSpacing = '0px'
  ctx.restore()

  // the ring runs in front of the hole, so the tag reads as threaded
  ctx.save()
  ctx.beginPath()
  ctx.arc(h.x, h.y, HOLE_R + 4, 0, Math.PI * 2)
  ctx.clip()
  drawRing(ctx, ax, ay)
  ctx.restore()
}

interface KeyringProps {
  /** Comma-separated keytag ids, oldest first. */
  tagIds: string
  className?: string
}

/**
 * The member's keytags on a split ring, drawn on a canvas with Verlet physics: grab, swing and throw a tag, tap
 * the ring to jingle. Sound and haptics only follow a touch. Reduced motion shows the ring at rest.
 */
export function Keyring({ tagIds, className }: KeyringProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const jingleRef = useRef<() => void>(() => {})
  const [reduce] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const tags = keytagsFromIds(tagIds)
    let width = canvas.clientWidth || 360
    let dpr = Math.min(2, window.devicePixelRatio || 1)
    let ax = width / 2
    const ay = 76
    let audio: AudioContext | null = null
    let grab: Grab | null = null
    let frame = 0
    let running = false
    let still = 0
    let lastClink = 0
    let lastBuzz = 0
    let quiet = true // no sound or haptics until the member touches the ring
    let tiltX = 0
    let last = 0
    let acc = 0
    const timers: number[] = []

    const bodies: Body[] = tags.map((tag, i) => {
      const spread = (i - (tags.length - 1) / 2) * 0.12
      const hx = ax + Math.sin(spread) * RING_R
      const hy = ay + Math.cos(spread) * RING_R
      return { tag, h: point(hx, hy), t: point(hx + spread * 40, hy + LEN), pitch: 2300 + ((i * 7) % 9) * 140 }
    })

    const resize = () => {
      const next = canvas.clientWidth || 360
      const shift = next / 2 - ax
      width = next
      dpr = Math.min(2, window.devicePixelRatio || 1)
      ax = width / 2
      for (const b of bodies) for (const p of [b.h, b.t]) {
        p.x += shift
        p.px += shift
      }
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(HEIGHT * dpr)
      draw()
    }

    const ring = () => {
      for (const b of bodies) {
        const dx = b.h.x - ax
        const dy = b.h.y - ay
        const d = Math.hypot(dx, dy) || 1
        b.h.x = ax + (dx / d) * RING_R
        b.h.y = ay + (dy / d) * RING_R
      }
    }

    const step = () => {
      for (const b of bodies) {
        for (const p of [b.h, b.t]) {
          if (grab?.body === b && p === b.t) {
            p.px = p.x
            p.py = p.y
            p.x = grab.x + grab.offX
            p.y = grab.y + grab.offY
            continue
          }
          const vx = (p.x - p.px) * DAMP
          const vy = (p.y - p.py) * DAMP
          p.px = p.x
          p.py = p.y
          p.x += vx
          p.y += vy + GRAVITY
        }
      }
      for (let it = 0; it < 4; it++) {
        ring()
        for (const b of bodies) {
          const dx = b.t.x - b.h.x
          const dy = b.t.y - b.h.y
          const d = Math.hypot(dx, dy) || 1
          const diff = (d - LEN) / d
          const held = grab?.body === b
          const hw = held ? 1 : 0.3
          b.h.x += dx * diff * hw
          b.h.y += dy * diff * hw
          if (!held) {
            b.t.x -= dx * diff * 0.7
            b.t.y -= dy * diff * 0.7
          }
        }
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i]
            const c = bodies[j]
            if (!a || !c) continue
            separate(a.h, c.h, HOLE_GAP, null, null)
            separate(a.t, c.t, TAIL_GAP, a, c)
          }
        }
      }
      ring()
    }

    const separate = (p: Pt, q: Pt, gap: number, a: Body | null, c: Body | null) => {
      const dx = q.x - p.x
      const dy = q.y - p.y
      const d = Math.hypot(dx, dy)
      if (d >= gap || d === 0) return
      const nx = dx / d
      const ny = dy / d
      const push = (gap - d) / 2
      if (a && c) {
        const rel = (p.x - p.px - (q.x - q.px)) * nx + (p.y - p.py - (q.y - q.py)) * ny
        if (rel > 1.6) knock(a, c, rel)
      }
      p.x -= nx * push
      p.y -= ny * push
      q.x += nx * push
      q.y += ny * push
    }

    const knock = (a: Body, c: Body, rel: number) => {
      if (quiet) return
      const now = performance.now()
      if (now - lastClink > 45) {
        lastClink = now
        clink(audio, (a.pitch + c.pitch) / 2, rel)
      }
      if (now - lastBuzz > 90) {
        lastBuzz = now
        haptics.light()
      }
    }

    const draw = () => {
      const dark = !document.documentElement.classList.contains('light')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, HEIGHT)
      drawStrap(ctx, ax, ay, dark)
      drawRing(ctx, ax, ay)
      for (const b of bodies) drawTag(ctx, b, dpr, dark, tiltX, ax, ay)
    }

    const energy = () => {
      let e = 0
      for (const b of bodies) e += (b.t.x - b.t.px) ** 2 + (b.t.y - b.t.py) ** 2
      return e
    }

    const loop = (time: number) => {
      if (!last) last = time
      acc += Math.min(64, time - last)
      last = time
      while (acc >= 1000 / 60) {
        step()
        acc -= 1000 / 60
      }
      draw()
      still = !grab && energy() < 0.004 ? still + 1 : 0
      if (still > 40 || document.hidden) {
        running = false
        return
      }
      frame = requestAnimationFrame(loop)
    }

    const wake = () => {
      if (reduce || running) return
      running = true
      still = 0
      last = 0
      acc = 0
      frame = requestAnimationFrame(loop)
    }

    const local = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }

    const hit = (x: number, y: number) => {
      for (let i = bodies.length - 1; i >= 0; i--) {
        const b = bodies[i]
        if (!b) continue
        const theta = Math.atan2(b.t.x - b.h.x, b.t.y - b.h.y)
        const wx = x - b.h.x
        const wy = y - b.h.y
        const lx = wx * Math.cos(-theta) + wy * Math.sin(-theta)
        const ly = -wx * Math.sin(-theta) + wy * Math.cos(-theta)
        if (Math.abs(lx) <= W / 2 && ly >= -HOLE_Y && ly <= H - HOLE_Y) return b
      }
      return null
    }

    const onDown = (event: PointerEvent) => {
      if (reduce || grab) return
      quiet = false
      audio ??= makeAudio()
      void audio?.resume()
      const { x, y } = local(event)
      const body = hit(x, y)
      canvas.setPointerCapture(event.pointerId)
      const now = performance.now()
      if (body) {
        bodies.splice(bodies.indexOf(body), 1)
        bodies.push(body)
      }
      grab = {
        body,
        id: event.pointerId,
        offX: body ? body.t.x - x : 0,
        offY: body ? body.t.y - y : 0,
        x,
        y,
        startX: x,
        startY: y,
        startAt: now,
        moved: false,
      }
      wake()
    }

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      tiltX = ((event.clientX - rect.left) / rect.width - 0.5) * 2
      if (!grab || grab.id !== event.pointerId) return
      const { x, y } = local(event)
      if (Math.hypot(x - grab.startX, y - grab.startY) > 6) grab.moved = true
      if (!grab.body) return
      grab.x = x
      grab.y = y
      wake()
    }

    const onUp = (event: PointerEvent) => {
      if (!grab || grab.id !== event.pointerId) return
      const tapped = !grab.moved && performance.now() - grab.startAt < 300
      const body = grab.body
      grab = null
      if (!body) {
        const { x, y } = local(event)
        if (tapped && Math.hypot(x - ax, y - ay) < RING_R + 30) jingle()
      } else if (tapped) {
        body.t.px -= (Math.random() > 0.5 ? 1 : -1) * 7
        clink(audio, body.pitch, 4)
        haptics.light()
      } else {
        const vx = body.t.x - body.t.px
        const vy = body.t.y - body.t.py
        const v = Math.hypot(vx, vy)
        if (v > 30) {
          body.t.px = body.t.x - (vx / v) * 30
          body.t.py = body.t.y - (vy / v) * 30
        }
      }
      wake()
    }

    // The browser took the touch (a scroll began): drop the grab and leave the tag where physics has it.
    const onCancel = (event: PointerEvent) => {
      if (grab?.id !== event.pointerId) return
      grab = null
      wake()
    }

    // A touch on a tag or the ring belongs to the keyring: no page scroll, no pull-to-refresh. Elsewhere on the
    // canvas the page scrolls as normal.
    const onTouchStart = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!touch) return
      const rect = canvas.getBoundingClientRect()
      const x = touch.clientX - rect.left
      const y = touch.clientY - rect.top
      if (hit(x, y) || Math.hypot(x - ax, y - ay) < RING_R + 30) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    const stopIfGrabbed = (event: TouchEvent) => {
      if (grab) event.stopPropagation()
    }

    const jingle = () => {
      if (reduce) return
      quiet = false
      audio ??= makeAudio()
      void audio?.resume()
      for (const b of bodies) {
        b.t.px += (Math.random() - 0.5) * 12
        b.t.py += Math.random() * 3
      }
      clink(audio, 2600, 5)
      timers.push(window.setTimeout(() => clink(audio, 3100, 4), 70))
      timers.push(window.setTimeout(() => clink(audio, 2450, 3), 150))
      haptics.light()
      wake()
    }
    jingleRef.current = jingle

    // A hidden tab stops the loop mid-swing; coming back picks the motion up where it left off.
    const onVisible = () => {
      if (!document.hidden) wake()
    }

    // Start from the settled pose, so a hidden or reduced-motion page still shows the ring at rest.
    for (let i = 0; i < 600; i++) step()
    for (const b of bodies) {
      b.t.px = b.t.x
      b.t.py = b.t.y
      b.h.px = b.h.x
      b.h.py = b.h.y
    }
    // Entrance: a soft push to one side, as if the keys were just set down.
    if (!reduce) bodies.forEach((b, i) => (b.t.px = b.t.x - 7 - i * 0.6))
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    // Night and Day change the strap, shadows and the glow tag's halo, even while the ring is asleep.
    const themeObserver = new MutationObserver(draw)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    resize()
    void document.fonts?.ready.then(draw)
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onCancel)
    if (!reduce) {
      canvas.addEventListener('touchstart', onTouchStart, { passive: false })
      canvas.addEventListener('touchmove', stopIfGrabbed)
      canvas.addEventListener('touchend', stopIfGrabbed)
    }
    document.addEventListener('visibilitychange', onVisible)
    wake()

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      themeObserver.disconnect()
      for (const id of timers) window.clearTimeout(id)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onCancel)
      canvas.removeEventListener('touchstart', onTouchStart)
      canvas.removeEventListener('touchmove', stopIfGrabbed)
      canvas.removeEventListener('touchend', stopIfGrabbed)
      document.removeEventListener('visibilitychange', onVisible)
      void audio?.close()
    }
  }, [tagIds, reduce])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      jingleRef.current()
    }
  }

  const tags = keytagsFromIds(tagIds)
  const summary = `Your keyring: ${tags.length} ${tags.length === 1 ? 'keytag' : 'keytags'}, ${tags.map((tag) => tag.name).join(', ')}.`
  const canvas = (
    <canvas ref={canvasRef} aria-hidden="true" className="block w-full touch-pan-y select-none" style={{ height: HEIGHT }} />
  )
  if (reduce) {
    return (
      <div role="img" aria-label={summary} className={className}>
        {canvas}
      </div>
    )
  }
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${summary} Press Enter or Space to jingle it.`}
      onKeyDown={onKeyDown}
      className={className}
    >
      {canvas}
    </div>
  )
}
