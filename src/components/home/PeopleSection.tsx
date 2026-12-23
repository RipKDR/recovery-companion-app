import { useState, type ReactNode } from 'react'
import { Link } from 'wouter'
import { MessageCircle, NotebookPen, Phone, Users } from 'lucide-react'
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

/** Where to turn on Home: one person to call today, then the people list and the journal as two tiles. */
export function PeopleSection({ contacts, today }: PeopleSectionProps) {
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const contactCount = contacts.length
  const [skip, setSkip] = useState(0)
  const [texting, setTexting] = useState<{ name: string; phone: string } | null>(null)
  const person = discreet ? null : oneToCall(contacts, today, skip)
  const hasOthers = person !== null && oneToCall(contacts, today, skip + 1)?.id !== person.id

  return (
    <Section id="support-heading" label="Support" testId="home-people">
      {person && (
        <div className="mt-2 rounded-3xl border border-border/80 bg-card p-4" data-testid="one-to-call">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <p className="min-w-0 [overflow-wrap:anywhere]">
              <span className="block text-[0.8125rem] font-semibold text-muted-foreground">Someone to call today</span>
              <span className="mt-0.5 block font-serif text-[1.625rem] font-medium leading-tight tracking-[-0.015em] text-foreground [overflow-wrap:anywhere]" aria-live="polite">
                {firstName(person.name)}
              </span>
            </p>
            {hasOthers && (
              <button
                type="button"
                onClick={() => setSkip((value) => value + 1)}
                className="-mr-1 min-h-11 shrink-0 rounded-full px-2 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                data-testid="one-to-call-next"
              >
                Someone else
              </button>
            )}
          </div>
          <div className="mt-3 flex gap-2.5">
            <a href={`tel:${dial(person.phone)}`} onClick={() => haptics.success()} className={`${REACH} bg-foreground text-background`} aria-label={`Call ${firstName(person.name)}`} data-testid="one-to-call-phone">
              <Phone className="h-4 w-4" aria-hidden="true" />
              Call
            </a>
            <button type="button" onClick={() => setTexting(person)} className={`${REACH} bg-foreground/[0.07] text-foreground`} aria-label={`Text ${firstName(person.name)}`} data-testid="one-to-call-text">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Text
            </button>
          </div>
        </div>
      )}
      {!discreet && <OpenerSheet person={texting} onClose={() => setTexting(null)} />}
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