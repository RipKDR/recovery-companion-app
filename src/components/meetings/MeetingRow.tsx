import { Fragment, useState } from 'react'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { hasOpenVenue, kindsOf, localStart, venueClosedNote, zoneNote } from './meeting-utils'
import { StartTime } from './StartTime'
import type { MeetingRecord } from './types'
import { formatDistance } from './places'

/** Where it is, then what kind: "Brunswick · 1.2 km · Women". The day is already the heading above. */
function DetailLine({ meeting, now, lead }: { meeting: MeetingRecord; now: Date; lead?: string }) {
  const { format, location, distanceKm } = meeting
  const town = typeof location === 'string' ? location : location?.city || location?.state
  const closed = venueClosedNote(meeting)
  const place = format === 'online' ? 'Online' : [town, format === 'hybrid' && 'or online'].filter(Boolean).join(' ')
  const parts = [
    lead,
    closed,
    // The note already says an online or hybrid meeting is online only.
    closed && format !== 'in-person' ? '' : place,
    distanceKm && hasOpenVenue(meeting) ? formatDistance(distanceKm) : '',
    zoneNote(meeting, now),
    ...kindsOf(meeting).slice(0, 2),
  ].filter((part): part is string => Boolean(part))
  return (
    <span className="mt-0.5 block text-sm leading-snug text-muted-foreground [overflow-wrap:anywhere]">
      {parts.map((part, index) => (
        // Each part stays whole, so a line never starts with a dot or splits "Open meeting".
        <Fragment key={part}>
          <span className={cn('inline', (part === closed || part === lead) && 'font-medium text-foreground')}>
            {part.slice(0, part.lastIndexOf(' ') + 1)}
            {/* The dot keeps to the last word, so a long part that wraps never leaves it alone on a line. */}
            <span>
              {part.slice(part.lastIndexOf(' ') + 1)}
              {index < parts.length - 1 && ' ·'}
            </span>
          </span>{' '}
        </Fragment>
      ))}
    </span>
  )
}

interface MeetingRowProps {
  meeting: MeetingRecord
  start: Date
  starred: boolean
  onOpen: (meeting: MeetingRecord, start: Date) => void
  /** Absent before setup, when there is nowhere to keep a star. */
  onStar?: (meeting: MeetingRecord) => void
  /** Said first and stronger: "In 25 min". */
  lead?: string
}

/** One meeting in a list: its time, its name, where it is, and a star to keep it. */
export function MeetingRow({ meeting, start, starred, onOpen, onStar, lead }: MeetingRowProps) {
  // The star answers the tap that filled it. One that was already filled stays put.
  const [popped, setPopped] = useState(false)
  return (
    <li data-flip={meeting.id} className="-mx-[min(0.75rem,3.75vw)] flex items-center gap-2 rounded-2xl px-[min(0.75rem,3.75vw)]">
      <button
        type="button"
        onClick={() => onOpen(meeting, start)}
        className="group flex min-h-16 min-w-0 flex-1 items-center gap-[min(0.875rem,4vw)] rounded-2xl py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
        data-testid={`meeting-result-${meeting.id}`}
      >
        <StartTime time={localStart(meeting, start).time} />
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <span className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug text-foreground group-hover:underline group-hover:underline-offset-4">
            {meeting.name || 'Meeting'}
          </span>
          <DetailLine meeting={meeting} now={start} lead={lead} />
        </span>
      </button>
      {onStar && (
        <button
          type="button"
          onClick={() => {
            setPopped(!starred)
            onStar(meeting)
          }}
          aria-pressed={starred}
          aria-label={`Save ${meeting.name || 'this meeting'} to your meetings`}
          className={cn(
            'flex h-[max(44px,min(2.75rem,12vw))] w-[max(44px,min(2.75rem,12vw))] shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            starred ? 'text-foreground' : 'text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground',
          )}
          data-testid={`button-star-${meeting.id}`}
        >
          <Star className={cn('h-[1.125rem] w-[1.125rem]', starred && 'fill-current', starred && popped && 'motion-pop')} aria-hidden="true" />
        </button>
      )}
    </li>
  )
}
