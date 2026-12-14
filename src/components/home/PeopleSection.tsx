import { NotebookPen, Users } from 'lucide-react'
import { Section, RowGlyph, RowLink } from '@/components/ui/section'

interface PeopleSectionProps {
  contactCount: number
}

/** Where to turn on Home: the people list and the journal. */
export function PeopleSection({ contactCount }: PeopleSectionProps) {

  return (
    <Section id="support-heading" label="Support" testId="home-people">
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
    </Section>
  )
}
