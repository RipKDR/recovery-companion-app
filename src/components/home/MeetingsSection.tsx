import { Bell, MapPin } from 'lucide-react'
import { formatDistance } from '@/lib/location'
import { HomeSection, RowGlyph, RowLink } from './HomeSection'
import { minutesUntilStart, type MeetingView } from './meetings'

const SHOWN = 3

/** "7:30" and "PM", split so the time can lead the row in mono and the half of the day sits small beside it. */
function clockParts(time: string): { clock: string; half: string } {
  const [hourText = '0', minutes = '00'] = time.split(':')
  const hour = Number.parseInt(hourText, 10) || 0
  return { clock: `${hour % 12 || 12}:${minutes}`, half: hour >= 12 ? 'PM' : 'AM' }
}

function untilReminder(minutes: number): string {
  if (minutes < 60) return `Reminder in ${minutes} min`
  if (minutes < 24 * 60) {
    const hours = Math.floor(minutes / 60)
    const rest = minutes % 60
    return rest === 0 ? `Reminder in ${hours}h` : `Reminder in ${hours}h ${rest}m`
  }
  const days = Math.floor(minutes / (24 * 60))
  return `Reminder in ${days} ${days === 1 ? 'day' : 'days'}`
}

function StartTime({ time }: { time: string }) {
  const { clock, half } = clockParts(time)
  return (
    <span className="flex w-12 flex-col items-start leading-none">
      <span className="font-mono text-[0.9375rem] font-semibold tabular-nums tracking-[-0.02em] text-foreground">{clock}</span>
      <span className="mt-1 font-mono text-[0.625rem] font-semibold tracking-[0.12em] text-muted-foreground">{half}</span>
    </span>
  )
}

interface MeetingsSectionProps {
  soon: MeetingView[]
  nextReminder: { meeting: MeetingView; minutesUntil: number } | null
}

/** Meetings in the next hour lead with their start time; otherwise one quiet way into the finder. */
export function MeetingsSection({ soon, nextReminder }: MeetingsSectionProps) {
  const meta = soon.length > 0 ? `${soon.length} in the next hour` : undefined

  return (
    <HomeSection id="meetings-heading" label="Meetings" meta={meta} testId="home-meetings">
      {soon.slice(0, SHOWN).map((meeting) => {
        const minutes = minutesUntilStart(meeting)
        const when = minutes === 0 ? 'Starting now' : `In ${minutes} min`
        const where = meeting.location && meeting.distanceKm ? formatDistance(meeting.distanceKm) : undefined
        return (
          <RowLink
            key={meeting.id}
            href="/meetings?tab=finder"
            leading={<StartTime time={meeting.time} />}
            title={meeting.name || 'Meeting'}
            detail={[when, meeting.program, where].filter(Boolean).join(' · ')}
            testId={`home-meeting-${meeting.id}`}
          />
        )
      })}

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
          title={nextReminder.meeting.name || 'Meeting'}
          detail={untilReminder(nextReminder.minutesUntil)}
          testId="home-next-reminder"
        />
      )}

      {soon.length === 0 && (
        <RowLink
          href="/meetings"
          leading={
            <RowGlyph>
              <MapPin className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
            </RowGlyph>
          }
          title="Find a meeting"
          detail="Near you, or online"
          testId="home-find-meeting"
        />
      )}
    </HomeSection>
  )
}
