import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { Calendar, MapPin, Plus, Star, Trash2, Users } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { LogMeetingDialog, emptyLogMeetingForm, type LogMeetingForm } from '@/components/meetings/LogMeetingDialog'
import { MeetingFinder } from '@/components/meetings/MeetingFinder'
import { MeetingReminders } from '@/components/meetings/MeetingReminders'
import { SmsMeetingLookup } from '@/components/meetings/SmsMeetingLookup'
import { appendLoggedMeeting, removeLoggedMeeting } from '@/components/meetings/meeting-log-store'
import { createLoggedMeetingId, describeLocation } from '@/components/meetings/meeting-utils'
import { toMeetingRecord, type MeetingRecord } from '@/components/meetings/types'
import { useFavoriteMeetings } from '@/components/meetings/use-favorite-meetings'

type MeetingsTab = 'log' | 'finder' | 'reminders'

function isMeetingsTab(value: string): value is MeetingsTab {
  return value === 'log' || value === 'finder' || value === 'reminders'
}

/** The attended date, falling back to when the entry was created. */
function attendedDate(meeting: MeetingRecord): Date | null {
  if (meeting.date) return new Date(meeting.date)
  if (meeting.createdAtISO) return new Date(meeting.createdAtISO)
  return null
}

function sortTime(meeting: MeetingRecord): number {
  const time = attendedDate(meeting)?.getTime() ?? 0
  return isNaN(time) ? 0 : time
}

function fellowshipBadgeClass(fellowship: string): string {
  switch (fellowship) {
    case 'NA':
      return 'bg-primary text-primary-foreground'
    case 'AA':
      return 'bg-accent text-accent-foreground'
    case 'CA':
      return 'bg-secondary text-secondary-foreground'
    case 'SMART':
      return 'bg-muted text-muted-foreground'
    default:
      return 'bg-secondary text-secondary-foreground'
  }
}

function formatAttendedDate(meeting: MeetingRecord): string {
  const date = meeting.date ? new Date(meeting.date) : meeting.createdAtISO ? new Date(meeting.createdAtISO) : null
  if (!date || isNaN(date.getTime())) return 'Date unknown'
  return format(date, 'EEEE, MMMM d, yyyy')
}

export default function Meetings() {
  const [activeTab, setActiveTab] = useState<MeetingsTab>('log')
  const [isLogDialogOpen, setIsLogDialogOpen] = useState(false)
  const [form, setForm] = useState<LogMeetingForm>(emptyLogMeetingForm)
  const { toast } = useToast()
  const favorites = useFavoriteMeetings()
  const rawMeetings = useRecoveryStore((s) => s.meetings)

  // Newest first. The original sorted the store array in place inside the selector.
  const meetings = useMemo(
    () => (rawMeetings || []).map(toMeetingRecord).sort((a, b) => sortTime(b) - sortTime(a)),
    [rawMeetings],
  )
  const recentCount = useMemo(() => {
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 30)
    return meetings.filter((meeting) => {
      const date = attendedDate(meeting)
      return !!date && !isNaN(date.getTime()) && date >= cutoff
    }).length
  }, [meetings])
  const remindersOn = favorites.filter((meeting) => meeting.reminderEnabled).length

  const saveMeeting = () => {
    if (!form.name || !form.location || !form.date) {
      toast({
        title: 'Missing fields',
        description: 'Please fill in meeting name, location, and date',
        variant: 'destructive',
      })
      return
    }
    const attended = new Date(form.date)
    const nowISO = new Date().toISOString()
    appendLoggedMeeting({
      id: createLoggedMeetingId(),
      name: form.name,
      dayOfWeek: attended.getDay(),
      time: `${String(attended.getHours()).padStart(2, '0')}:${String(attended.getMinutes()).padStart(2, '0')}`,
      format: 'in-person',
      type: 'other',
      program: form.type === 'NA' || form.type === 'AA' ? form.type : 'NA',
      source: 'manual',
      isFavorite: false,
      reminderEnabled: false,
      reminderMinutesBefore: 30,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      date: form.date,
      notes: form.notes,
      location: form.location ? { name: '', address: form.location, city: '', country: 'US' } : undefined,
    })
    toast({ title: 'Meeting logged', description: 'Your meeting attendance has been recorded' })
    setIsLogDialogOpen(false)
    setForm(emptyLogMeetingForm())
  }

  const deleteMeeting = (meetingId: string, name: string) => {
    if (!confirm(`Delete meeting "${name}"?`)) return
    removeLoggedMeeting(meetingId)
    toast({ title: 'Meeting deleted', description: 'Meeting has been removed from your log' })
  }

  /** Prefills the log form from a favourite or a search result and opens it. */
  const logFromMeeting = (meeting: MeetingRecord) => {
    setForm({
      name: meeting.name,
      type: meeting.program || 'NA',
      location: describeLocation(meeting.location),
      date: new Date().toISOString().split('T')[0],
      notes: meeting.notes || '',
    })
    setIsLogDialogOpen(true)
    setActiveTab('log')
  }

  return (
    <>
      <div className="max-w-3xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-8">
        <header className="mb-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-3xl font-semibold text-foreground mb-2" data-testid="text-meetings-title">
                Meeting Tracker
              </h1>
              <p className="text-base text-muted-foreground">Keep track of meetings you've attended</p>
            </div>
            <Button onClick={() => setIsLogDialogOpen(true)} className="gap-2 shrink-0" data-testid="button-add-meeting">
              <Plus className="h-4 w-4" />
              Log Meeting
            </Button>
          </div>
        </header>

        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            if (isMeetingsTab(value)) setActiveTab(value)
          }}
          className="space-y-6"
        >
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="log">Meeting Log</TabsTrigger>
            <TabsTrigger value="finder">Find Meetings</TabsTrigger>
            <TabsTrigger value="reminders">
              Reminders
              {remindersOn > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {remindersOn}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="log" className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Total Meetings</CardDescription>
                  <CardTitle className="text-3xl" data-testid="text-total-meetings">
                    {meetings.length}
                  </CardTitle>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardDescription>Last 30 Days</CardDescription>
                  <CardTitle className="text-3xl" data-testid="text-recent-meetings">
                    {recentCount}
                  </CardTitle>
                </CardHeader>
              </Card>
            </div>

            {favorites.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Star className="h-5 w-5" />
                    Favorite Meetings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {favorites.slice(0, 3).map((meeting) => (
                      <div
                        key={meeting.id}
                        className="flex items-center justify-between p-2 border rounded-lg cursor-pointer hover:bg-accent"
                        role="button"
                        tabIndex={0}
                        onClick={() => logFromMeeting(meeting)}
                        onKeyDown={(event) => {
                          if (event.key !== 'Enter' && event.key !== ' ') return
                          event.preventDefault()
                          logFromMeeting(meeting)
                        }}
                      >
                        <div>
                          <div className="font-medium text-sm">{meeting.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {(typeof meeting.location === 'string' ? undefined : meeting.location?.city) || 'Location TBD'}
                          </div>
                        </div>
                        <Badge variant="outline">{meeting.program}</Badge>
                      </div>
                    ))}
                    {favorites.length > 3 && (
                      <Button variant="ghost" size="sm" className="w-full" onClick={() => setActiveTab('finder')}>
                        View all favorites ({favorites.length})
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <SmsMeetingLookup />

            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Meeting History</h2>
              {meetings.length === 0 && (
                <Card>
                  <CardContent className="pt-6 text-center">
                    <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground mb-4">No meetings logged yet</p>
                    <Button onClick={() => setIsLogDialogOpen(true)} data-testid="button-first-meeting">
                      Log Your First Meeting
                    </Button>
                  </CardContent>
                </Card>
              )}
              {meetings.map((meeting) => {
                const fellowship = meeting.type ?? (meeting.program || 'NA')
                return (
                  <Card key={meeting.id} className="hover-elevate" data-testid={`meeting-${meeting.id}`}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className={fellowshipBadgeClass(fellowship)}>{fellowship}</Badge>
                            <CardTitle className="text-lg">{meeting.name}</CardTitle>
                          </div>
                          <div className="space-y-1 text-sm text-muted-foreground">
                            <div className="flex items-center gap-2">
                              <MapPin className="h-3 w-3" />
                              {describeLocation(meeting.location) || 'Location TBD'}
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-3 w-3" />
                              {formatAttendedDate(meeting)}
                            </div>
                          </div>
                        </div>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() => deleteMeeting(meeting.id, meeting.name)}
                          aria-label={`Delete ${meeting.name}`}
                          data-testid={`button-delete-${meeting.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    {meeting.notes && (
                      <CardContent>
                        <p className="text-sm">{meeting.notes}</p>
                      </CardContent>
                    )}
                  </Card>
                )
              })}
            </div>
          </TabsContent>

          <TabsContent value="finder" className="space-y-6">
            {/* The original also passed logFromMeeting here, which switched tabs and unmounted the detail dialog
                it had just opened; a tap now opens the meeting detail, which has its own Log Attendance. */}
            <MeetingFinder />
          </TabsContent>
          <TabsContent value="reminders" className="space-y-6">
            <MeetingReminders />
          </TabsContent>
        </Tabs>
      </div>

      <LogMeetingDialog
        open={isLogDialogOpen}
        onOpenChange={setIsLogDialogOpen}
        form={form}
        onFormChange={setForm}
        onSave={saveMeeting}
      />
    </>
  )
}
