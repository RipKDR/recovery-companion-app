import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { format } from 'date-fns'
import { Award } from 'lucide-react'
import { useLocation } from 'wouter'
import { keytagLabel, keytagsFromIds, pickupId, type KeytagSpec } from '@/components/home/keytags'
import { SceneArt } from '@/components/scenes/SceneArt'
import { CloseOnBack } from '@/components/ui/close-on-back'
import { achievementText, loadAchievements, type Achievement } from '@/lib/achievements'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { SCENES, yearsAdded, type SceneId } from '@/lib/scenes'
import type { UnlockItem } from '@/lib/unlocks'
import { useRecoveryStore } from '@/store'
import { OPEN_KEYTAGS } from './events'
import './unlocks.css'

const ColourSheet = lazy(() => import('@/components/colour/ColourSheet'))

/** When the tag catches on the ring: the light leaves it, and the app takes its colour. */
const CATCH_MS = 850

function Tag({ tag }: { tag: KeytagSpec }) {
  return (
    // The swing is on the box, not inside the drawing, so it moves as one layer. The ring is its centre of turning.
    <div className="unlock-swing">
    <svg viewBox="0 0 160 300" className="block h-[min(17rem,32dvh)] overflow-visible" aria-hidden="true">
      <g>
        <rect x="71" y="46" width="18" height="44" rx="9" fill="none" stroke="#9aa1a9" strokeWidth="5" />
        <path
          d="M80 62c34 0 60 27 60 61v135q0 22-22 22H42q-22 0-22-22V123c0-34 26-61 60-61Z"
          fill={tag.colour}
          stroke="hsl(var(--foreground) / .45)"
          strokeWidth="2"
        />
        <circle cx="80" cy="86" r="10" fill="hsl(var(--background))" stroke="rgba(0,0,0,.3)" strokeWidth="1.5" />
        <path d="M32 126q4-40 40-52" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="4" strokeLinecap="round" />
        <text x="80" y="188" textAnchor="middle" fill={tag.ink} fontSize={tag.figure.length > 2 ? 48 : 62} fontWeight="700" className="font-serif">
          {tag.figure}
        </text>
        <text x="80" y="216" textAnchor="middle" fill={tag.ink} fontSize="16" fontWeight="700" letterSpacing="3">
          {tag.unit}
        </text>
        <clipPath id="unlock-tag">
          <path d="M80 62c34 0 60 27 60 61v135q0 22-22 22H42q-22 0-22-22V123c0-34 26-61 60-61Z" />
        </clipPath>
        <g clipPath="url(#unlock-tag)">
          <path className="unlock-glint" d="M-70 300L20 40h26L-44 300Z" fill="#fff" opacity=".45" />
        </g>
      </g>
      <circle cx="80" cy="30" r="24" fill="none" stroke="#7d848c" strokeWidth="7" />
      <circle cx="80" cy="30" r="24" fill="none" stroke="#e8ebee" strokeWidth="2.5" />
    </svg>
    </div>
  )
}

const bottomBar = () => document.querySelector<HTMLElement>('nav[aria-label="Main navigation"]')

function barHeight() {
  const top = bottomBar()?.getBoundingClientRect().top
  return top === undefined ? 0 : Math.max(0, window.innerHeight - top)
}

interface Shown {
  name: string
  line: string
}

/**
 * The one stage for anything unlocked: Home dims and the new thing is the hero, the rest are named under it. Settled
 * inside two seconds, and a tap settles it at once.
 */
export default function UnlockStage({ items, onClose }: { items: UnlockItem[]; onClose: () => void }) {
  const reduce = useReduceMotion()
  const [, navigate] = useLocation()
  const [settled, setSettled] = useState(false)
  const [chooser, setChooser] = useState(false)
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const records = useRecoveryStore((s) => s.celebratedMilestones)
  const caught = useRef(false)
  // Talk is never covered: the stage stops at the top of the bottom bar, and the bar stays live.
  const [bar, setBar] = useState(barHeight)
  useEffect(() => {
    const measure = () => setBar(barHeight())
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  // Nothing under the stage can be tabbed to or read out; the bottom bar stays as it was.
  useEffect(() => {
    if (chooser) return
    const covered: HTMLElement[] = []
    for (let node = bottomBar(); node?.parentElement && node.id !== 'root'; node = node.parentElement) {
      for (const other of node.parentElement.children) {
        if (other !== node && other instanceof HTMLElement && !other.inert) covered.push(other)
      }
    }
    for (const element of covered) element.inert = true
    return () => {
      for (const element of covered) element.inert = false
    }
  }, [chooser])

  const hero = items[0]!
  const tag = hero.kind === 'keytag' ? keytagsFromIds(hero.id)[0] : undefined

  useEffect(() => {
    if (items.some((item) => item.kind === 'achievement')) void loadAchievements().then(setAchievements)
  }, [items])

  /** The tag is on the ring now: Home's ring, the colour and the wave all follow from this. */
  const land = () => {
    if (caught.current) return
    caught.current = true
    haptics.light()
    if (tag) {
      useRecoveryStore.getState().celebrateMilestone({ id: pickupId(tag), type: 'keytag', milestone: tag.id, celebratedAtISO: new Date().toISOString() })
    }
  }
  const settle = () => {
    setSettled(true)
    land()
  }

  // Any sheet or drawer ends it, whether or not it takes focus: nothing is ever shared with, or laid over, one.
  useEffect(() => {
    if (chooser) return
    const yieldToSheet = () => {
      const sheets = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')]
      if (!sheets.some((sheet) => !sheet.closest('[data-testid="unlock-stage"]'))) return
      land()
      onClose()
    }
    const watch = new MutationObserver(yieldToSheet)
    watch.observe(document.body, { childList: true, subtree: true })
    yieldToSheet()
    return () => watch.disconnect()
    // land and onClose do the same whichever render they come from.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chooser])

  useEffect(() => {
    const timer = window.setTimeout(land, reduce ? 0 : CATCH_MS)
    return () => window.clearTimeout(timer)
    // One landing for one stage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const describe = (item: UnlockItem): Shown | null => {
    if (item.kind === 'keytag') {
      const spec = keytagsFromIds(item.id)[0]!
      return { name: `${keytagLabel(spec)} keytag`, line: 'On your ring, with a seed for your garden.' }
    }
    if (item.kind === 'scene') {
      const scene = SCENES.find((each) => each.id === item.id)
      return scene ? { name: scene.name, line: 'A new background.' } : null
    }
    if (item.kind === 'year') return { name: 'Another year of sky', line: 'A new star on your background.' }
    const achievement = achievements.find((each) => each.id === item.id)
    return achievement ? { name: achievementText(achievement, 'title'), line: achievementText(achievement, 'description') } : null
  }

  const shown = describe(hero)
  const others = items.slice(1).flatMap((item) => describe(item)?.name ?? [])
  const scene = hero.kind === 'scene' ? (hero.id as SceneId) : undefined

  const see = () => {
    land()
    if (hero.kind === 'scene' || hero.kind === 'year') return setChooser(true)
    onClose()
    if (hero.kind === 'achievement') navigate('/achievements')
    else window.dispatchEvent(new CustomEvent(OPEN_KEYTAGS, { detail: hero.id }))
  }

  if (chooser) {
    return (
      <Suspense fallback={null}>
        <ColourSheet open toScene onOpenChange={(open) => !open && onClose()} />
      </Suspense>
    )
  }

  const close = () => {
    land()
    onClose()
  }

  return (
    <Dialog.Root open modal={false} onOpenChange={(open) => !open && close()}>
      <Dialog.Portal>
        <Dialog.Content
          className="unlock-stage fixed inset-x-0 top-0 z-50 flex flex-col items-center overflow-y-auto overflow-x-hidden px-6 pb-4 pt-[calc(1.25rem+env(safe-area-inset-top))] text-center text-foreground focus:outline-none"
          style={{ bottom: bar }}
          // A tap on the bottom bar goes where it says; leaving Home ends the moment.
          onInteractOutside={(event) => event.preventDefault()}
          data-testid="unlock-stage"
          data-settled={settled || reduce || undefined}
          data-reduce={reduce || undefined}
          onPointerDown={settle}
          onOpenAutoFocus={(event) => {
            // The stage itself takes focus, so its name is read before the buttons.
            event.preventDefault()
            ;(event.currentTarget as HTMLElement).focus()
          }}
        >
          <CloseOnBack />
          <div className="my-auto flex w-full max-w-sm shrink-0 flex-col items-center">
            <div className="relative grid place-items-center" data-ink-origin>
              <span className="unlock-light" aria-hidden="true" style={{ '--delay': `${CATCH_MS}ms` } as CSSProperties} />
              {tag ? <Tag tag={tag} /> : scene ? (
                <div className="unlock-rise h-[min(19rem,42dvh)] w-[min(12rem,60vw)] overflow-hidden rounded-3xl border border-border bg-background shadow-2xl">
                  <SceneArt id={scene} years={yearsAdded(records ?? {})} className="scene-bold size-full" />
                </div>
              ) : (
                <div className="unlock-rise grid size-36 place-items-center rounded-full bg-primary text-primary-foreground shadow-2xl">
                  <Award className="size-16" strokeWidth={1.5} aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="unlock-words mt-6 w-full">
              <Dialog.Title className="font-serif text-[min(2.25rem,10vw)] font-medium leading-[1.05] tracking-[-0.02em] [font-optical-sizing:auto]">
                {shown?.name ?? 'Something new'}
              </Dialog.Title>
              <Dialog.Description className="mt-2 text-base text-muted-foreground">
                {shown?.line} <span className="block text-sm">{format(new Date(), 'd MMMM yyyy')}</span>
              </Dialog.Description>
              {others.length > 0 && (
                <p className="mt-3 text-sm font-medium" data-testid="unlock-others">
                  Also new: {others.slice(0, 4).join(', ')}
                  {others.length > 4 ? ` and ${others.length - 4} more` : ''}
                </p>
              )}
              <div className="mt-6 flex w-full flex-col gap-2">
                <button type="button" onClick={see} className="min-h-12 rounded-full bg-primary px-6 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" data-testid="unlock-see">
                  See it
                </button>
                <button type="button" onClick={close} className="min-h-12 rounded-full bg-foreground/[0.08] px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" data-testid="unlock-not-now">
                  Not now
                </button>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
