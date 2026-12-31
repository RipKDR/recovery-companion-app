import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown, MapPin, Pause, Phone, Play, X } from 'lucide-react'
import { Link, useSearch } from 'wouter'
import { OpenDoor } from '@/components/coming-back/OpenDoor'
import { WritingStatus } from '@/components/WritingStatus'
import { HumanSupport } from '@/components/emergency/HumanSupport'
import { countries } from '@/components/emergency/support-lines'
import { countryOfZone } from '@/components/meetings/places'
import { RowAnchor, RowButton, RowGlyph, RowGroup, RowLink } from '@/components/ui/section'
import { useRecordings, useVoicePlayer } from '@/components/voices/useVoices'
import { haptics } from '@/lib/haptics'
import { callName, toCall } from '@/lib/people'
import { dial, firstName } from '@/lib/phone'
import { formatDuration } from '@/lib/voice'
import { deviceTimezone } from '@/lib/time'
import { useRecoveryStore, useStorageStatus } from '@/store'

const NALOXONE_URL = 'https://www.health.gov.au/our-work/take-home-naloxone-program/where-to-access-naloxone'

/** Countries in the help lines, by the code the phone's clock gives. Anywhere else gets no number rather than a wrong one. */
const COUNTRY: Record<string, string> = { AU: 'Australia', NZ: 'New Zealand', GB: 'UK', US: 'US' }

const GLYPH = 'h-[1.125rem] w-[1.125rem]'

/** One saved voice, a tap away: one not heard yet if there is one, else the newest. Nothing without a recording. */
function VoiceRow({ discreet }: { discreet: boolean }) {
  // Chosen once: playing it marks it heard, and that must not swap it for another under the member's thumb.
  const [notes] = useState(() =>
    Object.values(useRecoveryStore.getState().voiceNotes).sort(
      (a, b) => Number(Boolean(a.heardAtISO)) - Number(Boolean(b.heardAtISO)) || b.receivedAtISO.localeCompare(a.receivedAtISO),
    ),
  )
  const [at, setAt] = useState(0)
  const note = notes[at]
  const recordings = useRecordings(note ? [note.mediaId] : [])
  const player = useVoicePlayer(recordings)
  const recording = note && recordings.get(note.mediaId)
  if (recording === 'missing') setAt(at + 1)
  if (!note) return null

  const playing = player.activeId === note.id && player.playing
  const Icon = playing ? Pause : Play
  const who = firstName(note.from) || note.from
  const what = discreet ? 'a saved message' : `${who}’s voice`
  return (
    <li>
      <RowButton
        onClick={() => player.toggle(note)}
        disabled={!recording}
        leading={<RowGlyph><Icon className={GLYPH} fill="currentColor" aria-hidden="true" /></RowGlyph>}
        title={`${playing ? 'Pause' : 'Play'} ${what}`}
        detail={
          player.failedId === note.id
            ? 'This phone couldn’t play this recording.'
            : player.activeId === note.id
              ? `${formatDuration(player.time)} of ${formatDuration(note.duration)}`
              : formatDuration(note.duration)
        }
        trailing={false}
        testId="coming-back-voice"
      />
    </li>
  )
}

/** What a body that has had a break can no longer take, what reverses an overdose, and who to ring. */
function Safety() {
  const region = useRecoveryStore((s) => s.settings.talkRegion)
  // A default clock for dates must never decide an emergency number.
  const country = region || COUNTRY[countryOfZone(deviceTimezone() ?? '') ?? '']
  const here = countries.find(({ name }) => name === country)
  const australian = here?.name === 'Australia'
  return (
    <>
      <p className="text-base leading-relaxed text-foreground">
        After a break, your body can’t take what it used to. The same amount can be an overdose. If you use, don’t be alone.
      </p>
      <p className="mt-3 text-base leading-relaxed text-foreground">
        If someone isn’t breathing or won’t wake up, call {here ? `${here.emergency} straight away.` : 'your local emergency number straight away.'}
      </p>
      {here && (
        <a
          href={`tel:${here.emergency}`}
          className="mt-3 flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-foreground/40 px-5 font-semibold text-foreground active:bg-foreground/[0.07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          data-testid="coming-back-emergency"
        >
          <Phone className="size-4 shrink-0" aria-hidden="true" />
          Call {here.emergency}
        </a>
      )}
      <p className="mt-5 text-base leading-relaxed text-foreground">
        Naloxone can reverse an opioid overdose while help is on the way.{' '}
        {australian ? 'It’s free at participating pharmacies, with no prescription.' : 'Ask a pharmacy near you about it.'}
      </p>
      {australian && (
        <div className="mt-1">
          <RowAnchor
            href={NALOXONE_URL}
            external
            title="Where to get naloxone"
            detail="Opens health.gov.au"
            trailing={<ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />}
            testId="coming-back-naloxone"
          />
        </div>
      )}
    </>
  )
}

/**
 * After a new clean date or an evening that says they used. A person, a meeting and a voice, one tap each, then how to
 * stay safe. It counts nothing and says nothing of what was before. Leaving is one tap, and it never opens by itself again.
 */
export default function ComingBack() {
  const from = new URLSearchParams(useSearch()).get('from')
  const failed = useStorageStatus((status) => status === 'failed')
  const contacts = useRecoveryStore((s) => s.fellowshipContacts)
  const { discreetMode: discreet, talkContactId } = useRecoveryStore((s) => s.settings)
  const people = discreet ? [] : toCall(contacts, talkContactId)
  const person = people[0]
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])

  return (
    <main className="mx-auto max-w-2xl px-[min(1.5rem,6vw)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-[calc(0.5rem+env(safe-area-inset-top))]" data-testid="coming-back">
      <div className="flex justify-end">
        <Link
          href="/"
          replace
          aria-label="Close"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-card px-3 text-sm font-medium text-foreground hover:bg-muted active:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          data-testid="coming-back-close"
        >
          Close
          <X className="size-4" aria-hidden="true" />
        </Link>
      </div>
      <header className="coming-back-head">
        <div className="flex items-center justify-between gap-3">
          <h1
            ref={heading}
            tabIndex={-1}
            className="min-w-0 font-serif text-[min(2.5rem,9.8vw)] font-medium leading-[1.02] tracking-[-0.025em] text-foreground [font-optical-sizing:auto] [text-wrap:balance] focus:outline-none"
          >
            {discreet ? 'Good to see you.' : 'You came back.'}
          </h1>
          {!discreet && <OpenDoor className="coming-back-door w-[min(4.5rem,20vw)] shrink-0" />}
        </div>
        <p className="mt-2.5 max-w-prose text-pretty text-base leading-snug text-muted-foreground">
            {discreet ? 'Everything you’ve saved is still here.' : 'Everything you’ve written, saved and grown here is still yours.'}
        </p>
      </header>

      <div className="mt-5 space-y-3">
        {person ? (
          <a
            href={`tel:${dial(person.phone)}`}
            onClick={() => haptics.success()}
            className="flex min-h-14 w-full items-center justify-center gap-[min(0.625rem,2vw)] rounded-full bg-foreground px-[min(1.25rem,4vw)] text-lg font-semibold text-background transition-transform duration-150 [overflow-wrap:anywhere] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            data-testid="coming-back-call"
          >
            <Phone className="size-5 shrink-0" aria-hidden="true" />
            Call {callName(person, people)}
          </a>
        ) : (
          <HumanSupport look="strong" testId="coming-back-talk" />
        )}
        <RowGroup>
          <li>
            <RowLink
              href="/meetings?tab=finder&day=today"
              leading={<RowGlyph><MapPin className={GLYPH} aria-hidden="true" /></RowGlyph>}
              title={discreet ? 'Find a group today' : 'Find a meeting today'}
              detail="In person or online"
              testId="coming-back-meeting"
            />
          </li>
          <VoiceRow discreet={discreet} />
        </RowGroup>
        {from === 'day' && failed && (
          <div>
            <p className="text-sm font-semibold">Latest changes to your evening check-in</p>
            <WritingStatus />
          </div>
        )}
      </div>

      {discreet ? (
        // Shut until asked for: the words in it say more than a phone someone else picks up should.
        <details className="group mt-3 rounded-3xl border border-border/80 bg-card px-4 py-1" data-testid="coming-back-safety">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 py-2 text-[1.0625rem] font-semibold focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
            <span>
              Health note
              <span className="block text-sm font-normal text-muted-foreground">Please read this today</span>
            </span>
            <ChevronDown className="size-4 text-muted-foreground group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="pb-2 pt-1"><Safety /></div>
        </details>
      ) : (
        <section aria-labelledby="coming-back-safety" className="mt-3 rounded-3xl border border-border/80 bg-card px-4 pb-2 pt-4" data-testid="coming-back-safety">
          <h2 id="coming-back-safety" className="mb-2 text-[1.0625rem] font-semibold tracking-[-0.01em]">Go carefully</h2>
          <Safety />
        </section>
      )}

      {from === 'day' && (
        <div className="mt-6 px-1 text-[0.9375rem]">
          <p className="text-foreground">{discreet ? 'Your start date hasn’t changed.' : 'Your clean date hasn’t changed.'} That’s yours to decide.</p>
          <Link href="/settings" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
            Change it in Settings
          </Link>
        </div>
      )}
      <Link
        href="/"
        replace
        className="mt-6 flex min-h-12 items-center justify-center rounded-full border border-foreground/25 bg-background px-6 font-semibold focus-visible:outline-2 focus-visible:outline-ring"
        data-testid="coming-back-home"
      >
        Go to Home
      </Link>
    </main>
  )
}
