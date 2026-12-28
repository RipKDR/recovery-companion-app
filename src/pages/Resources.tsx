import type { ReactNode } from 'react'
import { meetingLine, naAustralia, telHref } from '@/components/emergency/support-lines'
import { ArrowUpRight, BookOpen, Briefcase, DoorOpen, FileText, HeartHandshake, Map as MapIcon, MessageSquare, Phone, Presentation, Users } from 'lucide-react'
import { RowAnchor, RowGlyph, RowLink, Section } from '@/components/ui/section'
import { useRecoveryStore } from '@/store'
import { NA_AUSTRALIA_MEETINGS } from '@/components/meetings/meeting-utils'

const GLYPH = 'h-[1.125rem] w-[1.125rem]'

interface ResourceLink {
  title: string
  detail: string
  url: string
  icon: ReactNode
  testId: string
}

const MEETINGS: ResourceLink[] = [
  {
    ...NA_AUSTRALIA_MEETINGS,
    icon: <MapIcon className={GLYPH} strokeWidth={1.75} aria-hidden="true" />,
    testId: 'link-find-meetings',
  },
  {
    title: 'Printable meeting lists',
    detail: 'Your area’s schedule on paper',
    url: 'https://www.na.org.au/multi/print-a-meetings-list/',
    icon: <FileText className={GLYPH} strokeWidth={1.75} aria-hidden="true" />,
    testId: 'link-print-meetings',
  },
]

const READING: ResourceLink[] = [
  {
    title: 'NA Today',
    detail: 'Recovery stories from members in Australia',
    url: 'https://www.na.org.au/multi/category/na-today-blog/',
    icon: <BookOpen className={GLYPH} strokeWidth={1.75} aria-hidden="true" />,
    testId: 'link-na-today',
  },
  {
    title: 'Information about NA',
    detail: 'What NA is and how it works. A PDF from NA World Services',
    url: 'https://na.org/wp-content/uploads/2026/07/2302_InfoNA_2026.pdf',
    icon: <FileText className={GLYPH} strokeWidth={1.75} aria-hidden="true" />,
    testId: 'link-info-brochure',
  },
  {
    title: 'Member survey, 2013',
    detail: 'Who comes to NA in Australia',
    url: 'https://www.na.org.au/multi/2013-na-members-survey/',
    icon: <Users className={GLYPH} strokeWidth={1.75} aria-hidden="true" />,
    testId: 'link-member-survey',
  },
]

const PROFESSIONALS: ResourceLink[] = [
  {
    title: 'For professionals',
    detail: 'For counsellors, health workers and the courts',
    url: 'https://www.na.org.au/multi/healthcare-professionals/',
    icon: <Briefcase className={GLYPH} strokeWidth={1.75} aria-hidden="true" />,
    testId: 'link-professionals',
  },
  {
    title: 'Book a presentation',
    detail: 'NA members talk to your staff or clients',
    url: 'https://www.na.org.au/multi/contact-public-relations/',
    icon: <HeartHandshake className={GLYPH} strokeWidth={1.75} aria-hidden="true" />,
    testId: 'link-presentation',
  },
  {
    title: 'Online H&I presentations',
    detail: 'For hospitals and institutions, by video',
    url: 'https://www.na.org.au/multi/online-hospitals-and-institutions-hi-presentations/',
    icon: <Presentation className={GLYPH} strokeWidth={1.75} aria-hidden="true" />,
    testId: 'link-online-hi',
  },
]

/** Leaving the app for a phone call or a web page, said by the arrow instead of a chevron. */
const LEAVES = <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />

function LinkList({ links }: { links: ResourceLink[] }) {
  return (
    <ul className="plate rows">
      {links.map((link) => (
        <li key={link.testId}>
          <RowAnchor
            href={link.url}
            external
            testId={link.testId}
            leading={<RowGlyph>{link.icon}</RowGlyph>}
            title={link.title}
            detail={link.detail}
            trailing={LEAVES}
          />
        </li>
      ))}
    </ul>
  )
}

export default function Resources() {
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-5">
        <h1
          className="font-serif text-[min(2.5rem,12vw)] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]"
          data-testid="text-resources-title"
        >
          Resources
        </h1>
        <p className="mt-4 text-[1.1875rem] font-semibold leading-snug tracking-[-0.015em] text-foreground">Help from the fellowship</p>
        <p className="mt-1 text-base text-muted-foreground">Phone lines, meetings and reading from NA Australia.</p>
      </header>

      <div className="space-y-7">
        <Section id="resources-coming-back" label={discreet ? 'After a break' : 'If you’ve used'} testId="resources-coming-back">
          <div className="plate rows">
            <RowLink
              href="/coming-back"
              testId="link-coming-back"
              leading={
                <RowGlyph>
                  <DoorOpen className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                </RowGlyph>
              }
              title="Coming back"
              detail={discreet ? 'Someone to ring, and a group today' : 'Someone to ring, a meeting today, and staying safe'}
            />
          </div>
        </Section>

        <Section id="resources-call" label="Call or text" testId="resources-call">
          <ul className="plate rows">
            <li>
              <RowAnchor
                href={telHref(naAustralia)}
                testId="link-helpline"
                leading={
                  <RowGlyph strong>
                    <Phone className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                  </RowGlyph>
                }
                title="NA Helpline"
                detail={
                  <>
                    {naAustralia.detail}
                    <span className="mt-1 block font-mono text-sm font-semibold tabular-nums tracking-[0.02em] text-foreground">
                      {naAustralia.number}
                    </span>
                  </>
                }
                trailing={LEAVES}
              />
            </li>
            <li>
              <RowAnchor
                href={telHref(meetingLine)}
                testId="link-meeting-info"
                leading={
                  <RowGlyph>
                    <Phone className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                  </RowGlyph>
                }
                title={meetingLine.name}
                detail={
                  <>
                    {meetingLine.detail}
                    <span className="mt-1 block font-mono text-sm font-semibold tabular-nums tracking-[0.02em] text-foreground">
                      {meetingLine.number}
                    </span>
                  </>
                }
                trailing={LEAVES}
              />
            </li>
            <li>
              <RowLink
                href="/meetings?tab=text"
                testId="link-text-meeting-line"
                leading={
                  <RowGlyph>
                    <MessageSquare className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                  </RowGlyph>
                }
                title="Text for meetings"
                detail="Send your postcode and state; the app writes the message"
              />
            </li>
          </ul>
        </Section>

        <Section id="resources-meetings" label="Meetings" testId="resources-meetings">
          <LinkList links={MEETINGS} />
        </Section>

        <Section id="resources-reading" label="Reading" testId="resources-reading">
          <LinkList links={READING} />
        </Section>

        <Section id="resources-professionals" label="For professionals" testId="resources-professionals">
          <LinkList links={PROFESSIONALS} />
        </Section>
      </div>

      <p className="mt-10 text-sm leading-relaxed text-muted-foreground">
        Web links open NA Australia’s or NA World Services’ own pages in your browser. Recovery Companion is an independent
        app, not affiliated with or endorsed by Narcotics Anonymous.
      </p>
    </div>
  )
}
