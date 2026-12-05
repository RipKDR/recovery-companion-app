import { Navigation } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { formatDistance } from '@/lib/location'
import { cn } from '@/lib/utils'
import { formatMeetingTime, minutesUntilStart, type MeetingView } from './meetings'

interface MeetingRowProps {
  meeting: MeetingView
  onClick: () => void
  /** "compact" is the smaller row used inside the risk suggestions sheet. */
  compact?: boolean
}

export function MeetingRow({ meeting, onClick, compact = false }: MeetingRowProps) {
  const minutes = minutesUntilStart(meeting)
  return (
    <div
      className={cn(
        'flex items-center justify-between border rounded-lg cursor-pointer hover:bg-accent transition-colors',
        compact ? 'p-2' : 'p-3',
      )}
      onClick={onClick}
    >
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-1">
          <Badge variant="outline" className="text-xs">
            {meeting.program}
          </Badge>
          <span className={cn('font-medium', compact ? 'text-xs' : 'text-sm')}>{meeting.name}</span>
        </div>
        <div className="text-xs text-muted-foreground">
          {formatMeetingTime(meeting)} • {minutes === 0 ? 'Starting now' : `in ${minutes} min`}
          {meeting.location && meeting.distanceKm ? <span> • {formatDistance(meeting.distanceKm)}</span> : null}
        </div>
      </div>
      <Navigation className={cn('text-muted-foreground', compact ? 'h-3 w-3' : 'h-4 w-4')} />
    </div>
  )
}
