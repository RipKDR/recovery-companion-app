import { Bell, MapPin } from 'lucide-react'
import { formatDistance } from '@/lib/location'
import { Section, RowGlyph, RowLink } from '@/components/ui/section'
import { localStart, meetingWarnings } from '@/components/meetings/meeting-utils'
import { StartTime } from '@/components/meetings/StartTime'
import { minutesUntilStart, untilReminder, type MeetingView } from './meetings'

const SHOWN = 3

interface MeetingsSectionProps {
  soon: MeetingView[]
  nextReminder: { meeting: MeetingView; minutesUntil: number } | null
  now: Date
  cacheNote?: string | null
  /** On a shared phone: no meeting names, programs or the word "meeting" on Home. */
  discreet?: boolean
}

/**
 * Meetings in the next hour lead with their start time; otherwise one quiet way into the finder.
 * Discreet mode keeps the times and drops what would name the fellowship.
 */
export function MeetingsSection({ soon, nextReminder, now, cacheNote, discreet = false }: MeetingsSectionProps) {
  const meta = soon.length > 0 ? `${soon.length} in the next hour` : undefined

  return (
    <Section id="meetings-heading" label={discreet ? 'Coming up' : 'Meetings'} meta={meta} testId="home-meetings">
      {soon.slice(0, SHOWN).map((meeting) => {
        const minutes = minutesUntilStart(meeting, now)
        const when = minutes === 0 ? 'Starting now' : `In ${minutes} min`
        const where = meeting.location && meeting.distanceKm ? formatDistance(meeting.distanceKm) : undefined
        return (
          <RowLink
            key={meeting.id}
            href="/meetings?tab=finder"
            leading={<StartTime time={localStart(meeting, now).time} />}
            title={discreet ? when : meeting.name || 'Meeting'}
            detail={[...(discreet ? [where] : [when, meeting.program, where]), ...meetingWarnings(meeting.record, now)].filter(Boolean).join(' · ') || undefined}
            testId={`home-meeting-${meeting.id}`}
          />
        )
      })}

      {soon.length > 0 && cacheNote && (
        <p className="py-2.5 text-[0.8125rem] leading-snug text-muted-foreground" role="status" data-testid="home-meetings-cache">
          {cacheNote}
        </p>
      )}

      {soon.length > SHOWN && (
        <RowLink href="/meetings?tab=finder" title={`View all ${soon.length}`} testId="home-meetings-all" />
      )}

      {nextReminder && (
        <RowLink
          href="/meetings?tab=reminders"
          leading={
            <RowGlyph>
              <Bell className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
            </RowGlyph>
          }
          title={discreet ? 'Your next reminder' : nextReminder.meeting.name || 'Meeting'}
          detail={[untilReminder(nextReminder.minutesUntil), ...meetingWarnings(nextReminder.meeting.record, now)].join(' · ')}
          testId="home-next-reminder"
        />
      )}

      {soon.length === 0 && (
        <RowLink
          href="/meetings?tab=finder"
          leading={
            <RowGlyph>
              <MapPin className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
            </RowGlyph>
          }
          title={discreet ? 'Find a group' : 'Find a meeting'}
          detail="Near you, or online"
          testId="home-find-meeting"
        />
      )}
    </Section>
  )
}