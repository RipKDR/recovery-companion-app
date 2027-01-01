import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { haptics } from '@/lib/haptics'
import type { KeyringFeedback } from '@/store/types'
import { clink, feedbackAllowedUnprompted, makeAudio } from './keyring-sound'
import { metalFor, strapFor, type Metal, type Strap } from './keyring-style'
import { keytagLabel, keytagsFromIds, type KeytagSpec } from './keytags'

interface Pt {
  x: number
  y: number
  px: number
  py: number
}

/** `waiting`: a new tag held above the canvas until it drops. `falling`: in the air, not yet on the ring. */
type BodyState = 'ring' | 'waiting' | 'falling'

type PlainKind = 'fob' | 'disc' | 'drop'

interface Body {
  tag: KeytagSpec
  /** Discreet mode draws this instead of the keytag. */
  plain: { kind: PlainKind; colour: string }
  h: Pt // hole: slides on the ring
  t: Pt // tail: hangs under the hole
  pitch: number
  state: BodyState
  /** Falling only: the hole has passed inside the ring, so the next time it reaches the wire it catches there. */
  through: boolean
  /** Progress of the highlight that sweeps a tag's face after it lands; below 0 is the pause before, null is none. */
  glint: number | null
  face?: { image: HTMLCanvasElement; key: string }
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
const HEIGHT = 252
const RING_Y = 62
/** Pause between Home appearing and a new tag dropping, so the member sees the ring first. */
const DROP_DELAY = 700

// Discreet mode: plain charms in stone and graphite. Nothing on them, no colour that maps to a fellowship's sequence.
const PLAIN_KINDS: readonly PlainKind[] = ['fob', 'disc', 'drop']
const PLAIN_COLOURS: readonly string[] = ['#8c9097', '#b9b1a4', '#5d6369', '#cfd2d6', '#3d4146', '#a2998b', '#78807a']

function point(x: number, y: number): Pt {
  return { x, y, px: x, py: y }
}

function tagPath(ctx: CanvasRenderingContext2D) {
  ctx.beginPath()
  ctx.roundRect(-W / 2, -HOLE_Y, W, H, [W / 2.6, W / 2.6, 16, 16])
  ctx.moveTo(HOLE_R, 0)
  ctx.arc(0, 0, HOLE_R, 0, Math.PI * 2)
}

/** Discreet shapes, in tag space (hole at the origin). Each keeps a few pixels of material around the hole. */
function plainPath(ctx: CanvasRenderingContext2D, kind: PlainKind) {
  ctx.beginPath()
  if (kind === 'fob') ctx.roundRect(-30, -16, 60, 112, [20, 20, 24, 24])
  else if (kind === 'disc') ctx.arc(0, 36, 47, 0, Math.PI * 2)
  else ctx.ellipse(0, 44, 35, 56, 0, 0, Math.PI * 2)
  ctx.moveTo(HOLE_R, 0)
  ctx.arc(0, 0, HOLE_R, 0, Math.PI * 2)
}

function drawRing(ctx: CanvasRenderingContext2D, ax: number, ay: number, metal: Metal) {
  ctx.lineCap = 'round'
  ctx.lineWidth = 6.5
  ctx.strokeStyle = '#2b2f34'
  ctx.beginPath()
  ctx.arc(ax, ay, RING_R, 0, Math.PI * 2)
  ctx.stroke()
  const steel = ctx.createLinearGradient(ax - RING_R, ay - RING_R, ax + RING_R, ay + RING_R)
  steel.addColorStop(0, metal.light)
  steel.addColorStop(0.45, metal.mid)
  steel.addColorStop(1, metal.deep)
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

function drawStrap(ctx: CanvasRenderingContext2D, ax: number, ay: number, strap: Strap, metal: Metal) {
  const top = -12
  const bottom = ay - RING_R + 10
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,.35)'
  ctx.shadowBlur = 10
  ctx.shadowOffsetY = 4
  ctx.fillStyle = strap.colour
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
  clamp.addColorStop(0, metal.deep)
  clamp.addColorStop(0.35, metal.light)
  clamp.addColorStop(1, metal.deep)
  ctx.fillStyle = clamp
  ctx.beginPath()
  ctx.roundRect(ax - 13, bottom - 34, 26, 12, 3)
  ctx.fill()
}

interface DrawContext {
  dpr: number
  dark: boolean
  discreet: boolean
  metal: Metal
  tiltX: number
  ax: number
  ay: number
  /** Keytag ids holding voices; true while one is unheard. */
  voices: ReadonlyMap<string, boolean>
}

/** A few short strokes like a voice, stamped low on the tag. Stronger while one is waiting to be heard. */
function drawVoiceMark(ctx: CanvasRenderingContext2D, ink: string, unheard: boolean) {
  ctx.save()
  ctx.globalAlpha = unheard ? 1 : 0.45
  ctx.strokeStyle = ink
  ctx.lineCap = 'round'
  ctx.lineWidth = unheard ? 2.6 : 2
  ctx.beginPath()
  const heights = [4, 9, 13, 7, 4]
  heights.forEach((height, i) => {
    const x = (i - 2) * 5
    ctx.moveTo(x, 108 - height / 2)
    ctx.lineTo(x, 108 + height / 2)
  })
  ctx.stroke()
  ctx.restore()
}

function drawFace(ctx: CanvasRenderingContext2D, b: Body, { dpr, dark, discreet, tiltX, voices }: DrawContext) {
  const { h, t, tag } = b
  const theta = Math.atan2(t.x - h.x, t.y - h.y)
  const phi = -theta
  const cos = Math.cos(phi)
  const sin = Math.sin(phi)
  // world-fixed light from the upper left, expressed in tag space
  const lx = -0.45 * cos + -0.9 * sin
  const ly = 0.45 * sin + -0.9 * cos
  const cy = discreet ? 40 : H / 2 - HOLE_Y
  const face = () => (discreet ? plainPath(ctx, b.plain.kind) : tagPath(ctx))

  if (tag.glow && dark && !discreet) {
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

  face()
  ctx.save()
  ctx.shadowColor = dark ? 'rgba(0,0,0,.55)' : 'rgba(20,22,24,.28)'
  ctx.shadowBlur = 16 * dpr
  ctx.shadowOffsetY = 9 * dpr
  ctx.fillStyle = discreet ? b.plain.colour : tag.colour
  ctx.fill('evenodd')
  ctx.restore()

  const shade = ctx.createLinearGradient(lx * -90, cy + ly * -90, lx * 90, cy + ly * 90)
  shade.addColorStop(0, `rgba(255,255,255,${discreet ? 0.22 : 0.34})`)
  shade.addColorStop(0.42, 'rgba(255,255,255,0)')
  shade.addColorStop(1, 'rgba(0,0,0,.3)')
  ctx.fillStyle = shade
  ctx.fill('evenodd')

  const k = Math.min(0.9, Math.max(0.1, 0.5 + theta * 0.9 + tiltX * 0.35))
  const spec = ctx.createLinearGradient(-W / 2, -HOLE_Y, W / 2, H - HOLE_Y)
  spec.addColorStop(Math.max(0, k - 0.14), 'rgba(255,255,255,0)')
  spec.addColorStop(k, `rgba(255,255,255,${discreet ? 0.12 : 0.26})`)
  spec.addColorStop(Math.min(1, k + 0.14), 'rgba(255,255,255,0)')
  ctx.fillStyle = spec
  ctx.fill('evenodd')

  // A new tag catches the light once as it settles.
  if (b.glint !== null && b.glint >= 0) {
    const g = -0.25 + b.glint * 1.5
    const sweep = ctx.createLinearGradient(-W / 2, -HOLE_Y, W / 2, H - HOLE_Y)
    sweep.addColorStop(Math.min(1, Math.max(0, g - 0.1)), 'rgba(255,255,255,0)')
    sweep.addColorStop(Math.min(1, Math.max(0, g)), 'rgba(255,255,255,.5)')
    sweep.addColorStop(Math.min(1, Math.max(0, g + 0.1)), 'rgba(255,255,255,0)')
    ctx.fillStyle = sweep
    ctx.fill('evenodd')
  }

  // bevel
  const bevel = ctx.createLinearGradient(lx * -70, cy + ly * -70, lx * 70, cy + ly * 70)
  bevel.addColorStop(0, 'rgba(255,255,255,.55)')
  bevel.addColorStop(1, 'rgba(0,0,0,.35)')
  ctx.lineWidth = 1.6
  ctx.strokeStyle = bevel
  if (discreet) {
    ctx.stroke()
  } else {
    ctx.beginPath()
    ctx.roundRect(-W / 2 + 1, -HOLE_Y + 1, W - 2, H - 2, [W / 2.6 - 1, W / 2.6 - 1, 15, 15])
    ctx.stroke()
  }
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(0,0,0,.4)'
  ctx.beginPath()
  ctx.arc(0, 0, HOLE_R, 0, Math.PI * 2)
  ctx.stroke()

  if (!discreet) {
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
    const unheard = voices.get(tag.id)
    if (unheard !== undefined) drawVoiceMark(ctx, tag.ink, unheard)
  }
  ctx.restore()
}

// Keep changing reflections on the front tag. Behind it, rotate a stamp instead of repainting shadows and type.
function drawTag(ctx: CanvasRenderingContext2D, b: Body, scene: DrawContext, front: boolean) {
  const { h, t } = b
  const { ax, ay, metal, dpr } = scene
  if (front || b.state !== 'ring' || b.glint !== null || scene.discreet || b.tag.glow) {
    drawFace(ctx, b, scene)
  } else {
    const key = `${dpr}/${scene.dark}/${scene.voices.get(b.tag.id)}/${document.fonts.status}`
    const pad = 32
    const x = W / 2 + pad
    const y = HOLE_Y + pad
    if (b.face?.key !== key) {
      const image = document.createElement('canvas')
      image.width = Math.ceil((W + 2 * pad) * dpr)
      image.height = Math.ceil((H + 2 * pad) * dpr)
      const stamp = image.getContext('2d')
      if (stamp) {
        stamp.scale(dpr, dpr)
        drawFace(stamp, { ...b, h: point(x, y), t: point(x, y + LEN) }, { ...scene, tiltX: 0 })
        b.face = { image, key }
      }
    }
    if (b.face?.key === key) {
      ctx.save()
      ctx.translate(h.x, h.y)
      ctx.rotate(-Math.atan2(t.x - h.x, t.y - h.y))
      ctx.drawImage(b.face.image, -x, -y, b.face.image.width / dpr, b.face.image.height / dpr)
      ctx.restore()
    } else drawFace(ctx, b, scene)
  }

  // The ring runs in front of the hole, so the tag reads as threaded. A tag still in the air isn't threaded yet.
  if (b.state !== 'ring') return
  ctx.save()
  ctx.beginPath()
  ctx.arc(h.x, h.y, HOLE_R + 4, 0, Math.PI * 2)
  ctx.clip()
  drawRing(ctx, ax, ay, metal)
  ctx.restore()
}

interface KeyringProps {
  /** Comma-separated keytag ids, oldest first. */
  tagIds: string
  /**
   * Id of a tag in `tagIds` the member hasn't picked up yet: it starts above the canvas and drops onto the ring.
   * Read when the ring is built, so clearing it after `onArrive` doesn't restart the physics.
   */
  arriving?: string | null
  /** The arriving tag has caught on the ring (straight away under reduced motion). */
  onArrive?: () => void
  /** Plain charms instead of keytags, and neutral words for screen readers. */
  discreet?: boolean
  feedback?: KeyringFeedback
  /** The app's own Reduced Motion setting; the system setting is honoured either way. */
  reduceMotion?: boolean
  /** The open keytag sheet covers the ring. Keep its pose without running the physics behind it. */
  covered?: boolean
  metal?: string
  strap?: string
  className?: string
  /** "id:1" for a tag holding voices, "id:2" while one is unheard, comma-separated. */
  voices?: string
  /** A keytag was tapped. */
  onPick?: (tagId: string) => void
}

function voiceMarks(voices: string): Map<string, boolean> {
  return new Map(voices.split(',').filter(Boolean).map((entry) => {
    const [id = '', state] = entry.split(':')
    return [id, state === '2']
  }))
}

/**
 * The member's keytags on a split ring, drawn on a canvas with Verlet physics: grab, swing and throw a tag, tap
 * the ring to jingle. A newly earned tag drops in from above and catches on the ring. Sound and haptics follow a
 * touch, or a drop once the page may play them, and the member's feedback setting. Reduced motion shows the ring
 * at rest.
 */
export function Keyring({
  tagIds,
  arriving = null,
  onArrive,
  discreet = false,
  feedback = 'jingle',
  reduceMotion = false,
  covered = false,
  metal,
  strap,
  className,
  voices = '',
  onPick,
}: KeyringProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const coveredRef = useRef(covered)
  const wakeRef = useRef<(() => void) | null>(null)
  const voicesRef = useRef(voiceMarks(voices))
  const onPickRef = useRef(onPick)
  const jingleRef = useRef<() => void>(() => {})
  const feedbackRef = useRef(feedback)
  const styleRef = useRef({ metal: metalFor(metal), strap: strapFor(strap) })
  const redrawRef = useRef<() => void>(() => {})
  const arrivingRef = useRef(arriving)
  const onArriveRef = useRef(onArrive)
  const [systemReduce] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const reduce = systemReduce || reduceMotion

  // Declared before the physics effect, so a rebuild reads the current values.
  useEffect(() => {
    feedbackRef.current = feedback
    arrivingRef.current = arriving
    onArriveRef.current = onArrive
    onPickRef.current = onPick
  })

  useEffect(() => {
    coveredRef.current = covered
    if (!covered) wakeRef.current?.()
  }, [covered])

  // A new voice marks its tag where it hangs.
  useEffect(() => {
    voicesRef.current = voiceMarks(voices)
    redrawRef.current()
  }, [voices])

  // A new look repaints the ring where it hangs, without rebuilding the physics.
  useEffect(() => {
    styleRef.current = { metal: metalFor(metal), strap: strapFor(strap) }
    redrawRef.current()
  }, [metal, strap])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const tags = keytagsFromIds(tagIds)
    let width = canvas.clientWidth || 360
    let dpr = Math.min(2, window.devicePixelRatio || 1)
    let ax = width / 2
    const ay = RING_Y
    let audio: AudioContext | null = null
    let grab: Grab | null = null
    let frame = 0
    let running = false
    let still = 0
    let lastClink = 0
    let lastBuzz = 0
    let quiet = true // no sound or haptics until the member touches the ring, or a drop may play them
    let tiltX = 0
    let last = 0
    let acc = 0
    let dropPending = false
    const timers: number[] = []

    const sound = (pitch: number, strength: number) => {
      if (feedbackRef.current === 'jingle') clink(audio, pitch, strength)
    }
    const buzz = (strength: 'light' | 'medium') => {
      if (feedbackRef.current !== 'silent') haptics[strength]()
    }
    // Call inside a gesture, or after feedbackAllowedUnprompted(): a browser warns about an AudioContext otherwise.
    const openAudio = () => {
      if (feedbackRef.current !== 'jingle') return
      audio ??= makeAudio()
      void audio?.resume()
    }

    const arrivingId = arrivingRef.current
    const bodies: Body[] = tags.map((tag, i) => {
      const spread = (i - (tags.length - 1) / 2) * 0.12
      const hx = ax + Math.sin(spread) * RING_R
      const hy = ay + Math.cos(spread) * RING_R
      return {
        tag,
        plain: { kind: PLAIN_KINDS[i % PLAIN_KINDS.length] ?? 'fob', colour: PLAIN_COLOURS[(i * 3) % PLAIN_COLOURS.length] ?? '#8c9097' },
        h: point(hx, hy),
        t: point(hx + spread * 40, hy + LEN),
        pitch: 2300 + ((i * 7) % 9) * 140,
        state: !reduce && tag.id === arrivingId ? 'waiting' : 'ring',
        through: false,
        glint: null,
      }
    })
    const newcomer = bodies.find((b) => b.state === 'waiting')

    /** Holds the new tag above the canvas, tilted, ready to fall through the ring and catch on its lower wire. */
    const park = (b: Body) => {
      const hx = ax + 9
      const hy = -(H - HOLE_Y) - 8
      const dx = -22
      b.h = point(hx, hy)
      b.t = point(hx + dx, hy + Math.sqrt(LEN * LEN - dx * dx))
      b.t.px = b.t.x + 0.9 // a slow turn in the air
    }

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
        if (b.state !== 'ring') continue
        const dx = b.h.x - ax
        const dy = b.h.y - ay
        const d = Math.hypot(dx, dy) || 1
        b.h.x = ax + (dx / d) * RING_R
        b.h.y = ay + (dy / d) * RING_R
      }
    }

    const land = (b: Body) => {
      b.state = 'ring'
      b.h.px = b.h.x
      b.h.py = b.h.y
      b.glint = -0.5
      // The ring jolts as the tag lands on it: the tags already there kick and knock into each other.
      for (const o of bodies) {
        if (o === b || o.state !== 'ring') continue
        o.t.px += (o.t.x < ax ? 1 : -1) * (3 + Math.random() * 3)
        o.t.py -= 2 + Math.random() * 2
      }
      if (!quiet) {
        sound(b.pitch, 6)
        timers.push(window.setTimeout(() => sound(b.pitch * 1.19, 3), 85))
        buzz('medium')
      }
      onArriveRef.current?.()
    }

    const catchFalling = () => {
      for (const b of bodies) {
        if (b.state !== 'falling') continue
        const d = Math.hypot(b.h.x - ax, b.h.y - ay)
        if (d < RING_R - 2) b.through = true
        if ((b.through && d >= RING_R && b.h.y > ay) || b.h.y > ay + RING_R + 6) land(b)
      }
    }

    const step = () => {
      for (const b of bodies) {
        if (b.state === 'waiting') continue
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
          if (b.state === 'waiting') continue
          const dx = b.t.x - b.h.x
          const dy = b.t.y - b.h.y
          const d = Math.hypot(dx, dy) || 1
          const diff = (d - LEN) / d
          const held = grab?.body === b
          // On the ring the hole is pinned and the tail does most of the moving; in the air the tag is one piece.
          const hw = held ? 1 : b.state === 'falling' ? 0.5 : 0.3
          const tw = held ? 0 : b.state === 'falling' ? 0.5 : 0.7
          b.h.x += dx * diff * hw
          b.h.y += dy * diff * hw
          b.t.x -= dx * diff * tw
          b.t.y -= dy * diff * tw
        }
        for (let i = 0; i < bodies.length; i++) {
          for (let j = i + 1; j < bodies.length; j++) {
            const a = bodies[i]
            const c = bodies[j]
            if (!a || !c || a.state === 'waiting' || c.state === 'waiting') continue
            if (a.state === 'ring' && c.state === 'ring') separate(a.h, c.h, HOLE_GAP, null, null)
            separate(a.t, c.t, TAIL_GAP, a, c)
          }
        }
      }
      ring()
      catchFalling()
    }

    const separate = (p: Pt, q: Pt, gap: number, a: Body | null, c: Body | null) => {
      const dx = q.x - p.x
      const dy = q.y - p.y
      const square = dx * dx + dy * dy
      if (square >= gap * gap || square === 0) return
      const d = Math.sqrt(square)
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
        sound((a.pitch + c.pitch) / 2, rel)
      }
      if (now - lastBuzz > 90) {
        lastBuzz = now
        buzz('light')
      }
    }

    const draw = () => {
      const scene: DrawContext = {
        dpr,
        dark: !document.documentElement.classList.contains('light'),
        discreet,
        metal: styleRef.current.metal,
        tiltX,
        ax,
        ay,
        voices: voicesRef.current,
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, HEIGHT)
      drawStrap(ctx, ax, ay, styleRef.current.strap, scene.metal)
      drawRing(ctx, ax, ay, scene.metal)
      for (const b of bodies) if (b.state !== 'waiting') drawTag(ctx, b, scene, b === bodies.at(-1))
    }

    redrawRef.current = draw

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
      let glinting = false
      for (const b of bodies) {
        if (b.glint === null) continue
        b.glint += 0.028
        if (b.glint > 1) b.glint = null
        else glinting = true
      }
      draw()
      const airborne = bodies.some((b) => b.state === 'falling')
      still = !grab && !glinting && !airborne && energy() < 0.004 ? still + 1 : 0
      if (still > 40 || document.hidden || coveredRef.current) {
        running = false
        return
      }
      frame = requestAnimationFrame(loop)
    }

    const wake = () => {
      if (reduce || running || coveredRef.current) return
      running = true
      still = 0
      last = 0
      acc = 0
      frame = requestAnimationFrame(loop)
    }

    wakeRef.current = wake

    const drop = () => {
      if (!newcomer || newcomer.state !== 'waiting') return
      if (document.hidden) {
        dropPending = true
        return
      }
      dropPending = false
      if (feedbackAllowedUnprompted()) {
        quiet = false
        openAudio()
      }
      park(newcomer)
      newcomer.state = 'falling'
      wake()
    }

    const local = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }

    const hit = (x: number, y: number) => {
      for (let i = bodies.length - 1; i >= 0; i--) {
        const b = bodies[i]
        if (!b || b.state !== 'ring') continue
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
      openAudio()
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
        sound(body.pitch, 4)
        buzz('light')
        // Long enough to feel the tag answer before the sheet comes up.
        timers.push(window.setTimeout(() => onPickRef.current?.(body.tag.id), 90))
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
      openAudio()
      for (const b of bodies) {
        if (b.state !== 'ring') continue
        b.t.px += (Math.random() - 0.5) * 12
        b.t.py += Math.random() * 3
      }
      sound(2600, 5)
      timers.push(window.setTimeout(() => sound(3100, 4), 70))
      timers.push(window.setTimeout(() => sound(2450, 3), 150))
      buzz('light')
      wake()
    }
    jingleRef.current = jingle

    // A hidden tab stops the loop mid-swing; coming back picks the motion up where it left off, and plays a drop
    // that was due while the page was hidden.
    const onVisible = () => {
      if (document.hidden) return
      if (dropPending) timers.push(window.setTimeout(drop, DROP_DELAY))
      wake()
    }

    // Start from the settled pose, so a hidden or reduced-motion page still shows the ring at rest.
    for (let i = 0; i < 600; i++) step()
    for (const b of bodies) {
      if (b.state !== 'ring') continue
      b.t.px = b.t.x
      b.t.py = b.t.y
      b.h.px = b.h.x
      b.h.py = b.h.y
    }
    // Entrance: a soft push to one side, as if the keys were just set down.
    if (!reduce) {
      bodies.forEach((b, i) => {
        if (b.state === 'ring') b.t.px = b.t.x - 7 - i * 0.6
      })
    }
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
    // At rest nothing can be grabbed, but a tag can still be tapped.
    const onClick = (event: MouseEvent) => {
      const rect = canvas.getBoundingClientRect()
      const body = hit(event.clientX - rect.left, event.clientY - rect.top)
      if (body) onPickRef.current?.(body.tag.id)
    }
    if (reduce) canvas.addEventListener('click', onClick)
    if (!reduce) {
      canvas.addEventListener('touchstart', onTouchStart, { passive: false })
      canvas.addEventListener('touchmove', stopIfGrabbed)
      canvas.addEventListener('touchend', stopIfGrabbed)
    }
    document.addEventListener('visibilitychange', onVisible)
    wake()
    if (newcomer) timers.push(window.setTimeout(drop, DROP_DELAY))
    // Reduced motion: the new tag is simply on the ring. Still say so.
    else if (arrivingId && bodies.some((b) => b.tag.id === arrivingId)) timers.push(window.setTimeout(() => onArriveRef.current?.(), 0))

    return () => {
      wakeRef.current = null
      cancelAnimationFrame(frame)
      observer.disconnect()
      themeObserver.disconnect()
      for (const id of timers) window.clearTimeout(id)
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onCancel)
      canvas.removeEventListener('click', onClick)
      canvas.removeEventListener('touchstart', onTouchStart)
      canvas.removeEventListener('touchmove', stopIfGrabbed)
      canvas.removeEventListener('touchend', stopIfGrabbed)
      document.removeEventListener('visibilitychange', onVisible)
      void audio?.close()
    }
  }, [tagIds, reduce, discreet])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      jingleRef.current()
    }
  }

  const tags = keytagsFromIds(tagIds)
  const marks = voiceMarks(voices)
  const labels = (only: (unheard: boolean) => boolean) =>
    tags.filter((tag) => marks.has(tag.id) && only(marks.get(tag.id) === true)).map(keytagLabel).join(', ')
  const withVoices = labels(() => true)
  const waiting = labels((unheard) => unheard)
  const summary = discreet
    ? `Your keyring, ${tags.length} ${tags.length === 1 ? 'piece' : 'pieces'}.`
    : `Your keyring: ${tags.length} ${tags.length === 1 ? 'keytag' : 'keytags'}, ${tags.map((tag) => tag.name).join(', ')}.` +
      (withVoices ? ` Voices on: ${withVoices}.` : '') +
      (waiting ? ` Not heard yet: ${waiting}.` : '')
  const canvas = (
    <canvas ref={canvasRef} aria-hidden="true" className="block w-full touch-pan-y select-none" style={{ height: HEIGHT }} />
  )
  if (reduce) {
    return (
      <div role="img" aria-label={summary} className={className} data-testid="keyring">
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
      // A screen reader's double tap clicks the button itself and sends no key. A finger lands on the canvas.
      onClick={(event) => event.target === event.currentTarget && jingleRef.current()}
      className={className}
      data-testid="keyring"
    >
      {canvas}
    </div>
  )
}
