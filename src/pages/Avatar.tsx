import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react'
import { Check } from 'lucide-react'
import { WritingStatus } from '@/components/WritingStatus'
import { patchSpots, rimFor } from '@/components/avatar/art'
import { beltTags } from '@/components/avatar/belt'
import { DEFAULT_AVATAR, isWrapped } from '@/components/avatar/catalogue'
import { describeFigure } from '@/components/avatar/describe'
import { initialsOf, type Friend } from '@/components/avatar/friends'
import { FriendSheet } from '@/components/avatar/FriendSheet'
import { KEEPSAKES, toggleWearing } from '@/components/avatar/keepsakes'
import { LookPicker } from '@/components/avatar/LookPicker'
import { KeepsakePicture, Patch, Person } from '@/components/avatar/Person'
import { useFriends } from '@/components/avatar/useFriends'
import { keytagLabel } from '@/components/home/keytags'
import { SwitchRow } from '@/components/settings/SettingRow'
import { PAGE_TITLE } from '@/components/ui/page-title'
import { Section } from '@/components/ui/section'
import { useRecordings, useVoicePlayer, voiceToPlay } from '@/components/voices/useVoices'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { useRecoveryStore } from '@/store'
import type { Look } from '@/store/types'

/** Head to belt, and closer for the face: x, y, width, height in the drawing. */
const WHOLE = [0, -26, 430, 640] as const
const CLOSER = [0, -26, 430, 430] as const
/** How far from a patch a finger can land and still mean it, in pixels. */
const NEAR = 30

/** The member's figure, the friends whose voices they keep, and the drawer of things found along the way. Everything saves as it is chosen and stays on the phone. */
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

  const reduce = useReduceMotion()
  const cleanDate = useRecoveryStore((state) => state.profile?.cleanDate)
  const seeds = useRecoveryStore((state) => state.garden.seeds)
  const tags = useMemo(() => beltTags(cleanDate, seeds, new Date(openedAt)), [cleanDate, seeds, openedAt])
  const change = useCallback((change: Partial<Look>) => setAvatar({ ...avatar, ...change }), [avatar, setAvatar])
  const shownTags = discreet ? [] : tags
  const { friends } = useFriends()
  // Kept after their last voice is removed, so the sheet can say so and close when the member is ready.
  const [opened, setOpened] = useState<Friend | null>(null)
  const openKey = opened?.key
  const [sheetOpen, setSheetOpen] = useState(false)
  const openFriend = friends.findIndex(({ key }) => key === openKey)
  const friend = friends[openFriend] ?? (opened && { ...opened, notes: [], looks: [] })
  // The next voice from each friend is ready before it is asked for: a phone only plays a sound straight from a tap.
  // One missing from the phone is passed over for another of theirs.
  const recordings = useRecordings((loaded) => [...new Set(friends.flatMap(({ key, notes }) => {
    if (key === openKey) return notes
    const missing = notes.filter(({ mediaId }) => loaded.get(mediaId) === 'missing')
    return [...missing, voiceToPlay(notes.filter((note) => !missing.includes(note)), null)]
  }).flatMap((note) => note?.mediaId ?? []))])
  const player = useVoicePlayer(recordings)
  const { stop } = player
  const hear = (each: Friend) => {
    haptics.light()
    setOpened(each)
    setSheetOpen(true)
    const note = voiceToPlay(each.notes.filter(({ mediaId }) => recordings.get(mediaId) !== 'missing'), null)
    if (note && !(player.playing && player.activeId === note.id)) player.toggle(note)
  }
  const showSheet = (open: boolean) => {
    if (!open) stop()
    setSheetOpen(open)
  }
  const [closeUp, setCloseUp] = useState(false)
  const stage = closeUp ? CLOSER : WHOLE
  const spots = patchSpots(avatar, avatar.wearing)
  // The patches on the figure answer a tap too. The same buttons below it are what a keyboard or a screen reader uses.
  const tapFigure = (event: MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const [x, y, width, height] = stage
    const scale = Math.min(box.width / width, box.height / height)
    const left = box.left + (box.width - width * scale) / 2
    const top = box.bottom - height * scale
    const distances = spots.slice(0, friends.length).map(([px, py]) => Math.hypot(left + (px - x) * scale - event.clientX, top + (py - y) * scale - event.clientY))
    const nearest = distances.indexOf(Math.min(...distances))
    const tapped = friends[nearest]
    if (tapped && (distances[nearest] ?? NEAR) < NEAR) hear(tapped)
  }

  const found = KEEPSAKES.filter(({ id }) => Object.hasOwn(keepsakes, id))

  const visitedBefore = found.some(({ id }) => (keepsakes[id]?.seenAtISO ?? openedAt) < openedAt)

  const toggle = (id: string, label: string) => {
    const wearing = toggleWearing(avatar.wearing, id)
    haptics.light()
    setCloseUp(false)
    setAvatar({ ...avatar, wearing })
    const putBack = avatar.wearing.filter((other) => other !== id && !wearing.includes(other))
    const back = KEEPSAKES.find((item) => item.id === putBack[0])?.label
    setAnnouncement(`${label} ${wearing.includes(id) ? 'on' : 'back in the drawer'}${back ? `, ${back.toLowerCase()} back in the drawer` : ''}`)
  }

  return (
    <div className="mx-auto max-w-2xl px-[min(1.5rem,6vw)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <header>
        <h1 className={PAGE_TITLE}>Avatar</h1>
        <p className="mt-3 text-base text-muted-foreground">Make it look like you. It stays on this phone.</p>
      </header>

      {/* Stays in view while the member tries things on, where there is height for it. */}
      <div data-sticky-figure className="z-10 -mx-[min(1.5rem,6vw)] mb-5 mt-5 [@media(min-height:600px)]:sticky [@media(min-height:600px)]:top-0">
        <div className="person-wall h-[clamp(176px,36dvh,340px)] overflow-hidden rounded-b-3xl shadow-[0_8px_24px_rgba(0,0,0,.18)]" onClick={tapFigure}>
          <Person
            look={avatar}
            wearing={avatar.wearing}
            tags={shownTags.map((tag) => tag.colour)}
            patches={friends.map(({ look, name }) => ({ look, initials: initialsOf(name) }))}
            view={stage.join(' ')}
            moves={!reduce}
            label={[
              `Your avatar: ${describeFigure(avatar)}`,
              shownTags.length > 0 && `On your belt: ${shownTags.map(keytagLabel).join(', ')}`,
            ].filter(Boolean).join('. ')}
            className="h-full w-full"
          />
        </div>
      </div>

      {friends.length > 0 && (
        <section aria-labelledby="avatar-friends" className="mb-6" data-testid="avatar-friends">
          <h2 id="avatar-friends" className="text-[0.9375rem] font-semibold text-foreground">
            On your {avatar.wearing.includes('jacket') ? 'jacket' : 'top'}
            <span className="block text-sm font-normal text-muted-foreground">A patch for each friend whose voice you keep{friends.length > spots.length ? `. ${avatar.wearing.includes('jacket') ? 'The jacket' : 'Your top'} has room for the first four` : ''}. Tap one to hear them.</span>
          </h2>
          <ul className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(4.625rem,1fr))] gap-x-2 gap-y-3">
            {friends.map((each, i) => (
              <li key={each.key}>
                <button
                  type="button"
                  onClick={() => hear(each)}
                  aria-label={`Hear ${each.name}`}
                  className="flex w-full flex-col items-center gap-1 rounded-2xl text-center text-sm font-medium leading-tight text-foreground transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [overflow-wrap:anywhere]"
                  data-testid={`patch-${i}`}
                >
                  <Patch face={{ look: each.look, initials: initialsOf(each.name) }} rim={rimFor(i)} className="size-16" />
                  {each.name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="over-scene">
        <LookPicker look={avatar} onChange={change} label="Change your avatar" onCloseUp={setCloseUp} />
      </div>
      <div className="mt-6 min-h-5">{saved && <WritingStatus />}</div>

      <Section id="avatar-drawer" label="In the drawer" className="mt-8" testId="avatar-drawer">
        {found.length > 0 && (
          <ul className="plate rows px-0">
            {found.map(({ id, label, from, view }) => {
              const on = avatar.wearing.includes(id)
              const covered = id === 'beanie' && on && isWrapped(avatar)
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(id, label)}
                    className="keepsake-row flex min-h-20 w-full items-center gap-[min(0.75rem,3.75vw)] rounded-2xl px-[min(0.75rem,3.75vw)] py-3 text-left [overflow-wrap:anywhere] transition-colors duration-150 hover:bg-foreground/[0.04] active:bg-foreground/[0.07] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
                    data-testid={`keepsake-${id}`}
                  >
                    <span className="grid size-[min(3.5rem,17.5vw)] shrink-0 place-items-center rounded-2xl bg-foreground/[0.07]" aria-hidden="true">
                      <KeepsakePicture id={id} view={view} className="size-[min(2.75rem,14vw)]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-serif text-[1.1875rem] font-medium leading-snug text-foreground [font-optical-sizing:auto]">{label}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">
                        {covered ? 'Waiting while you wear a wrap' : from}
                        {!discreet && visitedBefore && (keepsakes[id]?.seenAtISO ?? openedAt) >= openedAt && '. New here.'}
                      </span>
                    </span>
                    <span className={`flex max-w-full shrink-0 items-center gap-1.5 text-sm font-semibold leading-snug ${on ? 'text-primary' : 'look-solid rounded-full px-[min(0.875rem,3vw)] py-2 text-foreground'}`}>
                      {on && <Check className="size-4" strokeWidth={3} aria-hidden="true" />}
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

      {!discreet && friends.length === 0 && (
        <Section id="avatar-friends" label="From friends" className="mt-9">
          <p className="max-w-prose text-sm leading-relaxed text-muted-foreground" data-testid="avatar-friends-note">
            When someone leaves you a voice, they can choose how they look. Their face goes on your {avatar.wearing.includes('jacket') ? 'jacket' : 'top'} as a patch, and you tap it to hear them.
          </p>
        </Section>
      )}

      <Section id="avatar-home" label="On Home" className="mt-9">
        <div className="plate px-4">
          <SwitchRow
            id="avatar-on-home"
            label="Show it on Home"
            description={discreet ? 'Hidden while discreet mode is on' : 'Small, beside your days. Never in discreet mode.'}
            checked={onHome}
            onCheckedChange={(avatarOnHome) => updateSettings({ avatarOnHome })}
            testId="switch-avatar-home"
          />
        </div>
      </Section>

      {friend && <FriendSheet key={friend.key} friend={friend} rim={rimFor(Math.max(0, openFriend))} open={sheetOpen} onOpenChange={showSheet} player={player} recordings={recordings} tags={tags} moves={!reduce} />}
    </div>
  )
}
