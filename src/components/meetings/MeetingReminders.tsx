import { useMemo } from 'react'
import { Bell, Clock } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { DAY_NAMES, formatMeetingTime } from './meeting-utils'
import type { MeetingRecord } from './types'
import { useFavoriteMeetings, useMeetingsWithReminders } from './use-favorite-meetings'

const REMINDER_OPTIONS = [15, 30, 60]

interface NextReminder {
  meeting: MeetingRecord
  reminderTime: Date
}

function findNextReminder(meetings: MeetingRecord[]): NextReminder | null {
  const now = new Date()
  const today = now.getDay()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  let next: NextReminder | null = null
  let soonest = Infinity
  meetings.forEach((meeting) => {
    if (!meeting.reminderEnabled) return
    const [hours, minutes] = meeting.time.split(':').map(Number)
    const reminderMinutes = hours * 60 + minutes - meeting.reminderMinutesBefore
    let daysAhead = (meeting.dayOfWeek - today + 7) % 7
    if (daysAhead === 0 && reminderMinutes <= nowMinutes) daysAhead = 7
    const minutesUntil = daysAhead * 24 * 60 + reminderMinutes - nowMinutes
    if (minutesUntil >= 0 && minutesUntil < soonest) {
      soonest = minutesUntil
      const reminderTime = new Date(now)
      reminderTime.setDate(now.getDate() + daysAhead)
      reminderTime.setHours(Math.floor(reminderMinutes / 60), reminderMinutes % 60, 0, 0)
      next = { meeting, reminderTime }
    }
  })
  return next
}

function formatTimeUntil(date: Date): string {
  const minutes = Math.floor((date.getTime() - Date.now()) / 60000)
  if (minutes < 60) return `in ${minutes} minute${minutes !== 1 ? 's' : ''}`
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  if (hours < 24)
    return `in ${hours} hour${hours !== 1 ? 's' : ''}${remainder > 0 ? ` ${remainder} minute${remainder !== 1 ? 's' : ''}` : ''}`
  const days = Math.floor(hours / 24)
  return `in ${days} day${days !== 1 ? 's' : ''}`
}

export function MeetingReminders() {
  const { toast } = useToast()
  const favorites = useFavoriteMeetings()
  const setMeetingReminder = useRecoveryStore((s) => s.setMeetingReminder)
  const meetingsWithReminders = useMeetingsWithReminders()
  const nextReminder = useMemo(() => findNextReminder(meetingsWithReminders), [meetingsWithReminders])

  const toggleReminder = (meeting: MeetingRecord, enabled: boolean) => {
    setMeetingReminder(meeting.id, enabled, enabled ? meeting.reminderMinutesBefore || 30 : 0)
    toast({
      title: enabled ? 'Reminder enabled' : 'Reminder disabled',
      description: `${meeting.name} reminder ${enabled ? 'enabled' : 'disabled'}`,
    })
  }

  const changeReminderTime = (meeting: MeetingRecord, minutes: number) => {
    setMeetingReminder(meeting.id, true, minutes)
    toast({ title: 'Reminder updated', description: `You'll be notified ${minutes} minutes before ${meeting.name}` })
  }

  if (favorites.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Meeting Reminders</CardTitle>
          <CardDescription>Add meetings to your favorites to set up reminders</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No favorite meetings yet. Use the meeting finder to discover meetings and add them to your favorites.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {nextReminder && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              Next Reminder
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="font-medium">{nextReminder.meeting.name}</div>
              <div className="text-sm text-muted-foreground">
                {DAY_NAMES[nextReminder.meeting.dayOfWeek]} at {formatMeetingTime(nextReminder.meeting)}
              </div>
              <div className="text-sm font-medium text-primary">Reminder: {formatTimeUntil(nextReminder.reminderTime)}</div>
            </div>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Reminder Settings</CardTitle>
          <CardDescription>Manage reminders for your favorite meetings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {favorites.map((meeting) => (
            <div key={meeting.id} className="flex items-start justify-between gap-4 p-4 border rounded-lg">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{meeting.program}</Badge>
                  <div className="font-medium">{meeting.name}</div>
                </div>
                <div className="text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Clock className="h-3 w-3" />
                    {DAY_NAMES[meeting.dayOfWeek]} at {formatMeetingTime(meeting)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2">
                  {/* The original label pointed at an id the switch never had; the id is added so the label works. */}
                  <Switch
                    id={`reminder-${meeting.id}`}
                    checked={meeting.reminderEnabled}
                    onCheckedChange={(enabled) => toggleReminder(meeting, enabled)}
                  />
                  <Label htmlFor={`reminder-${meeting.id}`} className="text-sm">
                    {meeting.reminderEnabled ? 'Enabled' : 'Disabled'}
                  </Label>
                </div>
                {meeting.reminderEnabled && (
                  <Select
                    value={meeting.reminderMinutesBefore.toString()}
                    onValueChange={(value) => changeReminderTime(meeting, parseInt(value, 10))}
                  >
                    <SelectTrigger className="w-24" aria-label="Reminder time">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {REMINDER_OPTIONS.map((minutes) => (
                        <SelectItem key={minutes} value={minutes.toString()}>
                          {minutes} min
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
