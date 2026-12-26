import { useEffect, useId, useState, type ReactNode } from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { Check } from 'lucide-react'
import { WritingStatus } from '@/components/WritingStatus'
import { describeFigure } from '@/components/avatar/describe'
import { Figure, KeepsakePicture } from '@/components/avatar/Figure'
import {
  CLOTHES,
  CLOTHES_COLOURS,
  DEFAULT_AVATAR,
  FACES,
  FACIAL_HAIRS,
  GLASSES,
  HAIR_COLOURS,
  HAIRS,
  SKINS,
  isWrapped,
  pick,
  type Colour,
  type Option,
} from '@/components/avatar/catalogue'
import { KEEPSAKES, toggleWearing } from '@/components/avatar/keepsakes'
import { SwitchRow } from '@/components/settings/SettingRow'
import { Section } from '@/components/ui/section'
import { haptics } from '@/lib/haptics'
import { useRecoveryStore } from '@/store'
import type { Avatar as AvatarParts } from '@/store/types'

type Part = Exclude<keyof AvatarParts, 'wearing'>

const HEAD = '20 26 120 96'
const HEAD_AND_HAIR = '14 4 132 150'
const BUST = '10 88 140 104'

const ITEM =
  'group relative flex flex-col items-center gap-2 rounded-2xl text-center text-[0.8125rem] font-medium leading-tight text-muted-foreground transition-[color,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=checked]:font-semibold data-[state=checked]:text-foreground [overflow-wrap:anywhere]'

/** Filled and ticked, so the choice never rests on colour. */
function Chosen({ className }: { className: string }) {
  return (
    <RadioGroupPrimitive.Indicator className={`absolute grid size-5 place-items-center rounded-full bg-foreground text-background ring-2 ring-background ${className}`}>
      <Check className="size-3" strokeWidth={3.5} aria-hidden="true" />
    </RadioGroupPrimitive.Indicator>
  )
}

interface PartChoiceProps {
  label: string
  part: Part
  value: string
  onChange: (part: Part, id: string) => void
}

function Choices({ label, part, value, onChange, className, children }: PartChoiceProps & { className: string; children: ReactNode }) {
  const labelId = useId()
  return (
    <div>
      <p id={labelId} className="mb-3 text-[0.9375rem] font-semibold text-foreground">
        {label}
      </p>
      <RadioGroupPrimitive.Root
        aria-labelledby={labelId}
        value={value}
        onValueChange={(id) => {
          haptics.light()
          onChange(part, id)
        }}
        className={className}
        data-testid={`avatar-${part}`}
      >
        {children}
      </RadioGroupPrimitive.Root>
    </div>
  )
}

/** Each option drawn on the member's own figure, so they see it before they choose it. */
function PictureChoice({ options, avatar, view, ...choice }: PartChoiceProps & { options: readonly Option[]; avatar: AvatarParts; view: string }) {
  return (
    <Choices {...choice} className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-x-3 gap-y-4">
      {options.map(({ id, label }) => (
        <RadioGroupPrimitive.Item key={id} value={id} className={ITEM} data-testid={`avatar-${choice.part}-${id}`}>
          <span className="block w-full overflow-hidden rounded-2xl bg-[#e9e3d5] ring-foreground ring-offset-2 ring-offset-background group-data-[state=checked]:ring-2">
            <Figure avatar={{ ...avatar, [choice.part]: id, wearing: [] }} view={view} className="block w-full" />
          </span>
          {label}
          <Chosen className="-right-2 -top-2" />
        </RadioGroupPrimitive.Item>
      ))}
    </Choices>
  )
}

function ColourChoice({ options, ...choice }: PartChoiceProps & { options: readonly Colour[] }) {
  return (
    <Choices {...choice} className="grid grid-cols-[repeat(auto-fill,minmax(3.75rem,1fr))] gap-x-2 gap-y-4">
      {options.map(({ id, label, colour }) => (
        <RadioGroupPrimitive.Item key={id} value={id} className={ITEM} data-testid={`avatar-${choice.part}-${id}`}>
          <span className="relative block size-11 rounded-full shadow-[inset_0_0_0_1px_rgba(128,128,128,.55)]" style={{ background: colour }}>
            <Chosen className="-right-1 -top-1" />
          </span>
          {label}
        </RadioGroupPrimitive.Item>
      ))}
    </Choices>
  )
}

const TABS = [
  { id: 'hair', label: 'Hair' },
  { id: 'face', label: 'Face' },
  { id: 'skin', label: 'Skin' },
  { id: 'clothes', label: 'Clothes' },
] as const

/** The member's figure and the drawer of things found along the way. Everything saves as it is chosen and stays on the phone. */
export default function Avatar() {
  const saved = useRecoveryStore((state) => state.avatar)
  const setAvatar = useRecoveryStore((state) => state.setAvatar)
  const keepsakes = useRecoveryStore((state) => state.keepsakes)
  const markKeepsakesSeen = useRecoveryStore((state) => state.markKeepsakesSeen)
  const onHome = useRecoveryStore((state) => state.settings.avatarOnHome ?? false)
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  const updateSettings = useRecoveryStore((state) => state.updateSettings)
  const [announcement, setAnnouncement] = useState('')
  const avatar = saved ?? DEFAULT_AVATAR
  // Seen as soon as the page opens, as the app may be closed from here. What arrived since the last visit says so until
  // this one ends; on a first visit nothing does, or everything would.
  const [openedAt] = useState(() => new Date().toISOString())
  // Discreet mode does not say what is new, so a visit then leaves it to be said later.
  useEffect(() => {
    if (!discreet) markKeepsakesSeen()
  }, [keepsakes, discreet, markKeepsakesSeen])

  const change = (part: Part, id: string) => setAvatar({ ...avatar, [part]: id })
  const found = KEEPSAKES.filter(({ id }) => Object.hasOwn(keepsakes, id))

  const visitedBefore = found.some(({ id }) => (keepsakes[id]?.seenAtISO ?? openedAt) < openedAt)

  const toggle = (id: string, label: string) => {
    const wearing = toggleWearing(avatar.wearing, id)
    haptics.light()
    setAvatar({ ...avatar, wearing })
    const putBack = avatar.wearing.filter((other) => other !== id && !wearing.includes(other))
    const back = KEEPSAKES.find((item) => item.id === putBack[0])?.label
    setAnnouncement(`${label} ${wearing.includes(id) ? 'on' : 'back in the drawer'}${back ? `, ${back.toLowerCase()} back in the drawer` : ''}`)
  }

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <header>
        <h1 className="font-serif text-[min(2.5rem,12vw)] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]">Avatar</h1>
        <p className="mt-3 text-base text-muted-foreground">A small paper you. It stays on this phone.</p>
      </header>

      {/* Stays in view while the member tries things on, where there is height for it. */}
      <div data-sticky-figure className="z-10 -mx-6 mt-3 flex justify-center bg-background py-3 [@media(min-height:600px)]:sticky [@media(min-height:600px)]:top-0">
        <Figure avatar={avatar} label={`Your avatar: ${describeFigure(avatar)}`} className="h-[clamp(140px,28vh,208px)] w-auto" />
      </div>

      <TabsPrimitive.Root defaultValue="hair" className="mt-3">
        <TabsPrimitive.List aria-label="Change your avatar" className="grid grid-cols-[repeat(auto-fit,minmax(4.25rem,1fr))] rounded-[1.75rem] bg-foreground/[0.06] p-1">
          {TABS.map(({ id, label }) => (
            <TabsPrimitive.Trigger
              key={id}
              value={id}
              className="min-h-11 rounded-full px-2 text-sm font-medium text-muted-foreground transition-[background-color,color] duration-150 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=active]:bg-foreground data-[state=active]:font-semibold data-[state=active]:text-background"
              data-testid={`avatar-tab-${id}`}
            >
              {label}
            </TabsPrimitive.Trigger>
          ))}
        </TabsPrimitive.List>
        <TabsPrimitive.Content value="hair" className="space-y-8 pt-6">
          <PictureChoice label="Hair or wrap" part="hair" value={pick(HAIRS, avatar.hair).id} options={HAIRS} avatar={avatar} view={HEAD_AND_HAIR} onChange={change} />
          <ColourChoice label="Colour" part="hairColour" value={pick(HAIR_COLOURS, avatar.hairColour).id} options={HAIR_COLOURS} onChange={change} />
        </TabsPrimitive.Content>
        <TabsPrimitive.Content value="face" className="space-y-8 pt-6">
          <PictureChoice label="Expression" part="face" value={pick(FACES, avatar.face).id} options={FACES} avatar={avatar} view={HEAD} onChange={change} />
          <PictureChoice label="Glasses" part="glasses" value={pick(GLASSES, avatar.glasses).id} options={GLASSES} avatar={avatar} view={HEAD} onChange={change} />
          <PictureChoice label="Facial hair" part="facialHair" value={pick(FACIAL_HAIRS, avatar.facialHair).id} options={FACIAL_HAIRS} avatar={avatar} view={HEAD} onChange={change} />
        </TabsPrimitive.Content>
        <TabsPrimitive.Content value="skin" className="pt-6">
          <ColourChoice label="Skin" part="skin" value={pick(SKINS, avatar.skin).id} options={SKINS} onChange={change} />
        </TabsPrimitive.Content>
        <TabsPrimitive.Content value="clothes" className="space-y-8 pt-6">
          <PictureChoice label="Top" part="clothing" value={pick(CLOTHES, avatar.clothing).id} options={CLOTHES} avatar={avatar} view={BUST} onChange={change} />
          <ColourChoice label="Colour" part="clothingColour" value={pick(CLOTHES_COLOURS, avatar.clothingColour).id} options={CLOTHES_COLOURS} onChange={change} />
        </TabsPrimitive.Content>
      </TabsPrimitive.Root>
      <div className="mt-6 min-h-5">{saved && <WritingStatus />}</div>

      <Section id="avatar-drawer" label="In the drawer" className="mt-8" testId="avatar-drawer">
        {found.length > 0 && (
          <ul>
            {found.map(({ id, label, from, view }) => {
              const on = avatar.wearing.includes(id)
              const covered = id === 'beanie' && on && isWrapped(avatar)
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(id, label)}
                    className="-mx-3 flex min-h-20 w-[calc(100%+1.5rem)] items-center gap-4 rounded-2xl px-3 py-2.5 text-left transition-colors duration-150 hover:bg-foreground/[0.04] active:bg-foreground/[0.07] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
                    data-testid={`keepsake-${id}`}
                  >
                    <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#e9e3d5]" aria-hidden="true">
                      <KeepsakePicture id={id} view={view} className="size-11" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif text-[1.1875rem] font-medium leading-snug text-foreground [font-optical-sizing:auto]">{label}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">
                        {covered ? 'Waiting while you wear a wrap' : from}
                        {!discreet && visitedBefore && (keepsakes[id]?.seenAtISO ?? openedAt) >= openedAt && '. New here.'}
                      </span>
                    </span>
                    <span className={`shrink-0 text-sm ${on ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
                      {on ? 'On you' : 'Put on'}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground" data-testid="avatar-drawer-note">
          {found.length < KEEPSAKES.length
            ? 'Other things turn up in their own time. What you find is yours to keep, whatever happens to your clean date.'
            : 'That is everything in the drawer. It is yours to keep, whatever happens to your clean date.'}
        </p>
        <p className="sr-only" role="status">
          {announcement}
        </p>
      </Section>

      <Section id="avatar-home" label="On Home" className="mt-9">
        <SwitchRow
          id="avatar-on-home"
          label="Show it on Home"
          description={discreet ? 'Hidden while discreet mode is on' : 'Small, beside your days. Never in discreet mode.'}
          checked={onHome}
          onCheckedChange={(avatarOnHome) => updateSettings({ avatarOnHome })}
          testId="switch-avatar-home"
        />
      </Section>
    </div>
  )
}
