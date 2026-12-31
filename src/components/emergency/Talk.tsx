import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ChevronRight, MapPin, MessageCircle, Phone, Users } from 'lucide-react'
import { Link } from 'wouter'
import { Choice } from '@/components/home/check-in-kit'
import { FIELD } from '@/components/ui/field-styles'
import { haptics } from '@/lib/haptics'
import { callName, relationshipLabel, toCall, type Reachable } from '@/lib/people'
import { dial, isDialable, smsHref } from '@/lib/phone'
import { useRecoveryStore, useStorageStatus } from '@/store'
import { HelpLines } from './HelpLines'
import { countries, firstWords } from './support-lines'

/** The person to call now, then this many more before the rest wait in Contacts. */
const ROWS = 4
/** A phone that asks "Call this number?" can sit for a moment before it leaves the app. */
const LEAVING_MS = 60_000

const BIG =
  'flex min-h-16 items-center justify-center gap-2.5 rounded-full font-semibold transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const ROW =
  'flex min-h-14 min-w-0 items-center gap-3 rounded-2xl bg-foreground/[0.05] px-[min(1rem,5vw)] py-2 active:bg-foreground/[0.09] focus-visible:outline-2 focus-visible:outline-ring'
const LINK =
  'flex min-h-11 items-center gap-3 rounded-xl font-semibold hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring'

/**
 * Who the member rang while Talk is open, oldest first. Someone counts once the call has taken the member out of the
 * app and they are back, so nothing moves while a finger is still on the button. Never saved, and gone when Talk closes.
 */
function useRang() {
  const [rang, setRang] = useState<string[]>([])
  const calling = useRef<{ id: string; at: number } | null>(null)
  useEffect(() => {
    let left = false
    const onChange = () => {
      const call = calling.current
      if (document.visibilityState === 'hidden') {
        left = call !== null && Date.now() - call.at < LEAVING_MS
        return
      }
      if (!left || !call) return
      left = false
      calling.current = null
      setRang((ids) => [...ids.filter((id) => id !== call.id), call.id])
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
  const onCall = (id: string) => {
    haptics.success()
    calling.current = { id, at: Date.now() }
  }
  return { rang, onCall }
}

const relation = ({ relationshipType }: Reachable) => (relationshipType === 'other' ? '' : relationshipLabel(relationshipType))

/** The member's own people: one to call now, the rest a tap away. */
function People({ people }: { people: Reachable[] }) {
  const { rang, onCall } = useRang()
  const name = (person: Reachable) => callName(person, people)
  const waiting = people.filter(({ id }) => !rang.includes(id))
  // After everyone has been tried once, it goes round again from the one tried longest ago.
  const now = waiting[0] ?? people.find(({ id }) => id === rang[0]) ?? people[0]
  const others = people.filter(({ id }) => id !== now.id)
  const last = people.find(({ id }) => id === rang.at(-1))
  const said = !last
    ? ''
    : people.length === 1
      ? `No answer from ${name(last)}? Send a text, or try again.`
      : waiting.length
        ? `No answer from ${name(last)}? ${name(now)} is next.`
        : `That’s everyone once. ${name(now)} again, or find a meeting.`

  return (
    <div className="space-y-2">
      <p role="status" className={said ? 'text-base' : 'sr-only'} data-testid="talk-next">{said}</p>
      <div className="rounded-3xl border border-border/80 bg-card p-4" data-testid="talk-first">
        <p className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
          <span
            aria-hidden="true"
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-foreground/[0.08] font-serif text-xl font-medium"
          >
            {[...name(now)][0].toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block font-serif text-[1.75rem] font-medium leading-tight tracking-[-0.015em]">{name(now)}</span>
            <span className="block text-sm text-muted-foreground">{relation(now)}</span>
          </span>
        </p>
        {/* Side by side, or one under the other when the text is set large. A word is never split. */}
        <div className="mt-3.5 flex flex-wrap gap-2.5 whitespace-nowrap">
          <a
            href={`tel:${dial(now.phone)}`}
            onClick={() => onCall(now.id)}
            aria-label={`Call ${name(now)}`}
            className={`${BIG} grow-[2] basis-28 bg-foreground text-xl text-background`}
            data-testid="talk-call"
          >
            <Phone size={22} aria-hidden="true" className="shrink-0" />
            Call
          </a>
          <a href={smsHref(now.phone)} aria-label={`Text ${name(now)}`} className={`${BIG} grow basis-20 bg-foreground/[0.08] px-3`}>
            <MessageCircle size={20} aria-hidden="true" className="shrink-0" />
            Text
          </a>
        </div>
      </div>
      {others.length > 0 && (
        <ul className="space-y-2" aria-label="Or call">
          {others.slice(0, ROWS).map((person) => (
            <li key={person.id} className="flex gap-2" data-testid="talk-contact">
              <a
                href={`tel:${dial(person.phone)}`}
                onClick={() => onCall(person.id)}
                aria-label={`Call ${name(person)}`}
                className={`${ROW} flex-1 justify-between`}
              >
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug">{name(person)}</span>
                  <span className="block text-sm leading-snug text-muted-foreground">{relation(person)}</span>
                </span>
                <Phone size={20} aria-hidden="true" className="shrink-0" />
              </a>
              <a href={smsHref(person.phone)} aria-label={`Text ${name(person)}`} className={`${ROW} w-[56px] shrink-0 justify-center !px-0`}>
                <MessageCircle size={20} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Nobody to call yet: add one person here, and they are the big button a moment later. */
function AddSomeone({ onSaved }: { onSaved: () => void }) {
  const addContact = useRecoveryStore((s) => s.addContact)
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [sponsor, setSponsor] = useState(false)
  const [asked, setAsked] = useState(false)
  const id = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const problem = !asked ? '' : !name.trim() ? 'Add a name. A first name is enough.' : !isDialable(phone) ? 'Add their number: 3 to 15 digits, with + at the start if it needs one.' : ''

  const save = (event: FormEvent) => {
    event.preventDefault()
    setAsked(true)
    if (!name.trim()) return nameRef.current?.focus()
    if (!isDialable(phone)) return phoneRef.current?.focus()
    haptics.success()
    addContact({ name: name.trim(), phone: phone.trim(), relationshipType: sponsor ? 'sponsor' : 'friend', isEmergencyContact: false })
    onSaved()
  }

  return (
    <form onSubmit={save} noValidate className="plate space-y-3 p-[min(1rem,4vw)]" data-testid="talk-add">
      <div>
        <h2 className="font-serif text-2xl font-medium leading-tight">{discreet ? 'Add a contact' : 'Who would you ring?'}</h2>
        {!discreet && <p className="mt-1 text-muted-foreground">Your sponsor, a friend, someone from your home group. One is enough to start.</p>}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3">
        <div>
          <label htmlFor={`${id}-name`} className="mb-1 block text-sm font-semibold">Name</label>
          <input ref={nameRef} required id={`${id}-name`} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" enterKeyHint="next" className={`${FIELD} min-w-0`} aria-invalid={asked && !name.trim()} aria-describedby={problem ? `${id}-problem` : undefined} data-testid="talk-add-name" />
        </div>
        <div>
          <label htmlFor={`${id}-phone`} className="mb-1 block text-sm font-semibold">Number</label>
          <input ref={phoneRef} required id={`${id}-phone`} type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="off" enterKeyHint="done" className={`${FIELD} min-w-0`} aria-invalid={asked && !isDialable(phone)} aria-describedby={problem ? `${id}-problem` : undefined} data-testid="talk-add-phone" />
        </div>
      </div>
      <Choice shape="chip" pressed={sponsor} onPress={() => setSponsor(!sponsor)} testId="talk-add-sponsor">They’re my sponsor</Choice>
      {problem && <p id={`${id}-problem`} role="alert" className="text-sm font-medium text-destructive-text">{problem}</p>}
      <button type="submit" className={`${BIG} w-full bg-foreground text-background`} data-testid="talk-add-save">
        Save number
      </button>
    </form>
  )
}

/**
 * Talk: the member's own people, biggest and first. Help lines are one quiet row at the bottom, outside the part that
 * scrolls, so it is always there and saved people arriving late never push it.
 */
export function Talk({ close, unreadable }: { close?: () => void; unreadable: ReactNode }) {
  const status = useStorageStatus()
  const ready = status !== 'loading' && status !== 'unreadable' && useRecoveryStore.persist.hasHydrated()
  const contacts = useRecoveryStore((s) => s.fellowshipContacts)
  const { discreetMode: discreet, talkContactId, talkRegion, talkWords } = useRecoveryStore((s) => s.settings)
  const [revealed, setRevealed] = useState(false)
  const [lines, setLines] = useState(false)
  const rowRef = useRef<HTMLButtonElement>(null)
  const wasLines = useRef(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const hadNobody = useRef(false)

  useEffect(() => {
    if (wasLines.current && !lines) rowRef.current?.focus({ preventScroll: true })
    wasLines.current = lines
  }, [lines])

  const people = ready ? toCall(contacts, talkContactId) : []
  const saved = Object.keys(contacts ?? {}).length
  const nobody = ready && people.length === 0
  // The form that had focus is gone once someone is saved. Their Call button is where it was heading.
  useEffect(() => {
    if (hadNobody.current && !nobody) panelRef.current?.querySelector<HTMLElement>('[data-testid="talk-call"]')?.focus({ preventScroll: true })
    hadNobody.current = nobody
  }, [nobody])

  const words = !discreet && typeof talkWords === 'string' ? talkWords.trim() : ''
  const hidden = discreet && !revealed && people.length > 0
  const here = countries.find(({ name }) => name === talkRegion)
  const more = people.length - 1 - ROWS

  if (lines) {
    return (
      // Its own box, so it opens at the top however far down the people were scrolled.
      <div key="lines" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 [overflow-wrap:anywhere]">
        <HelpLines ready={ready} onBack={() => setLines(false)} />
      </div>
    )
  }

  return (
    <>
      <div key="people" ref={panelRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 pb-3 pt-1 [overflow-wrap:anywhere]">
        {status === 'unreadable' ? (
          <>
            {unreadable}
            <HelpLines ready={false} />
          </>
        ) : !ready ? (
          <p role="status" className="min-h-24 text-muted-foreground">Opening your people…</p>
        ) : (
          <>
            {hidden ? (
              <button type="button" className={`${BIG} w-full bg-foreground text-background`} onClick={() => setRevealed(true)}>
                Show saved numbers
              </button>
            ) : people.length ? (
              <People people={people} />
            ) : (
              <AddSomeone onSaved={() => setRevealed(true)} />
            )}
            {!discreet && people.length > 0 && (
              words ? (
                <blockquote data-testid="talk-cue" className="whitespace-pre-line font-serif text-xl leading-snug">{words}</blockquote>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Not sure what to say?{' '}
                  <span className="block font-serif text-lg leading-snug text-foreground">{firstWords}</span>
                </p>
              )
            )}
            <div>
              {!hidden && (more > 0 || (nobody && saved > 0)) && (
                <Link onClick={close} className={LINK} href="/contacts">
                  <Users size={19} aria-hidden="true" />
                  {more > 0 ? `${more} more in Contacts` : 'Add a number to someone in Contacts'}
                </Link>
              )}
              <Link onClick={close} className={LINK} href="/meetings">
                <MapPin size={19} aria-hidden="true" />
                Find a meeting
              </Link>
            </div>
            <p className="text-sm text-muted-foreground">Calls and texts stay in your phone’s own history.</p>
          </>
        )}
      </div>
      {status !== 'unreadable' && (
        <div className="shrink-0 border-t border-border/70">
          <button
            ref={rowRef}
            type="button"
            onClick={() => setLines(true)}
            className="flex min-h-14 w-full items-center justify-between gap-3 px-5 py-2 text-left text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            data-testid="help-lines-row"
          >
            <span>Help lines{here && `, ${here.name}`}</span>
            <ChevronRight size={18} aria-hidden="true" className="shrink-0" />
          </button>
        </div>
      )}
    </>
  )
}
