import { memo, useDeferredValue, useId, useRef, type ReactNode } from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { ArrowDown, Check } from 'lucide-react'
import { haptics } from '@/lib/haptics'
import { isStill } from '@/lib/motion'
import type { Look } from '@/store/types'
import {
  AGES,
  BROWS,
  BUILDS,
  CHESTS,
  CLOTHES,
  CLOTHES_COLOURS,
  EARRINGS,
  EYES,
  FACES,
  FACIAL_HAIRS,
  FRAMES,
  GLASSES,
  HAIR_COLOURS,
  HAIRS,
  HOLDING,
  IRISES,
  LIPS,
  LIPSTICKS,
  NOSES,
  PARTS,
  PATTERNS,
  SHAPES,
  SKINS,
  TATTOOS,
  WRAPS,
  isWrapped,
  resolve,
  type Colour,
  type Option,
} from './catalogue'
import { HeadPicture, StillPerson } from './Person'

type Part = keyof Look
type Change = (change: Partial<Look>) => void

const HEAD = '74 -22 284 276'
const BEARDED = '72 14 284 276'
const TOP = '60 236 316 307'
/** Nothing hanging over the clothes. */
const BARE: Partial<Look> = { hair: 'none', facialHair: 'none' }
const EYES_VIEW = '160 108 140 136'
const MOUTH = '176 172 118 115'

const ITEM =
  'group relative flex flex-col items-center rounded-2xl text-center text-[0.8125rem] tracking-[-0.01em] font-medium leading-tight text-muted-foreground transition-[background-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [overflow-wrap:anywhere]'
const TILE =
  'look-solid min-h-24 justify-between px-0.5 pb-2 pt-1 data-[state=checked]:font-semibold data-[state=checked]:text-foreground data-[state=checked]:shadow-[0_0_0_3px_hsl(var(--foreground))] aria-pressed:font-semibold aria-pressed:text-foreground aria-pressed:shadow-[0_0_0_3px_hsl(var(--foreground))]'
const TICK = 'absolute grid size-[1.375rem] place-items-center rounded-full bg-foreground text-background ring-[2.5px] ring-background'
const TILES = 'grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-x-1.5 gap-y-2'

const PICTURE = 'block aspect-[1.03] w-full max-w-20 rounded-xl'

const Tick = () => <Check className="size-3.5" strokeWidth={3.5} aria-hidden="true" />

function Group({ label, note, aside, children }: { label: string; note?: string; aside?: ReactNode; children: (labelId: string) => ReactNode }) {
  const id = useId()
  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <p id={id} className="text-[0.9375rem] font-semibold text-foreground">
          {label}
          {note && <span className="block text-sm font-normal text-muted-foreground">{note}</span>}
        </p>
        {aside}
      </div>
      {children(id)}
    </div>
  )
}

interface ChoiceProps {
  label: string
  note?: string
  /** Beside the label. */
  aside?: ReactNode
  part: Part
  look: Look
  onChange: Change
}

function Choices({ label, note, aside, part, look, onChange, className, children }: ChoiceProps & { className: string; children: ReactNode }) {
  return (
    <Group label={label} note={note} aside={aside}>
      {(labelId) => (
        <RadioGroupPrimitive.Root
          aria-labelledby={labelId}
          value={resolve(look)[part]}
          onValueChange={(id) => {
            haptics.light()
            onChange({ [part]: id })
          }}
          className={className}
          data-testid={`avatar-${part}`}
        >
          {children}
        </RadioGroupPrimitive.Root>
      )}
    </Group>
  )
}

/** Each option drawn on their own figure, so they see it before they choose it. `shown` is what makes it visible in the picture. */
function Pictures({ options, view, body = false, shown, ...choice }: ChoiceProps & { options: readonly Option[]; view: string; body?: boolean; shown?: Partial<Look> }) {
  const Picture = body ? StillPerson : HeadPicture
  // The person changes first, then the small pictures of what else there is.
  const look = useDeferredValue(choice.look)
  return (
    <Choices {...choice} className={TILES}>
      {options.map(({ id, label }) => (
        <RadioGroupPrimitive.Item key={id} value={id} className={`${ITEM} ${TILE}`} data-testid={`avatar-${choice.part}-${id}`}>
          <Picture look={{ ...look, ...shown, [choice.part]: id }} view={view} className={PICTURE} />
          {label}
          <RadioGroupPrimitive.Indicator className={`${TICK} -right-1.5 -top-1.5`}><Tick /></RadioGroupPrimitive.Indicator>
        </RadioGroupPrimitive.Item>
      ))}
    </Choices>
  )
}

function Colours({ options, ...choice }: ChoiceProps & { options: readonly Colour[] }) {
  return (
    <Choices {...choice} className="grid grid-cols-[repeat(auto-fill,minmax(3.75rem,1fr))] gap-x-2 gap-y-3">
      {options.map(({ id, label, colour }) => (
        <RadioGroupPrimitive.Item key={id} value={id} className={`${ITEM} gap-1.5 data-[state=checked]:font-semibold data-[state=checked]:text-foreground`} data-testid={`avatar-${choice.part}-${id}`}>
          <span
            className="relative block size-11 rounded-full shadow-[inset_0_0_0_1.5px_rgba(128,128,128,.55)] ring-foreground ring-offset-[3px] ring-offset-background group-data-[state=checked]:ring-[3px]"
            style={{ background: colour }}
          >
            <RadioGroupPrimitive.Indicator className={`${TICK} -right-2 -top-2`}><Tick /></RadioGroupPrimitive.Indicator>
          </span>
          {label}
        </RadioGroupPrimitive.Item>
      ))}
    </Choices>
  )
}

/** Things that are there or not, any number at once. */
const MARKS: readonly { part: Part; view: string; shown?: Partial<Look> }[] = [
  { part: 'freckles', view: '160 128 130 126' },
  { part: 'lashes', view: EYES_VIEW },
  { part: 'nosering', view: '196 146 84 82' },
  { part: 'browcut', view: '160 100 110 107' },
  { part: 'neck', view: '146 208 124 120', shown: { facialHair: 'none', hair: 'crop' } },
]

function Marks({ look, onChange }: { look: Look; onChange: Change }) {
  return (
    <Group label="Small things" note="As many as you like">
      {(labelId) => (
        <div role="group" aria-labelledby={labelId} className={TILES}>
          {MARKS.map(({ part, view, shown }) => {
            const option = PARTS[part][1]
            if (!option) return null
            const on = resolve(look)[part] === option.id
            return (
              <button
                key={part}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  haptics.light()
                  onChange({ [part]: on ? 'none' : option.id })
                }}
                className={`${ITEM} ${TILE}`}
                data-testid={`avatar-${part}`}
              >
                <HeadPicture look={{ ...look, ...shown, [part]: option.id }} view={view} className={PICTURE} />
                {option.label}
                {on && <span className={`${TICK} -right-1.5 -top-1.5`}><Tick /></span>}
              </button>
            )
          })}
        </div>
      )}
    </Group>
  )
}

/** A wrap is cloth, so it starts in a colour of its own. One saved before there was a choice stays the colour of the hair. */
const clothFor = (look: Look): Partial<Look> => (isWrapped(look) || resolve(look).wrap !== 'hair' ? {} : { wrap: look.clothingColour === 'forest' ? 'oxblood' : 'forest' })

const TABS = [
  { id: 'body', label: 'Body' },
  { id: 'hair', label: 'Hair' },
  { id: 'face', label: 'Face' },
  { id: 'extras', label: 'Extras' },
  { id: 'clothes', label: 'Clothes' },
] as const
type Tab = (typeof TABS)[number]['id']
/** Where the face is what is being changed, so it is worth a closer look. */
const CLOSE: readonly string[] = ['hair', 'face', 'extras'] satisfies Tab[]

function TabChoices({ tab, look, onChange }: { tab: Tab; look: Look; onChange: Change }) {
  const both = { look, onChange }
  const colours = useRef<HTMLDivElement>(null)
  const toColours = (
    <button
      type="button"
      onClick={() => {
        colours.current?.querySelector<HTMLElement>('[role=radio][data-state=checked]')?.focus({ preventScroll: true })
        colours.current?.scrollIntoView({ block: 'start', behavior: isStill() ? 'auto' : 'smooth' })
      }}
      className="-my-3 flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-semibold text-foreground underline decoration-foreground/25 underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
      data-testid="button-hair-colours"
    >
      Colour
      <ArrowDown className="size-3.5" aria-hidden="true" />
    </button>
  )
  switch (tab) {
    case 'body': return (
      <>
        <Colours {...both} label="Skin" part="skin" options={SKINS} />
        <Pictures {...both} label="Age" part="age" options={AGES} view={HEAD} />
        <Pictures {...both} label="Face shape" part="shape" options={SHAPES} view="86 62 256 249" shown={isWrapped(look) ? BARE : { facialHair: 'none' }} />
        <Pictures {...both} label="Build" part="build" options={BUILDS} view="44 240 348 338" body shown={BARE} />
        <Pictures {...both} label="Chest" part="chest" options={CHESTS} view="98 270 240 233" body shown={BARE} />
      </>
    )
    case 'hair': return (
      <>
        <Pictures look={look} onChange={({ hair }) => onChange({ hair, ...(hair === 'headscarf' || hair === 'turban' ? clothFor(look) : {}) })} label="Hair or wrap" aside={toColours} part="hair" options={HAIRS} view={HEAD} shown={clothFor(look)} />
        <div ref={colours} className="scroll-mt-4 space-y-7">
          {isWrapped(look) && <Colours {...both} label="Wrap colour" part="wrap" options={WRAPS.map((wrap) => (wrap.id === 'hair' ? { ...wrap, colour: HAIR_COLOURS.find(({ id }) => id === resolve(look).hairColour)?.colour ?? '' } : wrap))} />}
          <Colours {...both} label={isWrapped(look) ? 'Hair colour' : 'Colour'} part="hairColour" options={HAIR_COLOURS} />
        </div>
      </>
    )
    case 'face': return (
      <>
        <Pictures {...both} label="Facial hair" part="facialHair" options={FACIAL_HAIRS} view={BEARDED} />
        <Pictures {...both} label="Expression" part="face" options={FACES} view={HEAD} />
        <Pictures {...both} label="Eyes" part="eyes" options={EYES} view={EYES_VIEW} />
        <Colours {...both} label="Eye colour" part="iris" options={IRISES} />
        <Pictures {...both} label="Eyebrows" part="brows" options={BROWS} view="160 88 140 136" />
        <Pictures {...both} label="Nose" part="nose" options={NOSES} view="186 128 112 109" />
        <Pictures {...both} label="Lips" part="lips" options={LIPS} view={MOUTH} />
        <Pictures {...both} label="Lipstick" part="lipstick" options={LIPSTICKS} view={MOUTH} />
      </>
    )
    case 'extras': return (
      <>
        <Pictures {...both} label="Glasses" part="glasses" options={GLASSES} view={HEAD} />
        {resolve(look).glasses !== 'none' && <Colours {...both} label="Frames" part="frames" options={FRAMES} />}
        <Marks {...both} />
        <Pictures {...both} label="Earrings" part="earring" options={EARRINGS} view="92 138 104 101" shown={{ hair: 'crop' }} note={look.hair === 'headscarf' ? 'Under the headscarf' : undefined} />
        <Pictures {...both} label="Tattoo" part="tattoo" options={TATTOOS} view="60 398 150 146" body shown={{ clothing: 'tee', holding: 'none' }} note={look.clothing === 'hoodie' || look.clothing === 'knit' ? 'Shows with a T-shirt or shirt on' : undefined} />
        <Pictures {...both} label="Holding" part="holding" options={HOLDING} view="206 190 240 233" body />
      </>
    )
    case 'clothes': return (
      <>
        <Pictures {...both} label="Top" part="clothing" options={CLOTHES} view={TOP} body shown={BARE} />
        <Colours {...both} label="Colour" part="clothingColour" options={CLOTHES_COLOURS} />
        <Pictures {...both} label="Pattern" part="pattern" options={look.clothing === 'shirt' ? PATTERNS.filter(({ id }) => id !== 'sun') : PATTERNS} view={TOP} body shown={BARE} />
      </>
    )
  }
}

interface LookPickerProps {
  look: Look
  onChange: Change
  label: string
  /** Whether what is being chosen is best seen close up. */
  onCloseUp: (close: boolean) => void
  className?: string
  listClassName?: string
  /** Wraps each tab's choices, when they scroll by themselves. */
  panel?: (tab: Tab, choices: ReactNode) => ReactNode
}

/** Everything about how someone looks, in five tabs. It reads no store: the page a friend opens uses it too. */
export const LookPicker = memo(function LookPicker({ look, onChange, label, onCloseUp, className = '', listClassName = '', panel = (_, choices) => choices }: LookPickerProps) {
  return (
    <TabsPrimitive.Root defaultValue="body" onValueChange={(tab) => onCloseUp(CLOSE.includes(tab))} className={className}>
      <TabsPrimitive.List aria-label={label} className={`look-solid flex flex-wrap rounded-[1.625rem] p-1 ${listClassName}`}>
        {TABS.map(({ id, label }) => (
          <TabsPrimitive.Trigger
            key={id}
            value={id}
            className="min-h-11 flex-auto rounded-full px-2.5 text-[0.9375rem] font-medium text-muted-foreground transition-[background-color,color] duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=active]:bg-foreground data-[state=active]:font-semibold data-[state=active]:text-background"
            data-testid={`avatar-tab-${id}`}
          >
            {label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {TABS.map(({ id }) => (
        <TabsPrimitive.Content key={id} value={id} tabIndex={-1}>
          {panel(id, <div className="space-y-7 pt-4"><TabChoices tab={id} look={look} onChange={(change) => {
            onCloseUp(CLOSE.includes(id) && !('tattoo' in change))
            onChange(change)
          }} /></div>)}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  )
})
