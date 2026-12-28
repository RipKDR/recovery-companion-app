import { useRef, useState } from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { Check, Pause, Play } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { PRIMARY, SOFT } from '@/components/voices/shared'
import { useBackCloses } from '@/components/voices/useBackCloses'
import { voiceToPlay, type Recording, type VoicePlayer } from '@/components/voices/useVoices'
import { VoiceList } from '@/components/voices/VoiceList'
import type { KeytagSpec } from '@/components/home/keytags'
import { haptics } from '@/lib/haptics'
import { describeFigure } from './describe'
import { initialsOf, sameLook, type Friend } from './friends'
import { HeadPicture, Patch, Person } from './Person'
import { keepLook } from './useFriends'

const lookName = (index: number, of: number) => (index === 0 ? 'First' : index === of - 1 ? 'Newest' : 'Later')

interface FriendSheetProps {
  friend: Friend
  rim: string
  open: boolean
  onOpenChange: (open: boolean) => void
  player: VoicePlayer
  recordings: ReadonlyMap<string, Recording>
  tags: KeytagSpec[]
  moves: boolean
}

/** The person behind a patch: they talk while their voice plays, and every voice of theirs is below them. */
export function FriendSheet({ friend, rim, open, onOpenChange, player, recordings, tags, moves }: FriendSheetProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [status, setStatus] = useState('')
  useBackCloses(open, () => onOpenChange(false))
  const { name, look, looks, notes } = friend
  const active = notes.find((note) => note.id === player.activeId)
  const playing = Boolean(active) && player.playing
  const next = voiceToPlay(notes.filter((note) => recordings.get(note.mediaId) !== 'missing'), active && (player.playing || player.time > 0) ? active.id : null)

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="friend-sheet">
        <div className="overflow-y-auto overflow-x-hidden px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <DrawerTitle ref={heading} tabIndex={-1} className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [font-optical-sizing:auto] [overflow-wrap:anywhere] focus:outline-none">
            {name}
          </DrawerTitle>
          <DrawerDescription className="sr-only">Their voices, kept on this phone.</DrawerDescription>
          {notes.length > 0 && <div className="person-wall mt-4 h-[clamp(10rem,34dvh,19rem)] overflow-hidden rounded-3xl">
            {look ? (
              <Person look={look} view="-6 -26 440 400" moves={moves} playing={playing} loudness={player.loudness} label={`${name}: ${describeFigure(look)}`} className="h-full w-full" />
            ) : (
              <div className="grid h-full place-items-center"><Patch face={{ initials: initialsOf(name) }} rim={rim} className="size-32" /></div>
            )}
          </div>}
          {next && (
            <button
              type="button"
              onClick={() => {
                haptics.light()
                player.toggle(next)
              }}
              className={`${PRIMARY} mt-4 gap-2.5`}
              data-testid="button-friend-play"
            >
              {playing ? <Pause className="size-4" fill="currentColor" aria-hidden="true" /> : <Play className="size-4" fill="currentColor" aria-hidden="true" />}
              {playing ? 'Pause' : 'Play their voice'}
            </button>
          )}

          {looks.length > 1 && (
            <div className="mt-6">
              <p id="friend-looks" className="text-[0.9375rem] font-semibold text-foreground">
                Which look do you want to keep?
                <span className="block text-sm font-normal text-muted-foreground">Their voices stay either way.</span>
              </p>
              <RadioGroupPrimitive.Root
                aria-labelledby="friend-looks"
                value={looks.find((note) => sameLook(note.look, look))?.id}
                className="mt-2.5 flex flex-wrap gap-3"
              >
                {looks.map((note, i) => note.look && (
                  <RadioGroupPrimitive.Item
                    key={note.id}
                    value={note.id}
                    // Not the group's change: tapping the one already shown is a choice too.
                    onClick={() => {
                      haptics.light()
                      keepLook(friend, note.look)
                    }}
                    aria-label={`${lookName(i, looks.length)}: ${describeFigure(note.look)}`}
                    className="look-solid relative w-20 rounded-2xl p-1.5 text-[0.8125rem] font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring data-[state=checked]:shadow-[0_0_0_3px_hsl(var(--foreground))]"
                    data-testid={`look-${note.id}`}
                  >
                    <HeadPicture look={note.look} view="74 -22 284 276" className="block aspect-square w-full" />
                    {lookName(i, looks.length)}
                    <RadioGroupPrimitive.Indicator className="absolute -right-1.5 -top-1.5 grid size-[1.375rem] place-items-center rounded-full bg-foreground text-background ring-[2.5px] ring-background">
                      <Check className="size-3.5" strokeWidth={3.5} aria-hidden="true" />
                    </RadioGroupPrimitive.Indicator>
                  </RadioGroupPrimitive.Item>
                ))}
              </RadioGroupPrimitive.Root>
            </div>
          )}

          <p role="status" className="mt-4 text-sm text-muted-foreground empty:hidden">{status}</p>
          <div className="mt-3">
            <VoiceList
              notes={notes}
              player={player}
              recordings={recordings}
              tags={tags}
              stageId={player.activeId}
              onGone={(message) => {
                setStatus(message)
                heading.current?.focus({ preventScroll: true })
              }}
            />
          </div>
          <button type="button" onClick={() => onOpenChange(false)} className={`${SOFT} mt-4`} data-testid="button-close-friend">
            Done
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
