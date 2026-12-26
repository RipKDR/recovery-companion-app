import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Trash2, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const WIDTH = 750
const HEIGHT = 1035
const PENS = [
  { name: 'Chalk', hex: '#f6f1e4' },
  { name: 'Ink', hex: '#1d1b18' },
  { name: 'Gold', hex: '#d9a73a' },
  { name: 'Red', hex: '#c9503f' },
  { name: 'Green', hex: '#5f9e6e' },
  { name: 'Blue', hex: '#5b8fd1' },
] as const
const NIBS = [
  { name: 'Fine', size: 9 },
  { name: 'Broad', size: 26 },
] as const

type Mark = { kind: 'line'; colour: string; size: number; points: [number, number][] } | { kind: 'clear' }

function ink(context: CanvasRenderingContext2D, mark: Extract<Mark, { kind: 'line' }>, from = 0) {
  context.strokeStyle = mark.colour
  context.lineWidth = mark.size
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.beginPath()
  const [x, y] = mark.points[Math.max(from, 0)]
  context.moveTo(x, y)
  // A single touch is a dot.
  if (mark.points.length === 1) context.lineTo(x + 0.1, y)
  for (const point of mark.points.slice(Math.max(from, 0) + 1)) context.lineTo(point[0], point[1])
  context.stroke()
}

interface DrawingPadProps {
  /** Drawn under the finger: the cover as it is, and on top where its label sits. */
  under: ReactNode
  over: ReactNode
  /** A drawing already on the cover, to carry on with. */
  baseUrl: string | undefined
  /** The drawing as it stands, or null when there is nothing on it. */
  onChange: (drawing: Blob | null) => void
}

/** A finger on the cover. Saved as a see-through picture, so the cloth and its colour still show. */
export function DrawingPad({ under, over, baseUrl, onChange }: DrawingPadProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const marks = useRef<Mark[]>([])
  const base = useRef<HTMLImageElement | null>(null)
  const line = useRef<{ pointer: number; mark: Extract<Mark, { kind: 'line' }> } | null>(null)
  const revision = useRef(0)
  const [pen, setPen] = useState<string>(PENS[0].hex)
  const [size, setSize] = useState<number>(NIBS[0].size)
  const [count, setCount] = useState(0)

  const paint = () => {
    const context = canvas.current?.getContext('2d')
    if (!context) return false
    context.clearRect(0, 0, WIDTH, HEIGHT)
    const cleared = marks.current.map((mark) => mark.kind).lastIndexOf('clear')
    if (cleared < 0 && base.current) context.drawImage(base.current, 0, 0, WIDTH, HEIGHT)
    for (const mark of marks.current.slice(cleared + 1)) if (mark.kind === 'line') ink(context, mark)
    return marks.current.length > cleared + 1 || (cleared < 0 && base.current !== null)
  }

  const commit = () => {
    const current = ++revision.current
    const inked = paint()
    setCount(marks.current.length)
    if (!inked) return onChange(null)
    canvas.current?.toBlob((blob) => current === revision.current && blob && onChange(blob), 'image/webp', 0.92)
  }

  useEffect(() => {
    if (!baseUrl || base.current) return
    const image = new Image()
    image.src = baseUrl
    let cancelled = false
    void image.decode().then(() => {
      if (cancelled) return
      base.current = image
      paint()
    }, () => {})
    return () => {
      cancelled = true
    }
  }, [baseUrl])

  const at = (event: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = event.currentTarget.getBoundingClientRect()
    return [((event.clientX - rect.left) / rect.width) * WIDTH, ((event.clientY - rect.top) / rect.height) * HEIGHT]
  }

  const down = (event: PointerEvent<HTMLCanvasElement>) => {
    const context = canvas.current?.getContext('2d')
    if (!context || line.current || !event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const mark: Extract<Mark, { kind: 'line' }> = { kind: 'line', colour: pen, size, points: [at(event)] }
    line.current = { pointer: event.pointerId, mark }
    ink(context, mark)
  }

  const move = (event: PointerEvent<HTMLCanvasElement>) => {
    const context = canvas.current?.getContext('2d')
    if (!context || line.current?.pointer !== event.pointerId) return
    const { mark } = line.current
    mark.points.push(at(event))
    ink(context, mark, mark.points.length - 2)
  }

  const up = (event: PointerEvent<HTMLCanvasElement>) => {
    if (line.current?.pointer !== event.pointerId) return
    marks.current.push(line.current.mark)
    line.current = null
    commit()
  }

  const tool = 'flex size-11 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2'

  return (
    <div className="space-y-4" data-vaul-no-drag="">
      <div className="rc-easel">
        {under}
        <canvas
          ref={canvas}
          width={WIDTH}
          height={HEIGHT}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          role="img"
          aria-label="Drawing area on the cover. Draw with your finger."
          data-testid="drawing-canvas"
        />
        <span className="rc-ghost" aria-hidden="true">{over}</span>
      </div>
      <div className="mx-auto grid max-w-[18rem] grid-cols-[repeat(auto-fit,minmax(2.75rem,1fr))] justify-items-center" role="group" aria-label="Pen colour">
        {PENS.map((item) => (
          <button
            key={item.hex}
            type="button"
            onClick={() => setPen(item.hex)}
            aria-pressed={pen === item.hex}
            aria-label={item.name}
            className={cn(tool, pen === item.hex && 'bg-foreground/[0.12]')}
          >
            <span
              className={cn('block size-7 rounded-full border border-foreground/40', pen === item.hex && 'ring-2 ring-foreground')}
              style={{ backgroundColor: item.hex }}
            />
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="flex gap-1" role="group" aria-label="Pen width">
          {NIBS.map((nib) => (
            <button
              key={nib.name}
              type="button"
              onClick={() => setSize(nib.size)}
              aria-pressed={size === nib.size}
              className={cn(
                'flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold text-foreground',
                size === nib.size ? 'bg-foreground/[0.14]' : 'bg-foreground/[0.05]',
              )}
            >
              <span className="block rounded-full bg-foreground" style={{ width: nib.size / 2.4 + 2, height: nib.size / 2.4 + 2 }} aria-hidden="true" />
              {nib.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            marks.current.pop()
            commit()
          }}
          aria-disabled={count === 0}
          className={cn(tool, 'text-foreground aria-disabled:opacity-35')}
          aria-label="Undo"
          data-testid="button-undo"
        >
          <Undo2 className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => {
            // A mark of its own, so Undo brings the drawing back.
            marks.current.push({ kind: 'clear' })
            commit()
          }}
          className={cn(tool, 'text-foreground')}
          aria-label="Clear the drawing"
          data-testid="button-clear-drawing"
        >
          <Trash2 className="size-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
