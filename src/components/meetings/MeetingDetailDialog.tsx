import { Calendar, Clock, ExternalLink, Link, MapPin, Navigation, Phone, Star } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { formatDistance } from '@/lib/location'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'
import { appendLoggedMeeting } from './meeting-log-store'
import {
  DAY_NAMES,
  createLoggedMeetingId,
  downloadICS,
  formatMeetingTime,
  meetingToICS,
  openMeetingGuide,
} from './meeting-utils'
import type { MeetingRecord } from './types'

interface MeetingDetailDialogProps {
  meeting: MeetingRecord
  open: boolean
  onOpenChange: (open: boolean) => void
  onLogAttendance?: (meeting: MeetingRecord) => void
}

export function MeetingDetailDialog({ meeting, open, onOpenChange, onLogAttendance }: MeetingDetailDialogProps) {
  const { toast } = useToast()
  const isFavorite = useRecoveryStore((s) => s.isFavoriteMeeting(meeting.id))
  const addFavoriteMeeting = useRecoveryStore((s) => s.addFavoriteMeeting)
  const removeFavoriteMeeting = useRecoveryStore((s) => s.removeFavoriteMeeting)
  const setMeetingReminder = useRecoveryStore((s) => s.setMeetingReminder)
  const profile = useRecoveryStore((s) => s.profile)
  const location = typeof meeting.location === 'string' ? undefined : meeting.location

  const toggleFavorite = () => {
    if (isFavorite) {
      removeFavoriteMeeting(meeting.id)
      toast({ title: 'Removed from favorites', description: `${meeting.name} removed from favorites` })
    } else {
      addFavoriteMeeting(meeting.id)
      toast({ title: 'Added to favorites', description: `${meeting.name} added to favorites` })
    }
  }

  const exportCalendar = () => {
    downloadICS(meetingToICS(meeting), `${meeting.name.replace(/[^a-z0-9]/gi, '_')}.ics`)
    toast({ title: 'Calendar export', description: 'Meeting added to calendar file' })
  }

  const openDirections = () => {
    if (location?.lat && location?.lng) {
      window.open(`https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`, '_blank')
    } else {
      toast({
        title: 'Directions unavailable',
        description: 'Location coordinates not available for this meeting',
        variant: 'destructive',
      })
    }
  }

  const openInMeetingGuide = () => {
    if (meeting.program === 'AA') openMeetingGuide(meeting.sourceId, profile?.timezone)
    else toast({ title: 'AA Meeting Guide', description: 'This feature is for AA meetings only' })
  }

  /** Cycles the reminder 15, 30, 60 minutes before. */
  const cycleReminder = () => {
    const current = meeting.reminderEnabled ? meeting.reminderMinutesBefore : 30
    const next = current === 15 ? 30 : current === 30 ? 60 : 15
    setMeetingReminder(meeting.id, true, next)
    toast({ title: 'Reminder set', description: `You'll be notified ${next} minutes before the meeting` })
  }

  const logAttendance = () => {
    if (onLogAttendance) {
      onLogAttendance(meeting)
    } else {
      const nowISO = new Date().toISOString()
      appendLoggedMeeting({
        ...meeting,
        id: createLoggedMeetingId(),
        date: nowISO.split('T')[0],
        createdAtISO: nowISO,
        updatedAtISO: nowISO,
      })
      toast({ title: 'Meeting logged', description: 'Your attendance has been recorded' })
    }
    onOpenChange(false)
  }

  const starClass = isFavorite ? 'fill-yellow-400 text-yellow-400' : ''

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline">{meeting.program}</Badge>
                <Badge variant={meeting.format === 'online' ? 'secondary' : 'default'}>{meeting.format}</Badge>
                <Badge variant="outline">{meeting.type}</Badge>
              </div>
              <DialogTitle className="text-xl">{meeting.name}</DialogTitle>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleFavorite}
              aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            >
              <Star className={`h-5 w-5 ${starClass}`} />
            </Button>
          </div>
        </DialogHeader>
        <DialogDescription asChild>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span>
                {DAY_NAMES[meeting.dayOfWeek]} at {formatMeetingTime(meeting)}
              </span>
            </div>

            {location && (
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <div className="font-medium">{location.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {location.address}
                      <br />
                      {location.city}
                      {location.state && `, ${location.state}`}
                      {location.zip && ` ${location.zip}`}
                      <br />
                      {location.country}
                    </div>
                    {!!meeting.distanceKm && (
                      <div className="text-xs text-muted-foreground mt-1">{formatDistance(meeting.distanceKm)} away</div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {meeting.onlineDetails && (
              <div className="space-y-2">
                <Separator />
                <div className="font-medium">Online Meeting Details</div>
                {meeting.onlineDetails.link && (
                  <div className="flex items-center gap-2">
                    <Link className="h-4 w-4 text-muted-foreground" />
                    <a
                      href={meeting.onlineDetails.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline flex items-center gap-1"
                    >
                      Join online meeting
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
                {meeting.onlineDetails.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <a href={`tel:${meeting.onlineDetails.phone}`} className="text-primary hover:underline">
                      {meeting.onlineDetails.phone}
                    </a>
                    {meeting.onlineDetails.accessCode && (
                      <span className="text-sm text-muted-foreground">
                        (Access Code: {meeting.onlineDetails.accessCode})
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {meeting.notes && (
              <>
                <Separator />
                <div>
                  <div className="font-medium mb-1">Notes</div>
                  <div className="text-sm text-muted-foreground whitespace-pre-wrap">{meeting.notes}</div>
                </div>
              </>
            )}

            <Separator />
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={logAttendance} className="w-full">
                Log Attendance
              </Button>
              <Button variant="outline" onClick={toggleFavorite} className="w-full">
                <Star className={`h-4 w-4 mr-2 ${starClass}`} />
                {isFavorite ? 'Remove Favorite' : 'Add Favorite'}
              </Button>
              {location && (
                <Button variant="outline" onClick={openDirections} className="w-full">
                  <Navigation className="h-4 w-4 mr-2" />
                  Directions
                </Button>
              )}
              <Button variant="outline" onClick={exportCalendar} className="w-full">
                <Calendar className="h-4 w-4 mr-2" />
                Export Calendar
              </Button>
              {meeting.program === 'AA' && (
                <Button variant="outline" onClick={openInMeetingGuide} className="w-full">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open in Meeting Guide
                </Button>
              )}
              <Button variant="outline" onClick={cycleReminder} className="w-full">
                <Clock className="h-4 w-4 mr-2" />
                {meeting.reminderEnabled ? `Reminder: ${meeting.reminderMinutesBefore} min` : 'Set Reminder'}
              </Button>
            </div>
          </div>
        </DialogDescription>
      </DialogContent>
    </Dialog>
  )
}
