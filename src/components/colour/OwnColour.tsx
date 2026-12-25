import { useId, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { hexOf, isHex, nudged, oklchOf, palette, type Depth, type Scheme } from '@/lib/palette'
import { FIELD } from '@/components/ui/field-styles'

// Every pick from the sliders sits at one lightness, mid enough to be read in either theme without being moved far.
const LIGHTNESS = 0.65
const FULL = 0.13
const HUES = [
  [15, 'pink'], [40, 'red'], [75, 'orange'], [110, 'yellow'], [165, 'green'], [215, 'teal'], [275, 'blue'], [330, 'purple'], [360, 'pink'],
] as const

const hueName = (hue: number) => HUES.find(([below]) => hue < below)?.[1] ?? 'pink'
const track = (stops: string[]) => ({ '--track': `linear-gradient(to right, ${stops.join(', ')})` })

function subscribeScheme(changed: () => void) {
  const observer = new MutationObserver(changed)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}
const readScheme = (): Scheme => (document.documentElement.classList.contains('light') ? 'light' : 'dark')

/** Where the sliders sit for a colour. */
function dials(hex: string) {
  const { c, h } = oklchOf(hex)
  return { hue: Math.round(h) % 360, strength: c < 0.012 ? 0 : Math.round(Math.min(1, c / FULL) * 100) }
}

interface OwnColourProps {
  value: string
  depth: Depth
  highContrast: boolean
  /** `byKey` picks take no wave: a key held down would set one off per step. */
  onPick: (hex: string, byKey: boolean) => void
}

/**
 * Hue and strength, or a colour code. The preview follows the finger; the app takes the colour as the finger lifts,
 * so a drag never writes the whole store sixty times a second.
 */
export function OwnColour({ value, depth, highContrast, onPick }: OwnColourProps) {
  const id = useId()
  const scheme = useSyncExternalStore(subscribeScheme, readScheme)
  // `from` is the saved colour these sliders were set from: a change made elsewhere resets them.
  const [draft, setDraft] = useState(() => ({ from: value, hex: value, ...dials(value) }))
  const [typed, setTyped] = useState<string | null>(null)
  const [wrong, setWrong] = useState(false)
  if (draft.from !== value) setDraft({ ...(draft.hex === value ? draft : dials(value)), from: value, hex: value })

  const move = (next: { hue?: number; strength?: number }) => {
    const hue = next.hue ?? draft.hue
    const strength = next.strength ?? draft.strength
    setDraft({ from: value, hue, strength, hex: hexOf(LIGHTNESS, (strength / 100) * FULL, hue) })
  }
  const commit = (hex: string, byKey: boolean) => {
    if (hex !== value) onPick(hex, byKey)
  }
  const takeTyped = (byKey: boolean) => {
    if (typed === null) return
    const hex = `#${typed.trim().replace(/^#/, '').toLowerCase()}`
    if (!isHex(hex)) return setWrong(true)
    setWrong(false)
    setTyped(null)
    setDraft({ from: value, hex, ...dials(hex) })
    commit(hex, byKey)
  }

  const moved = nudged(draft.hex)
  const sliders = [
    { key: 'hue' as const, label: 'Hue', max: 359, text: hueName(draft.hue), stops: Array.from({ length: 13 }, (_, i) => hexOf(0.68, 0.12, i * 30)) },
    { key: 'strength' as const, label: 'Strength', max: 100, text: `${draft.strength}%`, stops: [0, 0.25, 0.5, 0.75, 1].map((s) => hexOf(0.68, s * FULL, draft.hue)) },
  ]

  return (
    <div className="space-y-4" data-testid="own-colour" data-vaul-no-drag>
      {/* A page in miniature that wears the colour itself, ahead of the app. */}
      <div
        aria-hidden="true"
        data-testid="colour-preview"
        className="rounded-3xl border border-border bg-background p-3 [overflow-wrap:anywhere]"
        style={palette(draft.hex, depth, scheme, highContrast).vars}
      >
        <p className="px-1 pb-3 pt-1 font-serif text-[min(2.25rem,11vw)] font-medium leading-none tracking-tight text-primary">Today</p>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card p-3">
          <p className="min-w-0 text-sm text-muted-foreground">This is how words read.</p>
          <span className="inline-flex min-h-9 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">A button</span>
        </div>
      </div>

      {sliders.map((slider) => (
        <div key={slider.key}>
          <label htmlFor={`${id}-${slider.key}`} className="flex flex-wrap justify-between gap-x-3 text-sm font-semibold">
            {slider.label}
            <span aria-hidden="true" className="font-medium text-muted-foreground first-letter:uppercase">{slider.text}</span>
          </label>
          <input
            id={`${id}-${slider.key}`}
            type="range"
            min={0}
            max={slider.max}
            value={draft[slider.key]}
            aria-valuetext={slider.text}
            onChange={(event) => {
              const at = Number(event.target.value)
              move(slider.key === 'hue' ? { hue: at } : { strength: at })
            }}
            onPointerUp={() => commit(draft.hex, false)}
            // The page took the touch to scroll: whatever the slider jumped to on the way wasn't meant.
            onPointerCancel={() => setDraft({ from: value, hex: value, ...dials(value) })}
            onKeyUp={() => commit(draft.hex, true)}
            onBlur={() => commit(draft.hex, true)}
            className="colour-range"
            style={{ ...track(slider.stops), '--thumb': draft.hex } as CSSProperties}
            data-testid={`range-${slider.key}`}
          />
        </div>
      ))}

      <div>
        <label htmlFor={`${id}-hex`} className="mb-1.5 block text-sm font-semibold">Or a colour code</label>
        <input
          id={`${id}-hex`}
          value={typed ?? draft.hex}
          onChange={(event) => {
            setTyped(event.target.value)
            setWrong(false)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') takeTyped(true)
          }}
          onBlur={() => takeTyped(true)}
          maxLength={7}
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={wrong}
          aria-describedby={`${id}-note`}
          className={FIELD}
          data-testid="input-hex"
        />
      </div>

      <p id={`${id}-note`} role="status" className="text-sm text-muted-foreground empty:hidden" data-testid="colour-note">
        {wrong
          ? 'A code is six letters or numbers, like #2f6fdb.'
          : moved
            ? `That one is very ${moved}, so it’s nudged a little to keep words readable.`
            : ''}
      </p>
    </div>
  )
}
