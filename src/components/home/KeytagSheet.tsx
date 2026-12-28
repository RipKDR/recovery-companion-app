import { Fragment, lazy, Suspense, useCallback, useEffect, useId, useRef, useState } from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { AudioLines, Mic } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { WritingStatus } from '@/components/WritingStatus'
import { LazyPerson } from '@/components/avatar/lazy'
import { useFriends } from '@/components/avatar/useFriends'
import { KeytagVoices } from '@/components/voices/KeytagVoices'
import { TagVoice } from '@/components/voices/TagVoice'
import { useBackCloses } from '@/components/voices/useBackCloses'
import { useRecordings, useVoicePlayer, useVoicesByTag, voiceToPlay } from '@/components/voices/useVoices'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import { Question } from './check-in-kit'
import { METALS, STRAPS, metalFor, strapFor } from './keyring-style'
import { keytagLabel, keytagsFromIds, type KeytagSpec } from './keytags'

const AskVoiceSheet = lazy(() => import('@/components/voices/AskVoiceSheet'))
const ShareDays = lazy(() => import('./ShareDays'))

/** What fits on the back of the tag and can still be read. */
const NOTE_MAX = 90
const SAVE_AFTER_MS = 500

interface BigTagProps {
  tag: KeytagSpec
  note: string
  flipped: boolean
  /** Plays its voices when it holds any, otherwise turns it over. */
  onPress: () => void
  /** Said instead of "turn it over" when a tap plays a voice. */
  voiceLabel?: string
}

/** One keytag, big enough to hold: the stamped side, and the member's own words on the back. */
function BigTag({ tag, note, flipped, onPress, voiceLabel }: BigTagProps) {
  const face =
    'absolute inset-0 flex flex-col items-center justify-center rounded-[3.25rem_3.25rem_1.5rem_1.5rem] px-2.5 pb-2.5 pt-10 text-center [backface-visibility:hidden] shadow-[inset_0_1px_1px_rgba(255,255,255,.5),inset_0_-3px_8px_rgba(0,0,0,.25)]'
  const hole = <span className="absolute top-3.5 h-5 w-5 rounded-full bg-background shadow-[inset_0_2px_3px_rgba(0,0,0,.45)]" />
  return (
    <button
      type="button"
      onClick={() => {
        haptics.light()
        onPress()
      }}
      className="relative -mt-[1.7rem] h-48 w-[8.5rem] rounded-[3.25rem_3.25rem_1.5rem_1.5rem] [perspective:900px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      data-testid={`big-tag-${tag.id}`}
    >
      {/* Named from inside, not with a label: both faces are in the page, so no label could match what is printed. */}
      <span className="sr-only">
        {voiceLabel ?? (flipped ? `Back of your ${keytagLabel(tag)} keytag. ${note || 'Blank'}. Turn it over` : `Your ${keytagLabel(tag)} keytag. Turn it over`)}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'relative block h-full w-full transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none',
          flipped && '[transform:rotateY(180deg)]',
        )}
      >
        <span className={face} style={{ background: tag.colour, color: tag.ink }}>
          {hole}
          <span className="text-[3.25rem] font-extrabold leading-none tracking-[-0.04em]">{tag.figure}</span>
          <span className="mt-2 font-mono text-xs font-semibold tracking-[0.2em]">{tag.unit}</span>
        </span>
        <span className={cn(face, '[transform:rotateY(180deg)]')} style={{ background: tag.colour }}>
          {hole}
          {/* A paper label, so the writing reads at full contrast on every colour of tag. */}
          <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-[#f6f2e8] px-1.5 font-serif text-[0.875rem] leading-[1.15] text-[#24211c] [overflow-wrap:anywhere]">
            {note || 'Nothing here yet'}
          </span>
        </span>
      </span>
    </button>
  )
}

interface SwatchesProps {
  label: string
  value: string
  options: readonly { id: string; label: string; background: string }[]
  onChange: (id: string) => void
  testId: string
}

function Swatches({ label, value, options, onChange, testId }: SwatchesProps) {
  const labelId = useId()
  return (
    <div>
      <p id={labelId} className="text-[0.9375rem] font-semibold text-foreground">
        {label}
      </p>
      <RadioGroupPrimitive.Root
        aria-labelledby={labelId}
        value={value}
        onValueChange={(next) => {
          haptics.light()
          onChange(next)
        }}
        className="mt-2 flex flex-wrap gap-2"
        data-testid={testId}
      >
        {options.map((option) => (
          <RadioGroupPrimitive.Item
            key={option.id}
            value={option.id}
            className="flex min-h-11 items-center gap-2 rounded-full bg-foreground/[0.06] py-1 pl-2 pr-4 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[state=checked]:bg-foreground data-[state=checked]:text-background"
            data-testid={`${testId}-${option.id}`}
          >
            <span aria-hidden="true" className="h-7 w-7 rounded-full shadow-[inset_0_0_0_1px_rgba(128,128,128,.5)]" style={{ background: option.background }} />
            {option.label}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
    </div>
  )
}

/** The words on one tag. They save as they are written, and again when the sheet closes or the phone is put away. */
function NoteField({ tag, onWrite, onFocus }: { tag: KeytagSpec; onWrite: (text: string) => void; onFocus: () => void }) {
  const id = useId()
  const setKeytagNote = useRecoveryStore((state) => state.setKeytagNote)
  const [text, setText] = useState(() => useRecoveryStore.getState().keytagNotes[tag.id]?.text ?? '')
  const pending = useRef<string | null>(null)

  const commit = useCallback(() => {
    if (pending.current === null) return
    setKeytagNote(tag.id, pending.current)
    pending.current = null
  }, [setKeytagNote, tag.id])

  useEffect(() => {
    const timer = window.setTimeout(commit, SAVE_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [text, commit])

  useEffect(() => {
    document.addEventListener('visibilitychange', commit)
    return () => {
      document.removeEventListener('visibilitychange', commit)
      commit()
    }
  }, [commit])

  return (
    <div className="space-y-2">
      <Question htmlFor={id}>On the back of {keytagLabel(tag)}</Question>
      <textarea
        id={id}
        value={text}
        maxLength={NOTE_MAX}
        rows={2}
        onFocus={onFocus}
        onChange={(event) => {
          pending.current = event.target.value
          setText(event.target.value)
          onWrite(event.target.value)
        }}
        placeholder="Where you got it. Who was there."
        className="block w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
        data-testid="input-keytag-note"
      />
      {text && <WritingStatus />}
    </div>
  )
}

interface KeytagSheetProps {
  /** Comma-separated keytag ids, oldest first. */
  tagIds: string
  /** The tag tapped on the ring. */
  initialTagId?: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** The keyring in the hand: hear a tag, turn it over, write on the back of it, and change what it hangs from. */
export default function KeytagSheet({ tagIds, initialTagId, open, onOpenChange }: KeytagSheetProps) {
  const tags = keytagsFromIds(tagIds)
  // Previous designs hang behind the current set, which starts with Welcome.
  const split = tags.findIndex((tag) => tag.id === 'welcome')
  const choices = split > 0 ? [...tags.slice(split), ...tags.slice(0, split)] : tags
  const notes = useRecoveryStore((state) => state.keytagNotes)
  const metal = useRecoveryStore((state) => state.settings.keyringMetal)
  const strap = useRecoveryStore((state) => state.settings.keyringStrap)
  const updateSettings = useRecoveryStore((state) => state.updateSettings)
  const [currentId, setCurrentId] = useState(() => initialTagId ?? tags.at(-1)?.id ?? 'welcome')
  const [flipped, setFlipped] = useState(false)
  const [writing, setWriting] = useState<string | null>(null)
  // null until first asked, so that code loads only when it is wanted.
  const [asking, setAsking] = useState<boolean | null>(null)
  const [asked, setAsked] = useState(0)
  // The voice last started from the tag itself. Whoever left it comes and stands beside the tag.
  const [fromTag, setFromTag] = useState<string | null>(null)
  const [sharing, setSharing] = useState<boolean | null>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const reduce = useReduceMotion()
  useBackCloses(open, () => onOpenChange(false))
  const current = tags.find((tag) => tag.id === currentId) ?? tags.at(-1)
  // Tags no longer on the ring, after a new clean date or beyond the latest years. What was written on them is kept.
  const offRing = (id: string) => !tags.some((tag) => tag.id === id)
  const earlier = keytagsFromIds(Object.keys(notes).filter(offRing).join(','))

  const byTag = useVoicesByTag()
  const here = (current && byTag.get(current.id)) ?? []
  // Once shown, a group stays while the sheet does, so removing its last voice leaves somewhere for focus and the news.
  const [beforeIds, setBeforeIds] = useState<string[]>([])
  const unseen = [...byTag.keys()].filter((id) => offRing(id) && !beforeIds.includes(id))
  if (unseen.length > 0) setBeforeIds([...beforeIds, ...unseen])
  const before = keytagsFromIds(beforeIds.join(','))
    .map((tag) => ({ key: tag.id, label: keytagLabel(tag), notes: byTag.get(tag.id) ?? [] }))
  const onScreen = open ? [...here, ...before.flatMap((group) => group.notes)] : []
  const recordings = useRecordings(onScreen.map((note) => note.mediaId))
  const player = useVoicePlayer(recordings)
  const { stop } = player
  useEffect(() => {
    if (!open) stop()
  }, [open, stop])

  useEffect(() => {
    if (asking !== false) return
    const frame = requestAnimationFrame(() => {
      // Vaul measures a nested input against the parent too. Once it closes, the parent's own height wins again.
      sheet.current?.style.removeProperty('height')
      sheet.current?.style.removeProperty('bottom')
    })
    return () => cancelAnimationFrame(frame)
  }, [asking])

  const inHand = player.playing || player.time > 0 ? player.activeId : null
  const voice = voiceToPlay(here.filter((note) => recordings.get(note.mediaId) !== 'missing'), inHand)
  const { friendOf } = useFriends()
  const speaker = here.find((note) => note.id === player.activeId && note.id === fromTag)
  const beside = !flipped && speaker ? friendOf(speaker)?.look : undefined
  const sounding = player.playing && here.some((note) => note.id === player.activeId)

  if (!current) return null
  const fromBefore = split > 0 && tags.indexOf(current) < split
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent ref={sheet} className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="keytag-sheet">
        <div className="overflow-y-auto overflow-x-hidden px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <DrawerTitle className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">
            {fromBefore ? 'Keytag from before' : 'Your keytags'}
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            {byTag.size > 0 ? 'Tap a tag to hear it, or turn it over and write on it. It stays on this phone.' : 'Turn one over and write what it means to you. It stays on this phone.'}
          </DrawerDescription>

          {/* Stays in view while the member writes on it. */}
          <div className={cn('relative -mx-6 mt-3 pb-3', flipped && 'sticky -top-5 z-10 bg-background')}>
            <div className={cn('flex flex-col items-center transition-transform duration-300 ease-out motion-reduce:transition-none', beside && '-translate-x-[min(24%,7rem)]')}>
            <span aria-hidden="true" className="h-8 w-5 rounded-b-md" style={{ background: strapFor(strap).colour }} />
            <span
              aria-hidden="true"
              className="pointer-events-none relative z-10 -mt-2 h-12 w-12 rounded-full p-[5px] [mask:radial-gradient(closest-side,transparent_calc(100%-5px),#000_calc(100%-5px))]"
              style={{ background: `linear-gradient(135deg, ${metalFor(metal).light}, ${metalFor(metal).mid} 45%, ${metalFor(metal).deep})` }}
            />
            <TagVoice playing={sounding} level={player.level} colour={current.colour} reduce={reduce}>
              <BigTag
                key={current.id}
                tag={current}
                note={writing ?? notes[current.id]?.text ?? ''}
                flipped={flipped}
                onPress={() => {
                  if (!voice) return setFlipped((value) => !value)
                  if (player.activeId !== voice.id) setFromTag(voice.id)
                  player.toggle(voice)
                }}
                voiceLabel={voice && `${sounding ? 'Pause' : 'Play'} the voice on your ${keytagLabel(current)} keytag, from ${voice.from}`}
              />
            </TagVoice>
            </div>
            {beside && (
              <div className="person-wall absolute bottom-3 right-6 h-56 w-[min(44%,13rem)] overflow-hidden rounded-3xl motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-6 motion-safe:duration-300">
                <LazyPerson
                  look={beside}
                  view="52 -40 326 430"
                  moves={!reduce}
                  playing={sounding}
                  loudness={player.loudness}
                  className="h-full w-full"
                />
              </div>
            )}
          </div>

          {voice && (
            <p aria-hidden="true" className={cn('relative z-10 text-center font-serif text-lg leading-snug text-foreground [overflow-wrap:anywhere]', beside && 'pl-[50%]')} data-testid="voice-caption">
              {sounding ? voice.from : `Tap the tag to hear ${voice.from}`}
            </p>
          )}
          <div className="relative z-10 flex flex-wrap justify-center">
            <button
              type="button"
              onClick={() => {
                haptics.light()
                setFlipped((value) => !value)
              }}
              className="min-h-11 rounded-full px-4 text-sm font-semibold text-foreground underline decoration-foreground/25 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              data-testid="button-turn-tag"
            >
              Turn it over
            </button>
            {!fromBefore && (
              <button
                type="button"
                onClick={() => {
                  haptics.light()
                  stop()
                  setSharing(true)
                }}
                className="min-h-11 rounded-full px-4 text-sm font-semibold text-foreground underline decoration-foreground/25 underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                data-testid="button-share-from-tag"
              >
                Share your days
              </button>
            )}
          </div>

          {tags.length > 1 && (
            <div role="group" aria-label="Choose a keytag" className="mt-3 flex flex-wrap gap-2">
              {choices.map((tag, index) => (
                <Fragment key={tag.id}>
                  {split > 0 && index === tags.length - split && (
                    <span className="mt-2 w-full text-sm font-semibold text-muted-foreground">From before</span>
                  )}
                  <button
                    type="button"
                    aria-pressed={tag.id === current.id}
                    onClick={() => {
                      haptics.light()
                      stop()
                      setWriting(null)
                      setCurrentId(tag.id)
                    }}
                    className={cn(
                      'flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                      tag.id === current.id ? 'border-foreground bg-foreground/[0.08]' : 'border-border',
                    )}
                    data-testid={`pick-tag-${tag.id}`}
                  >
                    <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full border border-foreground/50" style={{ background: tag.colour }} />
                    {keytagLabel(tag)}
                    {byTag.has(tag.id) && (
                      <>
                        <AudioLines className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                        <span className="sr-only">, has a voice</span>
                      </>
                    )}
                  </button>
                </Fragment>
              ))}
            </div>
          )}

          <div className="mt-6 space-y-6">
            <KeytagVoices id="keytag-voices" title={`Voices on ${keytagLabel(current)}`} groups={[{ key: current.id, notes: here }]} player={player} recordings={recordings} tags={tags} stageId={beside && speaker?.id}>
              <button
                type="button"
                onClick={() => {
                  haptics.light()
                  stop()
                  setAsked((n) => n + 1)
                  setAsking(true)
                }}
                className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground/[0.07] px-5 py-3 text-center text-base font-semibold text-foreground hover:bg-foreground/[0.11] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                data-testid="button-ask-voice"
              >
                <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
                Ask someone for their voice
              </button>
            </KeytagVoices>

            <NoteField key={current.id} tag={current} onWrite={setWriting} onFocus={() => setFlipped(true)} />

            <Swatches
              label="Ring"
              value={metalFor(metal).id}
              options={METALS.map(({ id, label, light, mid, deep }) => ({ id, label, background: `linear-gradient(135deg, ${light}, ${mid} 45%, ${deep})` }))}
              onChange={(keyringMetal) => updateSettings({ keyringMetal })}
              testId="ring-metal"
            />
            <Swatches
              label="Strap"
              value={strapFor(strap).id}
              options={STRAPS.map(({ id, label, colour }) => ({ id, label, background: colour }))}
              onChange={(keyringStrap) => updateSettings({ keyringStrap })}
              testId="ring-strap"
            />

            {before.length > 0 && (
              <KeytagVoices id="earlier-voices" title="Voices from before" groups={before} player={player} recordings={recordings} tags={tags} />
            )}

            {earlier.length > 0 && (
              <section aria-labelledby="earlier-tags">
                <h2 id="earlier-tags" className="text-[0.9375rem] font-semibold text-foreground">
                  Written before
                </h2>
                <ul className="mt-2 space-y-3">
                  {earlier.map((tag) => (
                    <li key={tag.id} className="border-l-2 border-foreground/25 pl-4">
                      <span className="block text-[0.8125rem] font-semibold text-muted-foreground">{keytagLabel(tag)}</span>
                      <span className="mt-0.5 block font-serif text-lg leading-snug text-foreground [overflow-wrap:anywhere]">{notes[tag.id]?.text}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-6 text-base font-semibold text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              data-testid="button-close-keytags"
            >
              Done
            </button>
          </div>
        </div>
        {asking !== null && (
          <Suspense fallback={null}>
            <AskVoiceSheet key={asked} open={asking} onOpenChange={setAsking} tagId={current.id} />
          </Suspense>
        )}
        {sharing !== null && (
          <Suspense fallback={null}>
            <ShareDays nested open={sharing} onOpenChange={setSharing} />
          </Suspense>
        )}
      </DrawerContent>
    </Drawer>
  )
}
