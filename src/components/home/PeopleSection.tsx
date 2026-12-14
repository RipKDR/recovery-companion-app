import type { ReactNode } from 'react'
import { Link } from 'wouter'
import { NotebookPen, Users } from 'lucide-react'
import { Section } from '@/components/ui/section'

interface PeopleSectionProps {
  contactCount: number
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

/** Where to turn on Home: the people list and the journal, as two tiles. */
export function PeopleSection({ contactCount }: PeopleSectionProps) {
  return (
    <Section id="support-heading" label="Support" testId="home-people">
      <div className="mt-2 grid grid-cols-2 gap-3">
        <Tile
          href="/contacts"
          icon={<Users className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} />}
          title="Your people"
          detail={
            contactCount === 0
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
