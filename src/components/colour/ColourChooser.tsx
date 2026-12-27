import { SCENES, sceneToShow } from '@/lib/scenes'
import { SceneChoice } from '@/components/scenes/SceneChoice'
import { useId, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { Check, ChevronLeft, ChevronRight, Mountain, Pipette } from 'lucide-react'
import { earnedKeytags, keytagsFromIds, type KeytagSpec } from '@/components/home/keytags'
import { ChoiceRow } from '@/components/settings/SettingRow'
import { WritingStatus } from '@/components/WritingStatus'
import { useLocalClock } from '@/hooks/use-local-clock'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { isHex, palette, type Scheme } from '@/lib/palette'
import { getCleanDays, parseCleanDate } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useRecoveryStore, waitForSave } from '@/store'
import type { Settings } from '@/store/types'
import { chooseInk, LOOKS, type Ink } from './ink'
import { OwnColour } from './OwnColour'
import { lastFinger, wave } from './wave'

const LOOK_NAMES = { graphite: 'Graphite', jade: 'Jade', berry: 'Berry', ocean: 'Ocean' } as const
const DEPTHS = [
  { value: 'none', label: 'None' },
  { value: 'soft', label: 'Soft' },
  { value: 'deep', label: 'Deep' },
] as const
/** Where "Your own colour" starts before the member has chosen one. */
const FIRST_OWN = '#5b8fd0'

const shortName = (tag: KeytagSpec) => (tag.glow ? 'Glow' : tag.name.charAt(0).toUpperCase() + tag.name.slice(1))

function subscribeScheme(changed: () => void) {
  const observer = new MutationObserver(changed)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}
const readScheme = (): Scheme => (document.documentElement.classList.contains('light') ? 'light' : 'dark')

/** A keytag in miniature: its own colour, the hole and nothing else. The edge keeps black in view on a dark page. */
function TagShape({ fill, className }: { fill: string; className?: string }) {
  return (
    <svg viewBox="0 0 28 36" aria-hidden="true" className={cn('h-9 w-7 shrink-0', className)}>
      <path d="M2 14a12 12 0 0 1 24 0v15q0 5-5 5H7q-5 0-5-5Z" style={{ fill }} strokeWidth="1.5" className="stroke-foreground/70" />
      <circle cx="14" cy="9" r="3" className="fill-background stroke-foreground/70" />
    </svg>
  )
}

/**
 * The one mark of what is chosen: a tick in a filled disc, so it doesn't rest on colour. Full-width rows also show
 * the empty ring, so they read as choices before anything is picked.
 */
function Mark({ on, ring = false, className }: { on: boolean; ring?: boolean; className?: string }) {
  if (!on && !ring) return null
  return (
    <span
      aria-hidden="true"
      data-chosen={on || undefined}
      className={cn('grid size-6 shrink-0 place-items-center rounded-full', on ? 'bg-foreground text-background' : 'border-2 border-foreground/40', className)}
    >
      {on && <Check className="size-4" strokeWidth={3} />}
    </span>
  )
}

/**
 * A corner of Home wearing the colour, ahead of the app itself. A picture rather than words to read, so it holds its
 * size at large text and leaves the choices their room. Beside the picker it grows into whatever is spare.
 */
function Preview({ colour, days, ink, highContrast, tall }: { colour: string; days: number; ink: Ink; highContrast: boolean; tall: boolean }) {
  const scheme = useSyncExternalStore(subscribeScheme, readScheme)
  return (
    <div className={cn('mx-auto flex w-full max-w-lg flex-col px-[min(1.25rem,5vw)] pb-3 [@container(max-height:28rem)]:[zoom:0.75]', tall ? 'flex-[1_100_128px] justify-center' : 'shrink-0')}>
      <div
        aria-hidden="true"
        data-testid="colour-preview"
        className={cn('flex items-stretch gap-[12px] overflow-hidden rounded-[24px] border border-border bg-background p-[12px] shadow-[0_10px_24px_-18px_rgba(0,0,0,.6)]', tall ? 'max-h-[200px] min-h-[116px] flex-1' : 'h-[116px]')}
        style={palette(colour, ink.depth, scheme, highContrast).vars}
      >
        <div className={cn('flex min-w-0 flex-1 flex-col', tall ? 'justify-evenly' : 'justify-between')}>
          <span className={cn('truncate font-serif font-medium leading-none tracking-tight text-primary', tall ? 'text-[56px]' : 'text-[44px]')}>{days.toLocaleString()}</span>
          <span className="text-[13px] font-semibold leading-none text-foreground">{days === 1 ? 'day clean' : 'days clean'}</span>
          <span className="flex items-center gap-[6px]">
            <span className="rounded-full bg-primary px-[12px] py-[5px] text-[12px] font-semibold leading-none text-primary-foreground">Home</span>
            <span className="text-[12px] font-medium leading-none text-muted-foreground">Garden</span>
          </span>
        </div>
        <div className="flex w-[104px] shrink-0 flex-col items-center justify-between rounded-[16px] bg-card py-[8px]">
          <TagShape fill="hsl(var(--primary))" className={tall ? 'h-0 min-h-[44px] w-[62px] flex-1' : 'h-[44px] w-[34px]'} />
          <span className="rounded-full bg-primary px-[14px] py-[7px] text-[13px] font-semibold leading-none text-primary-foreground">Button</span>
        </div>
      </div>
    </div>
  )
}

const OPTION =
  'rounded-2xl border-2 bg-card transition-transform duration-150 active:scale-[0.97] aria-pressed:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [overflow-wrap:anywhere]'
const ROW = 'flex min-h-16 w-full flex-wrap items-center gap-x-3 gap-y-1 border-border px-4 py-3 text-left'
const GROUP = 'mb-2 text-[0.9375rem] font-semibold text-foreground/85'

/**
 * Making it yours: follow the keytags, keep one of them, one of the four looks, or your own colour, and how far it
 * reaches. Every choice is on at once; there is nothing to save and one tap back to following.
 */
export function ColourChooser({ onDone, toScene }: { onDone: () => void; toScene?: boolean }) {
  const id = useId()
  const settings = useRecoveryStore((s) => s.settings)
  const updateSettings = useRecoveryStore((s) => s.updateSettings)
  const cleanDate = useRecoveryStore((s) => s.profile?.cleanDate)
  const now = useLocalClock()
  const reduce = useReduceMotion()
  const clean = parseCleanDate(cleanDate, now.getTime())
  const earned = clean ? earnedKeytags(clean, now) : []
  const newest = earned.at(-1) ?? keytagsFromIds('welcome')[0]!
  const chosen = chooseInk(settings, newest.id)
  const held = chosen.source === 'tag' ? keytagsFromIds(chosen.colour)[0] : undefined
  // One of each colour: several years are all black. A kept tag stays in view even if the count has moved.
  const byName = new Map([...earned, ...(held ? [held] : [])].map((tag) => [tag.name, tag]))
  const records = useRecoveryStore((s) => s.celebratedMilestones)
  const behind = sceneToShow(settings.scene, records ?? {})
  const sceneName = settings.scene === 'none' ? 'None' : (SCENES.find((scene) => scene.id === behind)?.name ?? 'Opens at 1 day')
  const own = isHex(settings.inkColour) ? settings.inkColour : FIRST_OWN
  // 'back' is the choices again, with focus returned to the row that was left.
  const [view, setView] = useState<'all' | 'own' | 'scenes' | 'back' | 'back-from-scenes'>(toScene ? 'scenes' : 'all')
  // What the sliders are showing before the finger lifts, and the saved colour it was dragged from.
  const [draft, setDraft] = useState<{ from: string; hex: string } | null>(null)
  const shown = view === 'own' && draft?.from === chosen.colour ? draft.hex : chosen.colour

  const pick = (patch: Partial<Settings>, byKey = false) => {
    // Nothing to write, and nothing to animate, when it is already so.
    if (JSON.stringify({ ...settings, ...patch }) === JSON.stringify(settings)) return
    const change = () => flushSync(() => updateSettings(patch))
    const from = byKey ? null : lastFinger()
    if (from) wave(change, from, reduce)
    else change()
  }
  const press = (patch: Partial<Settings>) => {
    haptics.light()
    pick(patch)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col [container-type:size]" data-testid="colour-chooser">
      <Preview colour={shown} days={getCleanDays(cleanDate, now.getTime()) ?? 0} ink={chosen} highContrast={settings.highContrast} tall={view === 'own'} />

      {/* The picker is held to the bottom, where the thumb is. */}
      <div
        className={cn('mx-auto min-h-0 w-full max-w-lg overflow-y-auto overscroll-contain border-t border-border px-[min(1.25rem,5vw)] pb-4 pt-4', view === 'own' ? 'mt-auto flex-[0_1_auto]' : 'flex-1')}
        data-testid="colour-choices"
      >
        {view === 'scenes' ? (
          <SceneChoice onPick={(scene) => press({ scene })} autoFocus />
        ) : view === 'own' ? (
          <OwnColour
            value={chosen.colour}
            onPreview={(hex) => setDraft({ from: chosen.colour, hex })}
            onPick={(inkColour, byKey) => pick({ ink: 'custom', inkColour }, byKey)}
          />
        ) : (
          <div className="space-y-5">
            <button type="button" aria-pressed={chosen.source === 'keytag'} onClick={() => press({ ink: 'keytag' })} data-testid="colour-follow" className={cn(OPTION, ROW)}>
              <TagShape fill={newest.colour} />
              <span className="min-w-[min(8rem,100%)] flex-1">
                <span className="block font-semibold">Follow my keytags</span>
                <span className="block text-[0.9375rem] text-foreground/80" data-testid="colour-following">
                  {chosen.source === 'keytag' ? `On your ${newest.name} keytag now.` : `Your newest is ${newest.name}.`}
                </span>
              </span>
              <Mark on={chosen.source === 'keytag'} ring />
            </button>

            {byName.size > 0 && (
              <div role="group" aria-labelledby={`${id}-tags`}>
                <p id={`${id}-tags`} className={GROUP}>Keep one of your keytags</p>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,5.5rem),1fr))] gap-2">
                  {[...byName.values()].map((tag) => {
                    const on = held?.name === tag.name
                    return (
                      <button
                        key={tag.name}
                        type="button"
                        aria-pressed={on}
                        onClick={() => press({ ink: 'tag', inkTag: tag.id })}
                        data-testid={`colour-tag-${tag.id}`}
                        className={cn(OPTION, 'relative flex min-h-[5rem] min-w-0 flex-col items-center justify-center gap-1 border-transparent px-0.5 py-2 text-[0.9375rem] font-medium')}
                      >
                        <TagShape fill={tag.colour} />
                        {shortName(tag)}
                        <Mark on={on} className="absolute right-1 top-1 size-5" />
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div role="group" aria-labelledby={`${id}-looks`}>
              <p id={`${id}-looks`} className={GROUP}>Or a look</p>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-2">
                {LOOKS.map((look) => (
                  <button
                    key={look}
                    type="button"
                    data-ink={look}
                    aria-pressed={chosen.source === look}
                    onClick={() => press({ ink: look })}
                    data-testid={`ink-${look}`}
                    className={cn(OPTION, 'flex min-h-12 items-center gap-2 border-border px-3 text-left text-[0.9375rem] font-medium')}
                  >
                    <span aria-hidden="true" className="size-5 shrink-0 rounded-full bg-primary shadow-[inset_0_0_0_1px_hsl(var(--foreground)/0.3)]" />
                    <span className="min-w-0 flex-1">{LOOK_NAMES[look]}</span>
                    <Mark on={chosen.source === look} className="size-5" />
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              autoFocus={view === 'back'}
              aria-pressed={chosen.source === 'custom'}
              onClick={() => {
                press({ ink: 'custom', inkColour: own })
                setDraft(null)
                setView('own')
              }}
              data-testid="colour-own"
              className={cn(OPTION, ROW, 'font-semibold')}
            >
              {/* The colour itself only while it is the one worn, so it never looks chosen when it isn't. */}
              {chosen.source === 'custom'
                ? <span aria-hidden="true" className="size-7 shrink-0 rounded-full shadow-[inset_0_0_0_1px_hsl(var(--foreground)/0.3)]" style={{ background: own }} />
                : <Pipette className="size-6 shrink-0 text-foreground/80" aria-hidden="true" />}
              <span className="min-w-[min(8rem,100%)] flex-1">Your own colour</span>
              <ChevronRight className="size-5 shrink-0 text-foreground/70" aria-hidden="true" />
              <Mark on={chosen.source === 'custom'} ring />
            </button>

            <button type="button" autoFocus={view === 'back-from-scenes'} onClick={() => setView('scenes')} data-testid="colour-scenes" className={cn(OPTION, ROW, 'font-semibold')}>
              <Mountain className="size-6 shrink-0 text-foreground/80" aria-hidden="true" />
              <span className="min-w-[min(8rem,100%)] flex-1">
                <span className="block">Background</span>
                <span className="block text-[0.9375rem] font-normal text-foreground/80" data-testid="colour-scene-now">{sceneName}</span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-foreground/70" aria-hidden="true" />
            </button>

            <ChoiceRow
              id={`${id}-depth`}
              label="How far it reaches"
              value={chosen.depth}
              options={DEPTHS}
              onValueChange={(inkDepth) => pick({ inkDepth })}
              testId="ink-depth"
            />
          </div>
        )}
      </div>

      {/* A container's rem is the text size: at large text the "Saved" line makes way, so there is room to choose.
          A failed save still shows. */}
      <div className="mx-auto flex w-full max-w-lg shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border px-[min(1.25rem,5vw)] pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 [@container(max-height:28rem)]:[&>[data-testid=write-status]]:hidden">
        {(view === 'own' || view === 'scenes') && (
          <button
            type="button"
            autoFocus={view === 'own'}
            onClick={() => setView(view === 'own' ? 'back' : 'back-from-scenes')}
            data-testid="colour-back"
            aria-label="Back to all choices"
            className="flex min-h-12 items-center gap-1 rounded-full bg-foreground/[0.08] px-[min(1rem,3.5vw)] font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
            Back
          </button>
        )}
        {view !== 'own' && view !== 'scenes' && <WritingStatus />}
        <button
          type="button"
          onClick={async () => {
            if (await waitForSave()) onDone()
          }}
          data-testid="button-colour-done"
          className="ml-auto min-h-12 rounded-full bg-primary px-[min(1.5rem,6vw)] font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Done
        </button>
      </div>
    </div>
  )
}
