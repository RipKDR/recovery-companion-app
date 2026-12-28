import { useState, type ReactNode } from 'react'
import { Link } from 'wouter'
import { MessageCircle, NotebookPen, Phone, RefreshCw, Users } from 'lucide-react'
import { OpenerSheet } from '@/components/contacts/OpenerSheet'
import { Section } from '@/components/ui/section'

import { haptics } from '@/lib/haptics'
import { dial, firstName } from '@/lib/phone'
import { useRecoveryStore } from '@/store'
import type { FellowshipContact } from '@/store/types'
import { oneToCall } from './one-to-call'

interface PeopleSectionProps {
  contacts: readonly FellowshipContact[]
  today: string
}

interface TileProps {
  href: string
  icon: ReactNode
  title: string
  detail: string
  testId: string
}

/** A square-ish tile: icon on top, then the words. Two sit side by side. */
function Tile({ href, icon, title, detail, testId }: TileProps) {
  return (
    <Link
      href={href}
      className="group flex min-h-[8.5rem] flex-col rounded-3xl border border-border/80 bg-card p-4 transition-colors duration-150 hover:bg-card/80 active:bg-foreground/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      data-testid={testId}
    >
      <span
        aria-hidden="true"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground/[0.07] text-foreground transition-transform duration-150 group-active:scale-95"
      >
        {icon}
      </span>
      <span className="mt-5 block">
        <span className="block text-[0.9375rem] font-semibold leading-snug text-foreground">{title}</span>
        <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted-foreground">{detail}</span>
      </span>
    </Link>
  )
}

const REACH =
  'flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full text-[0.9375rem] font-semibold active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

/** No logging. A call only goes to the dialler when the member taps the named link. */
export function DailyCall({ contacts, today }: PeopleSectionProps) {
  const [skip, setSkip] = useState(0)
  const [texting, setTexting] = useState<{ name: string; phone: string } | null>(null)
  const person = oneToCall(contacts, today, skip)
  if (!person) return <Link href="/contacts" className={`${REACH} border border-border bg-card text-foreground`}><Users className="size-4" aria-hidden="true" />Add someone to call</Link>
  const name = firstName(person.name)
  const hasOthers = oneToCall(contacts, today, skip + 1)?.id !== person.id
  return (
    <div className="flex flex-wrap items-stretch gap-2" data-testid="one-to-call">
      <a href={`tel:${dial(person.phone)}`} onClick={() => haptics.success()} className={`${REACH} min-w-0 basis-32 bg-foreground px-3 py-2 text-background`} data-testid="one-to-call-phone">
        <Phone className="size-4 shrink-0" aria-hidden="true" />
        <span className="[overflow-wrap:anywhere]" aria-live="polite">Call {name}</span>
      </a>
      <button type="button" onClick={() => setTexting(person)} className={`${REACH} basis-20 border border-border bg-card px-3 text-foreground`} aria-label={`Text ${name}`} data-testid="one-to-call-text">
        <MessageCircle className="size-4 shrink-0" aria-hidden="true" />Text
      </button>
      {hasOthers && (
        <button type="button" onClick={() => setSkip((value) => value + 1)} aria-label="Someone else" title="Someone else" className="grid min-h-12 min-w-12 place-items-center rounded-full border border-border bg-card text-foreground focus-visible:outline-2 focus-visible:outline-ring" data-testid="one-to-call-next">
          <RefreshCw className="size-4" aria-hidden="true" />
        </button>
      )}
      <OpenerSheet person={texting} onClose={() => setTexting(null)} />
    </div>
  )
}

export function PeopleSection({ contacts, today, callFirst }: PeopleSectionProps & { callFirst: boolean }) {
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const contactCount = contacts.length
  return (
    <Section id="support-heading" label="People" testId="home-people">
      {!discreet && !callFirst && <DailyCall contacts={contacts} today={today} />}
      <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3">
        <Tile
          href="/contacts"
          icon={<Users className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} />}
          title="Your people"
          detail={
            discreet ? 'Open contacts' : contactCount === 0
              ? 'Add someone you can call'
              : `${contactCount} ${contactCount === 1 ? 'person' : 'people'} you can call`
          }
          testId="home-contacts"
        />
        <Tile
          href="/journal"
          icon={<NotebookPen className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} />}
          title="Write it down"
          detail="What actually happened today"
          testId="home-journal"
        />
      </div>
    </Section>
  )
}