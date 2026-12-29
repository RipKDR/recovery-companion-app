// The page a friend sees after recording. It says nothing about what the app is for and reads no store.
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import { PRIMARY, SOFT } from '@/components/voices/shared'
import { isStill } from '@/lib/motion'
import type { Look } from '@/store/types'
import { DEFAULT_AVATAR, resolve } from './catalogue'
import { describeFigure } from './describe'
import { LookPicker } from './LookPicker'
import { Person } from './Person'

/** Choices in a box of their own, faded at the foot for as long as there are more below. */
function ScrollingChoices({ box, more, onMore, children }: { box: RefObject<HTMLDivElement | null>; more: boolean; onMore: (more: boolean) => void; children: ReactNode }) {
  const measure = useCallback(() => {
    const el = box.current
    if (el) onMore(el.scrollHeight - el.clientHeight - el.scrollTop > 12)
  }, [box, onMore])
  useEffect(() => {
    const el = box.current
    if (!el) return
    const watcher = new ResizeObserver(measure)
    watcher.observe(el)
    if (el.firstElementChild) watcher.observe(el.firstElementChild)
    return () => watcher.disconnect()
  }, [box, measure])
  return (
    <div
      ref={box}
      onScroll={measure}
      className={`h-[clamp(11rem,38dvh,19rem)] overflow-y-auto overscroll-contain px-4 pb-6 ${more ? '[mask-image:linear-gradient(#000_calc(100%-2rem),transparent)]' : ''}`}
      data-testid="look-choices"
    >
      {children}
    </div>
  )
}

interface LookScreenProps {
  look: Look | undefined
  onLook: (look: Look) => void
  onBack: () => void
  /** Sends the voice, with the look or without it. */
  onSend: (look?: Look) => void
  sending: boolean
  problem: string
}

export default function LookScreen({ look = resolve({ ...DEFAULT_AVATAR, face: 'smile' }), onLook, onBack, onSend, sending, problem }: LookScreenProps) {
  const choices = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  const [closeUp, setCloseUp] = useState(false)
  const [skipped, setSkipped] = useState(false)
  const send = (chosen?: Look) => {
    setSkipped(chosen === undefined)
    onSend(chosen)
  }
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200" data-testid="look-page">
      <div className="person-stage flex flex-1 flex-col pt-[calc(0.5rem+env(safe-area-inset-top))]">
        <div className="flex items-center justify-between px-3">
          <button type="button" onClick={onBack} disabled={sending} aria-label="Back to your recording" className="grid size-11 place-items-center rounded-full text-foreground focus-visible:outline-2 focus-visible:outline-ring" data-testid="button-look-back">
            <ChevronLeft className="size-6" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => send()} disabled={sending} className="min-h-11 rounded-full px-3 text-base font-semibold text-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring" data-testid="button-look-skip">
            {skipped && sending ? 'Sending…' : skipped && problem ? 'Try again without avatar' : 'Skip and send'}
          </button>
        </div>
        <h1 ref={heading} tabIndex={-1} className="px-5 font-serif text-[min(2rem,9vw)] font-medium leading-[1.05] tracking-[-0.02em] text-foreground [font-optical-sizing:auto] focus:outline-none">Make it look like you</h1>
        <p className="mt-1 px-5 text-[0.9375rem] text-foreground/75">They’ll see this when your voice plays.</p>
        <div className="relative mt-2 min-h-32 flex-1 overflow-hidden">
          <div className="absolute left-1/2 top-0 aspect-square h-[128%] -translate-x-1/2 rounded-full bg-[var(--disc)]" aria-hidden="true" />
          <Person look={look} view={closeUp ? '20 -20 390 350' : '-14 -18 456 440'} waving moves={!isStill()} label={`You: ${describeFigure(look)}`} className="!absolute inset-0" />
        </div>
      </div>
      <div className="relative z-10 -mt-5 rounded-t-3xl bg-background pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_30px_rgba(0,0,0,.22)]">
        <LookPicker look={look} onChange={(change) => onLook({ ...look, ...change })} label="Change how you look" onCloseUp={setCloseUp} listClassName="mx-3.5" panel={(_, list) => <ScrollingChoices box={choices} more={more} onMore={setMore}>{list}</ScrollingChoices>} />
        <div className="px-4 pt-3">
          {problem && <p role="alert" className="mb-3 text-center text-base text-foreground" data-testid="look-problem">{problem}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => send(look)} disabled={sending} className={`${PRIMARY} !w-auto flex-1`} data-testid="button-look-done">
              {!skipped && sending ? 'Sending…' : !skipped && problem ? 'Try again' : 'That’s me, send it'}
            </button>
            {more && (
              <button
                type="button"
                onClick={() => choices.current?.scrollBy({ top: choices.current.clientHeight * 0.75, behavior: isStill() ? 'auto' : 'smooth' })}
                aria-label="More choices below"
                className={`${SOFT} !w-auto !gap-1 !px-4`}
                data-testid="button-more-choices"
              >
                More
                <ChevronDown className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
