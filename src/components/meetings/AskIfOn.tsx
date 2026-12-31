import { useId, useState } from 'react'
import { ChevronDown, MessageCircle, Phone } from 'lucide-react'
import { RowAnchor, RowButton, RowGlyph } from '@/components/ui/section'
import { haptics } from '@/lib/haptics'
import { isStill } from '@/lib/motion'
import { callName, toCall } from '@/lib/people'
import { dial, firstName, smsHref } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import { askIfOn } from './meeting-utils'
import type { MeetingRecord } from './types'

/** People offered by name. Anyone else is picked in the phone's own messages. */
const SHOWN = 4
const GLYPH = 'h-[1.125rem] w-[1.125rem]'

/** Opened low on a short phone, the names would be under the edge: bring the question to the top, names and all. */
const showWhole = (panel: HTMLDivElement | null) => {
  if (!panel || panel.getBoundingClientRect().bottom <= window.innerHeight) return
  panel.parentElement?.scrollIntoView({ block: 'start', behavior: isStill() ? 'auto' : 'smooth' })
}

/** Ask someone who would know. The words are shown first, each name opens them as a text, and the member presses send. */
export function AskIfOn({ meeting, start, now }: { meeting: MeetingRecord; start?: Date; now: Date }) {
  const contacts = useRecoveryStore((s) => s.fellowshipContacts)
  const myName = useRecoveryStore((s) => s.settings.discreetMode ? undefined : s.profile?.name)
  const { discreetMode: discreet, talkContactId } = useRecoveryStore((s) => s.settings)
  const [open, setOpen] = useState(false)
  const id = useId()
  const people = toCall(contacts, talkContactId)
  const { title, text } = askIfOn(meeting, { start, now, from: firstName(myName ?? ''), discreet })
  const message = <MessageCircle className={cn(GLYPH, 'shrink-0')} strokeWidth={1.75} aria-hidden="true" />

  const send = <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground/[0.08] text-foreground">{message}</span>

  return (
    <div>
      <RowButton
        onClick={() => {
          haptics.light()
          setOpen(!open)
        }}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        leading={<RowGlyph>{message}</RowGlyph>}
        title={title}
        detail="Holiday times can differ. Text someone who’d know."
        trailing={
          <ChevronDown
            className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150', open && 'rotate-180')}
            aria-hidden="true"
          />
        }
        testId="button-ask-if-on"
      />
      {open && (
        <div id={id} ref={showWhole} className="mb-2 mt-1 rounded-3xl border border-border/80 bg-card px-4 pb-2 pt-4" data-testid="ask-if-on">
          <p
            className="rounded-3xl rounded-br-md bg-foreground/[0.07] px-4 py-3 text-base leading-snug text-foreground [overflow-wrap:anywhere]"
            data-testid="ask-if-on-text"
          >
            {text}
          </p>
          <p className="mb-1 mt-2 text-sm leading-snug text-muted-foreground">Opens in your messages. Nothing goes until you press send.</p>
          {people.slice(0, SHOWN).map((person) => {
            const name = callName(person, people)
            return (
              <div key={person.id} className="flex items-center gap-4">
                <div className="min-w-0 flex-1">
                  <RowAnchor
                    href={smsHref(person.phone, text)}
                    title={`Text ${name}`}
                    trailing={send}
                    testId="ask-if-on-person"
                  />
                </div>
                <a
                  href={`tel:${dial(person.phone)}`}
                  aria-label={`Call ${name}`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-foreground/[0.07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  data-testid="ask-if-on-call"
                >
                  <Phone className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                </a>
              </div>
            )
          })}
          {people.length > 0 ? (
            // As wide as the rows above it, so its icon sits under theirs and not under the phones.
            <div className="pr-[3.75rem]">
              <RowAnchor
                href={smsHref('', text)}
                title="Someone else"
                detail="Pick them in your messages"
                trailing={send}
                testId="ask-if-on-other"
              />
            </div>
          ) : (
            <a
              href={smsHref('', text)}
              className="mb-2 mt-3 flex min-h-12 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-base font-semibold text-background transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              data-testid="ask-if-on-other"
            >
              {message}
              Choose who to text
            </a>
          )}
        </div>
      )}
    </div>
  )
}
