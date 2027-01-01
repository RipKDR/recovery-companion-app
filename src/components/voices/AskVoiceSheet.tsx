import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ChevronLeft, Link2, Mic, Upload } from 'lucide-react'
import { ConfirmSheet } from '@/components/ui/confirm-sheet'
import { Drawer, DrawerContent, DrawerDescription, DrawerNested, DrawerTitle } from '@/components/ui/drawer'
import { FIELD, FIELD_MULTILINE } from '@/components/ui/field-styles'
import { keytagLabel, keytagsFromIds } from '@/components/home/keytags'
import { haptics } from '@/lib/haptics'
import { deleteMedia, putMedia } from '@/lib/media'
import { inOrder } from '@/lib/people'
import { isDialable, smsHref } from '@/lib/phone'
import { formatDuration } from '@/lib/voice'
import { closeMailbox, createVoiceLink, voiceLinkUrl } from '@/lib/voice-link/client'
import { newestTagId, stopVoiceLink } from '@/lib/voice-link/collect'
import { wipeCount } from '@/lib/wipe'
import { saveOrRevert, useRecoveryStore, waitForSave, type VoiceLink, type VoiceNote } from '@/store'
import { prepareAudioFile, type Prepared } from './audio'
import { Recorder } from './Recorder'
import { PRIMARY, QUIET, SOFT, microphoneAvailable } from './shared'
import { TakePlayer } from './TakePlayer'
import { useBackCloses } from './useBackCloses'

const DEFAULT_WORDS = 'Would you leave me a short voice message? Open this, press record and say whatever you like.'
const HERE_SECONDS = 300

interface Who {
  contactId: string
  name: string
}

type View = 'who' | 'ways' | 'link' | 'here' | 'file' | 'done'

interface AskVoiceSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Already chosen, from their card. */
  contactId?: string
  /** The keytag the sheet was open on. Without one, voices go on the newest. */
  tagId?: string
  onCloseAutoFocus?: (event: Event) => void
}

function Way({ icon, title, detail, onClick, testId }: { icon: ReactNode; title: string; detail: string; onClick: () => void; testId: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        haptics.light()
        onClick()
      }}
      className="flex min-h-16 w-full flex-wrap items-center gap-x-4 gap-y-2 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      data-testid={testId}
    >
      <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.07] text-foreground">
        {icon}
      </span>
      <span className="min-w-0 flex-1 basis-40">
        <span className="block text-base font-semibold leading-snug text-foreground">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{detail}</span>
      </span>
    </button>
  )
}

/** Links being made. Outlives the panel, so going back and in again cannot open a second mailbox. */
const making = new Map<string, Promise<VoiceLink | null>>()

/** Opens a mailbox and keeps its keys, whether or not anyone is still looking. */
function makeLink(who: Who): Promise<VoiceLink | null> {
  const key = who.contactId || `name:${who.name.toLowerCase()}`
  const pending = making.get(key) ?? (async () => {
    const before = wipeCount()
    const made = await createVoiceLink(who.contactId, who.name)
    if (!made) return null
    // Member data was deleted while this was out. Keep nothing of it, and close the mailbox it opened.
    if (wipeCount() !== before) {
      void closeMailbox(made)
      return null
    }
    useRecoveryStore.getState().setVoiceLink(made)
    // Without the keys kept, nothing left at this link could ever be collected.
    if (await waitForSave()) return made
    await stopVoiceLink(made)
    return null
  })().finally(() => making.delete(key))
  making.set(key, pending)
  return pending
}

/** The member's side of a private link: make it, send it, turn it off. */
function LinkPanel({ who }: { who: Who }) {
  const link = useRecoveryStore((state) =>
    Object.values(state.voiceLinks).find((one) =>
      who.contactId ? one.contactId === who.contactId : !one.contactId && one.name.toLowerCase() === who.name.toLowerCase()),
  )
  const phone = useRecoveryStore((state) => state.fellowshipContacts[who.contactId]?.phone)
  const [words, setWords] = useState(DEFAULT_WORDS)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [asking, setAsking] = useState(false)
  useBackCloses(asking, () => setAsking(false))
  const stopped = useRef(false)
  const top = useRef<HTMLDivElement>(null)
  const wordsId = useId()

  const make = async () => {
    setBusy(true)
    setStatus('')
    if (await makeLink(who)) {
      setStatus('Your link is ready.')
      top.current?.focus({ preventScroll: true })
    } else {
      setStatus('The link couldn’t be made. Check you’re online and try again.')
    }
    setBusy(false)
  }

  const turnOff = async () => {
    if (!link) return
    stopped.current = true
    setAsking(false)
    setStatus((await stopVoiceLink(link)) ? 'The link is off.' : 'You’re offline. It will turn off when you’re back.')
  }

  const url = link ? voiceLinkUrl(link) : ''
  const message = `${words.trim()} ${url}`.trim()

  return (
    <div ref={top} tabIndex={-1} className="space-y-4 focus:outline-none">
      {!link && (
        <>
          <p className="text-base leading-relaxed text-foreground">
            {who.name} opens it in their browser, records, and it arrives here. No app or account. Only you can hear what’s left.
          </p>
          <button type="button" onClick={() => void make()} disabled={busy} className={PRIMARY} data-testid="button-make-voice-link">
            {busy ? 'Making it…' : 'Make their link'}
          </button>
        </>
      )}

      {link?.stopRequested && (
        <>
          <p className="border-l-2 border-foreground/25 pl-4 text-base text-foreground" data-testid="voice-link-stopping">
            This link is being turned off. It finishes when you’re back online.
          </p>
          <button type="button" onClick={() => void turnOff()} className={SOFT}>Try now</button>
        </>
      )}

      {link && !link.stopRequested && (
        <>
          <div className="space-y-2">
            <label htmlFor={wordsId} className="block text-[0.9375rem] font-semibold text-foreground">Your words</label>
            <textarea id={wordsId} value={words} onChange={(event) => setWords(event.target.value)} rows={4} className={FIELD_MULTILINE} data-testid="input-voice-words" />
          </div>
          <p className="select-all truncate rounded-2xl bg-foreground/[0.04] px-4 py-3 font-mono text-xs text-muted-foreground" data-testid="voice-link-url">
            {url}
          </p>
          {'share' in navigator && (
            <button
              type="button"
              className={PRIMARY}
              onClick={() => void navigator.share({ text: message }).catch(() => {})}
              data-testid="button-share-voice-link"
            >
              Send it
            </button>
          )}
          <div className="flex flex-wrap gap-2">
            {isDialable(phone) && phone && (
              <a href={smsHref(phone, message)} className={`${SOFT} min-w-[8rem] flex-1`} data-testid="link-sms-voice-link">
                Text it
              </a>
            )}
            <button
              type="button"
              className={`${SOFT} min-w-[8rem] flex-1`}
              onClick={() =>
                void navigator.clipboard.writeText(message).then(
                  () => setStatus('Copied.'),
                  () => setStatus('Couldn’t copy. Press and hold the link instead.'),
                )
              }
              data-testid="button-copy-voice-link"
            >
              Copy
            </button>
          </div>
          {!status && <p className="text-sm text-muted-foreground">The same link works again and again until you turn it off.</p>}
        </>
      )}

      <p role="status" className="text-center text-sm text-foreground empty:-mt-4" data-testid="voice-link-status">{status}</p>

      {link && !link.stopRequested && (
        <button type="button" className={QUIET} onClick={() => setAsking(true)} data-testid="button-stop-voice-link">
          Turn this link off
        </button>
      )}

      <ConfirmSheet
        open={asking}
        onOpenChange={setAsking}
        title="Turn this link off?"
        description={`${who.name} won’t be able to leave anything more with it. Voices you already have stay.`}
        confirmLabel="Turn it off"
        cancelLabel="Keep it"
        onConfirm={() => void turnOff()}
        onCloseAutoFocus={(event) => {
          if (!stopped.current) return
          stopped.current = false
          event.preventDefault()
          top.current?.focus({ preventScroll: true })
        }}
        confirmTestId="button-confirm-stop-voice-link"
      />
    </div>
  )
}

/** A file they sent some other way. Checked before it is kept. */
function FilePanel({ label, busy, onKeep }: { label: string; busy: boolean; onKeep: (blob: Blob, seconds: number) => void }) {
  const [checking, setChecking] = useState(false)
  const [prepared, setPrepared] = useState<Prepared | null>(null)
  const id = useId()

  return (
    <div className="flex flex-col gap-4">
      <input
        id={id}
        type="file"
        accept="audio/*,video/mp4,.opus,.ogg,.m4a,.mp3,.aac,.amr,.wav,.3gp,.caf"
        className="peer sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          setChecking(true)
          void prepareAudioFile(file).then((result) => {
            setPrepared(result)
            setChecking(false)
          })
        }}
        data-testid="input-voice-file"
      />
      {/* Once a file is ready, choosing another steps back behind keeping this one. */}
      <label htmlFor={id} className={`${prepared?.ok ? `${QUIET} order-last` : PRIMARY} cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring`}>
        {checking ? 'Checking it…' : prepared?.ok ? 'Choose another file' : 'Choose a file'}
      </label>
      {prepared && !prepared.ok && (
        <p role="alert" className="text-base text-foreground" data-testid="voice-file-problem">{prepared.problem}</p>
      )}
      {prepared?.ok && (
        <>
          <p role="status" className="sr-only">Ready, {formatDuration(prepared.seconds)} long.</p>
          <TakePlayer blob={prepared.blob} seconds={prepared.seconds} />
          <button type="button" disabled={busy} onClick={() => onKeep(prepared.blob, prepared.seconds)} className={PRIMARY} data-testid="button-keep-file">
            {label}
          </button>
        </>
      )}
    </div>
  )
}

/** Asking someone for their voice: by a private link, by handing over the phone, or with a file they sent. */
export default function AskVoiceSheet({ open, onOpenChange, contactId, tagId, onCloseAutoFocus }: AskVoiceSheetProps) {
  const contacts = useRecoveryStore((state) => state.fellowshipContacts)
  const voiceLinks = useRecoveryStore((state) => state.voiceLinks)
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  // Every link still on for someone who is not a contact, so one made for a typed name can always be found.
  const typedLinks = Object.values(voiceLinks).filter((link) => !contacts[link.contactId])
  const chosen = contactId ? contacts[contactId] : undefined
  const [who, setWho] = useState<Who | null>(() => (chosen ? { contactId: chosen.id, name: chosen.name } : null))
  const [view, setView] = useState<View>(chosen ? 'ways' : 'who')
  const [typed, setTyped] = useState('')
  const [holding, setHolding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [hung, setHung] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const nameId = useId()
  // Fixed while the sheet is open, so the button names the tag the voice will really go on.
  const [target] = useState(() => tagId ?? newestTagId())
  const tag = keytagsFromIds(target)[0]
  // A keytag's name gives away clean time, which discreet mode keeps off the screen.
  const tagName = tag && !discreet ? keytagLabel(tag) : 'newest'

  useEffect(() => {
    if (moved.current) heading.current?.focus({ preventScroll: true })
  }, [view])

  const go = (next: View) => {
    moved.current = true
    setError('')
    setHolding(false)
    setView(next)
  }
  const choose = (next: Who) => {
    setWho(next)
    go('ways')
  }

  const hang = async (blob: Blob, seconds: number, source: VoiceNote['source']) => {
    if (!who) return
    setBusy(true)
    setError('')
    let mediaId = ''
    let added = ''
    try {
      mediaId = await putMedia(blob)
      const saved = await saveOrRevert(() => {
        added = useRecoveryStore.getState().addVoiceNote({
          from: who.name,
          contactId: who.contactId || undefined,
          tagId: target,
          mediaId,
          duration: seconds,
          source,
        })
      })
      if (!saved) throw new Error('not saved')
      haptics.success()
      setHung(`${who.name}’s voice is on your ${tagName} keytag.`)
      go('done')
    } catch {
      if (added) useRecoveryStore.getState().removeVoiceNote(added)
      if (mediaId) await deleteMedia(mediaId).catch(() => {})
      setError('This phone couldn’t keep it. Free some space and try again.')
    }
    setBusy(false)
  }

  const holdingChanged = useCallback((value: boolean) => setHolding(value), [])
  const people = inOrder(Object.values(contacts).filter((person) => typeof person?.name === 'string'))
  const titles: Record<View, string> = {
    who: 'Whose voice?',
    ways: who ? `Ask ${who.name}` : 'Ask them',
    link: 'A private link',
    here: 'Record it here',
    file: 'Add a recording',
    done: 'Kept',
  }
  const descriptions: Record<View, string> = {
    who: 'Someone you’d like to hear when you hold your keytags.',
    ways: 'Their voice stays on this phone, to play whenever you like.',
    link: 'Yours to send, and yours to turn off.',
    here: who ? `Hand ${who.name} your phone.` : '',
    file: 'Save their voice message from WhatsApp or Messages, then choose it here.',
    done: hung,
  }
  const back = view === 'ways' && !chosen ? 'who' : view === 'link' || view === 'here' || view === 'file' ? 'ways' : null
  useBackCloses(open, () => {
    // Back is a swipe on many phones, so like any other swipe it does not throw away a take in hand.
    if (holding) return true
    if (back) {
      go(back)
      return true
    }
    onOpenChange(false)
  })

  const Sheet = tagId ? DrawerNested : Drawer
  return (
    // A take in hand is not thrown away by a stray swipe; Back and Close still work.
    <Sheet open={open} onOpenChange={onOpenChange} dismissible={!holding}>
      <DrawerContent
        className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background"
        // vaul cancels the usual focus on open, which would leave it behind the overlay.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          heading.current?.focus({ preventScroll: true })
        }}
        onCloseAutoFocus={onCloseAutoFocus}
        data-testid="ask-voice-sheet"
      >
        <div className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3">
          <div className="flex min-h-11 items-center justify-between">
            {back ? (
              <button
                type="button"
                onClick={() => go(back)}
                className="-ml-2 flex min-h-11 items-center gap-1 rounded-full pr-3 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                data-testid="button-voice-back"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
            ) : <span />}
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="-mr-2 flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              data-testid="button-close-ask-voice"
            >
              Close
            </button>
          </div>
          <DrawerTitle
            ref={heading}
            tabIndex={-1}
            className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [font-optical-sizing:auto] [overflow-wrap:anywhere] focus:outline-none"
          >
            {titles[view]}
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground [overflow-wrap:anywhere]">{descriptions[view]}</DrawerDescription>

          <div key={view} className="mt-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
            {view === 'who' && (
              <form
                className="space-y-5"
                onSubmit={(event) => {
                  event.preventDefault()
                  if (typed.trim()) choose({ contactId: '', name: typed.trim() })
                }}
              >
                {people.length > 0 && (
                  <div role="group" aria-label="Your contacts" className="flex flex-wrap gap-2">
                    {people.map((person) => (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => choose({ contactId: person.id, name: person.name })}
                        className="flex min-h-11 items-center rounded-full bg-foreground/[0.07] px-4 text-[0.9375rem] font-semibold text-foreground [overflow-wrap:anywhere] hover:bg-foreground/[0.11] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        data-testid={`voice-who-${person.id}`}
                      >
                        {person.name}
                      </button>
                    ))}
                  </div>
                )}
                <div className="space-y-2">
                  <label htmlFor={nameId} className="block text-[0.9375rem] font-semibold text-foreground">
                    {people.length > 0 ? 'Someone else' : 'Their name'}
                  </label>
                  <input id={nameId} value={typed} maxLength={40} autoComplete="off" onChange={(event) => setTyped(event.target.value)} className={FIELD} data-testid="input-voice-name" />
                </div>
                <button type="submit" disabled={!typed.trim()} className={PRIMARY} data-testid="button-voice-name">
                  Continue
                </button>
                {typedLinks.length > 0 && (
                  <div role="group" aria-label="Links that are on" className="space-y-2 pt-2">
                    <p aria-hidden="true" className="text-[0.9375rem] font-semibold text-foreground">Links that are on</p>
                    {typedLinks.map((link) => (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => {
                          setWho({ contactId: link.contactId, name: link.name })
                          go('link')
                        }}
                        className={SOFT}
                        data-testid="voice-link-on"
                      >
                        {link.name}
                      </button>
                    ))}
                  </div>
                )}
              </form>
            )}

            {view === 'ways' && (
              <div className="divide-y divide-border/70">
                <Way icon={<Link2 className="h-5 w-5" />} title="Send a private link" detail="No app or account. It works until you turn it off." onClick={() => go('link')} testId="way-link" />
                {microphoneAvailable() && (
                  <Way icon={<Mic className="h-5 w-5" />} title="Record it here" detail="Hand them your phone." onClick={() => go('here')} testId="way-here" />
                )}
                <Way icon={<Upload className="h-5 w-5" />} title="Add a recording they sent you" detail="From WhatsApp, Messages and the like." onClick={() => go('file')} testId="way-file" />
              </div>
            )}

            {view === 'link' && who && <LinkPanel who={who} />}

            {view === 'here' && (
              <Recorder
                maxSeconds={HERE_SECONDS}
                doneLabel={`Hang it on the ${tagName} keytag`}
                onDone={(blob, seconds) => void hang(blob, seconds, 'here')}
                onHolding={holdingChanged}
                busy={busy}
              />
            )}

            {view === 'file' && <FilePanel label={`Hang it on your ${tagName} keytag`} busy={busy} onKeep={(blob, seconds) => void hang(blob, seconds, 'file')} />}

            {view === 'done' && (
              <button type="button" onClick={() => onOpenChange(false)} className={PRIMARY} data-testid="button-voice-done">
                Done
              </button>
            )}
          </div>
          {error && <p role="alert" className="mt-4 text-base text-foreground">{error}</p>}
        </div>
      </DrawerContent>
    </Sheet>
  )
}
