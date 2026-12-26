import { useEffect, useRef, type ReactNode } from 'react'

const RINGS = 5
/** Shortest wait between rings, so loud speech reads as separate waves rather than a smear. */
const RING_EVERY_MS = 460

interface TagVoiceProps {
  playing: boolean
  level: () => number
  colour: string
  reduce: boolean
  children: ReactNode
}

/**
 * The keytag while a voice comes out of it: it sways from its hole as far as the voice is loud, and rings in its own
 * shape travel out from it. Only transform and opacity move. Reduced motion shows one still ring.
 */
export function TagVoice({ playing, level, colour, reduce, children }: TagVoiceProps) {
  const body = useRef<HTMLDivElement>(null)
  const rings = useRef<(HTMLSpanElement | null)[]>([])

  useEffect(() => {
    const hanging = body.current
    if (!hanging || !playing || reduce) return
    let frame = 0
    let last = performance.now()
    let phase = 0
    let loud = 0
    let rung = 0
    let next = 0
    hanging.style.transition = ''
    const step = (now: number) => {
      const dt = Math.min(64, now - last)
      last = now
      const heard = level()
      // Quick to rise with a word, slow to fall after it.
      loud += (heard - loud) * (heard > loud ? 0.35 : 0.07)
      phase += (dt / 1000) * Math.PI * 2 * 0.7
      hanging.style.transform = `rotate(${(Math.sin(phase) * (0.8 + loud * 6)).toFixed(2)}deg) scale(${(1 + loud * 0.035).toFixed(3)})`
      if (heard > 0.18 && now - rung > RING_EVERY_MS) {
        rung = now
        rings.current[next++ % RINGS]?.animate(
          [
            { transform: 'scale(1)', opacity: 0.25 + heard * 0.5 },
            { transform: `scale(${1.4 + heard * 0.4})`, opacity: 0 },
          ],
          { duration: 1800, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' },
        )
      }
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      // Settles from wherever it had got to; rings already out finish on their own.
      hanging.style.transition = 'transform 700ms cubic-bezier(0.34, 1.4, 0.64, 1)'
      hanging.style.transform = ''
    }
  }, [playing, level, reduce])

  const shape = 'pointer-events-none absolute left-1/2 top-[-1.7rem] -ml-[4.25rem] h-48 w-[8.5rem] rounded-[3.25rem_3.25rem_1.5rem_1.5rem] border-2'
  const border = { borderColor: `color-mix(in srgb, ${colour} 55%, hsl(var(--foreground)))` }
  return (
    <div className="relative flex w-full justify-center">
      {reduce ? (
        <span aria-hidden="true" className={`${shape} scale-[1.12] transition-opacity duration-200 ${playing ? 'opacity-60' : 'opacity-0'}`} style={border} />
      ) : (
        Array.from({ length: RINGS }, (_, i) => (
          <span key={i} ref={(node) => { rings.current[i] = node }} aria-hidden="true" className={`${shape} opacity-0`} style={border} />
        ))
      )}
      {/* The hole the tag hangs by is the pivot. */}
      <div ref={body} className="relative [transform-origin:50%_-3px]" data-testid="tag-voice" data-playing={playing}>
        {children}
      </div>
    </div>
  )
}
