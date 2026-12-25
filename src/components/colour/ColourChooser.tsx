import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { earnedKeytags, keytagsFromIds, type KeytagSpec } from '@/components/home/keytags'
import { ChoiceRow } from '@/components/settings/SettingRow'
import { useLocalClock } from '@/hooks/use-local-clock'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { isHex } from '@/lib/palette'
import { parseCleanDate } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import type { Settings } from '@/store/types'
import { chooseInk, LOOKS } from './ink'
import { OwnColour } from './OwnColour'
import { wave, type Point } from './wave'

const LOOK_NAMES = { graphite: 'Graphite', jade: 'Jade', berry: 'Berry', ocean: 'Ocean' } as const
const DEPTHS = [
  { value: 'none', label: 'None' },
  { value: 'soft', label: 'Soft' },
  { value: 'deep', label: 'Deep' },
] as const
/** Where "Your own colour" starts before the member has chosen one. */
const FIRST_OWN = '#5b8fd0'

const shortName = (tag: KeytagSpec) => (tag.glow ? 'Glow' : tag.name.charAt(0).toUpperCase() + tag.name.slice(1))

/** A keytag in miniature: its own colour, the hole and nothing else. */
function TagShape({ tag, className }: { tag: KeytagSpec; className?: string }) {
  return (
    <svg viewBox="0 0 28 36" aria-hidden="true" className={cn('h-9 w-7 shrink-0', className)}>
      <path d="M2 14a12 12 0 0 1 24 0v15q0 5-5 5H7q-5 0-5-5Z" fill={tag.colour} className="stroke-foreground/30" />
      <circle cx="14" cy="9" r="3" className="fill-background stroke-foreground/30" />
    </svg>
  )
}

const OPTION =
  'transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

/**
 * Making it yours: follow the keytags, hold one of them, one of the four looks, or your own colour, and how far it
 * reaches. Every choice is on at once; there is nothing to save and one tap back to following.
 */
export function ColourChooser() {
  const id = useId()
  const settings = useRecoveryStore((s) => s.settings)
  const updateSettings = useRecoveryStore((s) => s.updateSettings)
  const cleanDate = useRecoveryStore((s) => s.profile?.cleanDate)
  const now = useLocalClock()
  const reduce = useReduceMotion()
  // Where the finger last went down, for the wave to start from. A key press clears it: keys get a plain change.
  const finger = useRef<Point | null>(null)

  const clean = parseCleanDate(cleanDate, now.getTime())
  const earned = clean ? earnedKeytags(clean, now) : []
  const newest = earned.at(-1) ?? keytagsFromIds('welcome')[0]!
  const chosen = chooseInk(settings, newest.id)
  const held = chosen.source === 'tag' ? keytagsFromIds(chosen.colour)[0] : undefined
  // One of each colour: several years are all black. A held tag stays in view even if the count has moved.
  const byName = new Map([...earned, ...(held ? [held] : [])].map((tag) => [tag.name, tag]))
  const [ownOpen, setOwnOpen] = useState(() => chosen.source === 'custom')
  const ownShown = ownOpen && chosen.source === 'custom'

  const pick = (patch: Partial<Settings>, byKey = false) => {
    // Nothing to write, and nothing to animate, when it is already so.
    if (JSON.stringify({ ...settings, ...patch }) === JSON.stringify(settings)) return
    const change = () => flushSync(() => updateSettings(patch))
    const from = byKey ? null : finger.current
    if (from) wave(change, from, reduce)
    else change()
  }
  const press = (patch: Partial<Settings>) => {
    haptics.light()
    pick(patch)
  }

  return (
    <div
      className="space-y-5"
      data-testid="colour-chooser"
      onPointerDownCapture={(event) => {
        finger.current = { x: event.clientX, y: event.clientY }
      }}
      onKeyDownCapture={() => {
        finger.current = null
      }}
    >
      <fieldset className="min-w-0 space-y-4">
        <legend className="mb-2 font-semibold">Colour</legend>

        <button
          type="button"
          aria-pressed={chosen.source === 'keytag'}
          onClick={() => press({ ink: 'keytag' })}
          data-testid="colour-follow"
          className={cn(OPTION, 'flex min-h-16 w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-border bg-card px-4 py-3 text-left aria-pressed:border-primary')}
        >
          <TagShape tag={newest} />
          <span className="min-w-[min(8rem,100%)] flex-1 [overflow-wrap:anywhere]">
            <span className="block font-semibold">Follow my keytags</span>
            <span className="block text-sm text-muted-foreground" data-testid="colour-following">
              {chosen.source === 'keytag' ? `On your ${newest.name} keytag now.` : `Your newest is ${newest.name}.`}
            </span>
          </span>
          <Check className={cn('size-4 shrink-0 text-primary', chosen.source !== 'keytag' && 'invisible')} aria-hidden="true" />
        </button>

        {byName.size > 0 && (
          <div role="group" aria-labelledby={`${id}-tags`}>
            <p id={`${id}-tags`} className="mb-2 text-sm font-semibold text-muted-foreground">Hold on to one</p>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,4.25rem),1fr))] gap-1.5">
              {[...byName.values()].map((tag) => {
                const on = held?.name === tag.name
                return (
                  <button
                    key={tag.name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => press({ ink: 'tag', inkTag: tag.id })}
                    data-testid={`colour-tag-${tag.id}`}
                    className={cn(OPTION, 'flex min-h-[4.75rem] min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border border-transparent px-0.5 py-2 text-sm font-medium aria-pressed:border-primary aria-pressed:bg-card [overflow-wrap:anywhere]')}
                  >
                    <TagShape tag={tag} />
                    {shortName(tag)}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div role="group" aria-labelledby={`${id}-looks`}>
          <p id={`${id}-looks`} className="mb-2 text-sm font-semibold text-muted-foreground">Or a look</p>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-2">
            {LOOKS.map((look) => (
              <button
                key={look}
                type="button"
                data-ink={look}
                aria-pressed={chosen.source === look}
                onClick={() => press({ ink: look })}
                data-testid={`ink-${look}`}
                className={cn(OPTION, 'flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-3 text-left text-sm font-medium aria-pressed:border-primary [overflow-wrap:anywhere]')}
              >
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                  {chosen.source === look && <Check className="size-3.5" aria-hidden="true" />}
                </span>
                {LOOK_NAMES[look]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <button
            type="button"
            aria-pressed={chosen.source === 'custom'}
            aria-expanded={ownShown}
            onClick={() => {
              setOwnOpen(!ownShown)
              press({ ink: 'custom', inkColour: isHex(settings.inkColour) ? settings.inkColour : FIRST_OWN })
            }}
            data-testid="colour-own"
            className={cn(OPTION, 'flex min-h-14 w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 text-left font-semibold aria-pressed:border-primary')}
          >
            <span
              aria-hidden="true"
              className="size-7 shrink-0 rounded-full shadow-[inset_0_0_0_1px_hsl(var(--foreground)/0.3)]"
              style={{ background: isHex(settings.inkColour) ? settings.inkColour : FIRST_OWN }}
            />
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">Your own colour</span>
            <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground', ownShown && 'rotate-180')} aria-hidden="true" />
          </button>
          {ownShown && (
            <div className="pt-4">
              <OwnColour
                value={chosen.colour}
                depth={chosen.depth}
                highContrast={settings.highContrast}
                onPick={(inkColour, byKey) => pick({ ink: 'custom', inkColour }, byKey)}
              />
            </div>
          )}
        </div>
      </fieldset>

      <ChoiceRow
        id={`${id}-depth`}
        label="How far it reaches"
        value={chosen.depth}
        options={DEPTHS}
        onValueChange={(inkDepth) => pick({ inkDepth })}
        testId="ink-depth"
      />
    </div>
  )
}
