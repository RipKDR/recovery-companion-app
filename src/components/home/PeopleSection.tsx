import { LifeBuoy, NotebookPen, Phone, Users } from 'lucide-react'
import { SceneQuickAccess } from '@/components/scenes/SceneQuickAccess'
import { HomeSection, RowAnchor, RowGlyph, RowLink } from './HomeSection'

export interface SponsorLine {
  name?: string
  phone: string
}

interface PeopleSectionProps {
  sponsor: SponsorLine | null
  contactCount: number
  discreet: boolean
}

/** Keeps a leading + and the digits; drops spaces, dashes and brackets so the dialler gets a clean number. */
function telHref(phone: string): string {
  return `tel:${phone.replace(/(?!^\+)[^\d]/g, '')}`
}

/**
 * Where to turn: a known sponsor number first, one tap from a call, then a scene plan for the moment, the people list,
 * the journal and the safety plan. SOS stays the one floating emergency action; nothing here floats over Home.
 */
export function PeopleSection({ sponsor, contactCount, discreet }: PeopleSectionProps) {
  const sponsorTitle = sponsor?.name ? `Call ${sponsor.name}` : discreet ? 'Make a call' : 'Call your sponsor'

  return (
    <HomeSection id="support-heading" label="Support" testId="home-people">
      {sponsor && (
        <RowAnchor
          href={telHref(sponsor.phone)}
          leading={
            <RowGlyph strong>
              <Phone className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
            </RowGlyph>
          }
          title={sponsorTitle}
          detail={discreet ? undefined : 'Your sponsor'}
          testId="home-call-sponsor"
        />
      )}
      <SceneQuickAccess variant="row" />
      <RowLink
        href="/contacts"
        leading={
          <RowGlyph>
            <Users className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
          </RowGlyph>
        }
        title="Your people"
        detail={
          contactCount === 0
            ? 'Add someone you can call'
            : `${contactCount} ${contactCount === 1 ? 'person' : 'people'} you can call`
        }
        testId="home-contacts"
      />
      <RowLink
        href="/journal"
        leading={
          <RowGlyph>
            <NotebookPen className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
          </RowGlyph>
        }
        title="Write it down"
        detail="What actually happened today"
        testId="home-journal"
      />
      <RowLink
        href="/emergency"
        leading={
          <RowGlyph>
            <LifeBuoy className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
          </RowGlyph>
        }
        title="Your safety plan"
        detail="For when it gets hard"
        testId="home-safety-plan"
      />
    </HomeSection>
  )
}
