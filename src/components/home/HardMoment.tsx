import { Phone } from 'lucide-react'
import { HumanSupport } from '@/components/emergency/HumanSupport'
import { haptics } from '@/lib/haptics'
import { callName, toCall } from '@/lib/people'
import { dial } from '@/lib/phone'
import { useRecoveryStore } from '@/store'

interface HardMomentProps {
  children: string
  /** The line the member wrote this morning for exactly this. */
  line?: string
}

/** Shown as soon as a check-in says the day is hard: their own words from the morning, then a person by name. Never the AI guide. */
export function HardMoment({ children, line }: HardMomentProps) {
  const contacts = useRecoveryStore((s) => s.fellowshipContacts)
  const { discreetMode: discreet, talkContactId } = useRecoveryStore((s) => s.settings)
  const people = discreet ? [] : toCall(contacts, talkContactId)
  return (
    <div className="space-y-4 rounded-3xl border border-border bg-card p-4" data-testid="hard-moment">
      <p role="status" className="text-base text-foreground">{children}</p>
      {!discreet && line && (
        <figure>
          <figcaption className="text-[0.8125rem] font-semibold text-muted-foreground">You wrote this morning</figcaption>
          <blockquote className="mt-1 font-serif text-xl leading-snug text-foreground [overflow-wrap:anywhere]">{line}</blockquote>
        </figure>
      )}
      {people.length ? (
        <div className="flex flex-col items-center gap-1">
          <a
            href={`tel:${dial(people[0].phone)}`}
            onClick={() => haptics.success()}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 font-semibold text-background [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            data-testid="hard-moment-call"
          >
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            Call {callName(people[0], people)}
          </a>
          <HumanSupport label="Someone else" testId="hard-moment-talk" />
        </div>
      ) : (
        <HumanSupport look="strong" testId="hard-moment-talk" />
      )}
    </div>
  )
}
