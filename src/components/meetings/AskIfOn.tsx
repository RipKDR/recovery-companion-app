import { useId, useState } from 'react'
import { ChevronDown, MessageCircle } from 'lucide-react'
import { RowAnchor, RowButton, RowGlyph } from '@/components/ui/section'
import { haptics } from '@/lib/haptics'
import { isStill } from '@/lib/motion'
import { callName, toCall } from '@/lib/people'
import { firstName, smsHref } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import { askIfOn } from './meeting-utils'
import type { MeetingRecord } from './types'

/** People offered by name. Anyone else is picked in the phone's own messages. */
const SHOWN = 4

/** Opened low on a short phone, the names would be under the edge. */
const showWhole = (panel: HTMLDivElement | null) =>
  panel?.scrollIntoView({ block: 'nearest', behavior: isStill() ? 'auto' : 'smooth' })

/** Ask someone who would know. The words are shown first, each name opens them as a text, and the member presses send. */
export function AskIfOn({ meeting, start }: { meeting: MeetingRecord; start?: Date }) {
  const contacts = useRecoveryStore((s) => s.fellowshipContacts)
  const myName = useRecoveryStore((s) => s.profile?.name)
  const { discreetMode: discreet, talkContactId } = useRecoveryStore((s) => s.settings)
  const [open, setOpen] = useState(false)
  const id = useId()
  const people = toCall(contacts, talkContactId)
  const { title, text } = askIfOn(meeting, { start, from: firstName(myName ?? ''), discreet })
  const glyph = <MessageCircle className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />

  return (
    <>
      <RowButton
        onClick={() => {
          haptics.light()
          setOpen(!open)
        }}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        leading={<RowGlyph>{glyph}</RowGlyph>}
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
        <div id={id} ref={showWhole} className="mb-2 scroll-mb-4 mt-1 rounded-3xl border border-border/80 bg-card px-4 pb-2 pt-4" data-testid="ask-if-on">
          <p
            className="rounded-3xl rounded-br-md bg-foreground/[0.07] px-4 py-3 text-base leading-snug text-foreground [overflow-wrap:anywhere]"
            data-testid="ask-if-on-text"
          >
            {text}
          </p>
          <p className="mb-1 mt-2 text-sm leading-snug text-muted-foreground">Opens in your messages. Nothing goes until you press send.</p>
          {people.slice(0, SHOWN).map((person) => (
            <RowAnchor
              key={person.id}
              href={smsHref(person.phone, text)}
              title={`Text ${callName(person, people)}`}
              trailing={<span className="text-muted-foreground">{glyph}</span>}
              testId="ask-if-on-person"
            />
          ))}
          <RowAnchor
            href={smsHref('', text)}
            title={people.length > 0 ? 'Someone else' : 'Choose who to text'}
            detail="Pick them in your messages"
            trailing={<span className="text-muted-foreground">{glyph}</span>}
            testId="ask-if-on-other"
          />
        </div>
      )}
    </>
  )
}
