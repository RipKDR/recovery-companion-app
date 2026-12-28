import { useId, useState } from 'react'
import { CalendarPlus, Coffee, ExternalLink, House, MapPin, Phone, Quote, Star, Video } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { downloadBlob } from '@/lib/export'
import { useLocalClock } from '@/hooks/use-local-clock'
import { haptics } from '@/lib/haptics'
import { dial } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { RowAnchor, RowButton, RowGlyph, RowLink } from '@/components/ui/section'
import { Choice, Question, Submit } from '@/components/home/check-in-kit'
import { meetingLine } from '@/components/emergency/support-lines'
import {
  DAY_NAMES,
  dayLabel,
  formatLabel,
  formatTime,
  hasOpenVenue,
  hostOf,
  kindsOf,
  localStart,
  meetingToICS,
  venueClosedNote,
  zoneNote,
  AA_FINDER_URL,
  NA_AUSTRALIA_LIST,
  NA_WORLD_MEETINGS,
} from './meeting-utils'
import { AskIfOn } from './AskIfOn'
import { reflectOn } from './reflect-on'
import type { MeetingRecord } from './types'
import { startNow } from './tonight'
import { useLiveMeeting } from './use-favorite-meetings'
import { canScheduleReminders, ensureNotificationPermission } from '@/components/settings/notification-manager'
import { formatDistance } from './places'

const REMINDERS = [
  { minutes: 0, label: 'Off' },
  { minutes: 15, label: '15 min' },
  { minutes: 30, label: '30 min' },
  { minutes: 60, label: '1 hour' },
]

const GLYPH = 'h-[1.125rem] w-[1.125rem]'

interface MeetingDetailDialogProps {
  /** The meeting to show. Kept by the page while the sheet closes, so the content does not vanish mid-animation. */
  meeting: MeetingRecord | null
  start?: Date
  /** null when unchosen; omitted in discreet mode and before setup. */
  homeGroupId?: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Opens the log, filled in from this meeting. */
  onLog?: (meeting: MeetingRecord) => void
  /** Before setup: when and where only, since nothing can be kept yet. */
  guest?: boolean
}

/** "Today at 7:30 PM · every Thursday", or "Saturday at 10:00 AM · every week" when the next one is days away. */
function whenLine(meeting: MeetingRecord, start: Date | undefined, now: Date): string {
  if (!start) return 'Time not listed. Check with the group before you go.'
  const { dayOfWeek, time } = localStart(meeting, start)
  const label = start < now ? 'Started' : dayLabel(start, now)
  const weekday = DAY_NAMES[dayOfWeek] ?? ''
  const repeat = label === weekday ? 'every week' : `every ${weekday}`
  const note = zoneNote(meeting, start)
  // Beside "8:00 PM Perth time", the first time has to say whose it is.
  return [`${label} at ${formatTime(time)}${note.endsWith(' time') ? ' your time' : ''}`, note, repeat].filter(Boolean).join(' · ')
}

/**
 * A dial-in number as lists write it, "<number>,,<meeting id>#,,<passcode># Australia". Only the number is dialled; what
 * follows the first comma is typed on the keypad once the call connects.
 */
function dialIn(phone: string | undefined): { number: string; href: string; keys: string[] } | null {
  const [first = '', ...rest] = (phone ?? '').split(',')
  const number = dial(/^[+\d][\d ().-]*|^\([\d ().-]+/.exec(first.trim())?.[0] ?? '')
  if (!number) return null
  return {
    number: number.replace(/^(\+61)([2-478])(\d{4})(\d{4})$/, '$1 $2 $3 $4'),
    href: `tel:${number}`,
    keys: rest.flatMap((part) => /^[\d*# ]*\d[\d*# ]*/.exec(part.trim())?.[0].replaceAll(' ', '') ?? []),
  }
}

/** Only known publishers. A saved row can belong to a different list from the one in Settings. */
function correctionSite(meeting: MeetingRecord, currentList?: string) {
  if (meeting.source !== 'bmlt' || meeting.program !== 'NA') return
  const [id, savedList] = meeting.id.split('@')
  const list = savedList ?? currentList
  if (list && list !== NA_AUSTRALIA_LIST) return
  if (/^bmlt_\d+$/.test(id)) return { url: meetingLine.source, detail: 'Open NA Australia’s contact page.' }
  if (/^bmlt_v\d+$/.test(id)) return { url: 'https://virtual-na.org/', detail: 'Open Virtual NA’s site.' }
  if (/^bmlt_r\d+-/.test(id)) return { url: NA_WORLD_MEETINGS.url, detail: 'Find the local NA site through na.org.' }
}

/** One meeting: when and where, a star to keep it, a reminder, and the ways to get there or log it. */
export function MeetingDetailDialog({ meeting: passed, start: picked, homeGroupId, open, onOpenChange, onLog, guest = false }: MeetingDetailDialogProps) {
  const meeting = useLiveMeeting(passed)
  const now = useLocalClock()
  // Which meeting's calendar file was just saved, so the row can say so until another meeting opens.
  const [calendarSavedFor, setCalendarSavedFor] = useState<string | null>(null)
  const addFavoriteMeeting = useRecoveryStore((s) => s.addFavoriteMeeting)
  const keepMeeting = useRecoveryStore((s) => s.keepMeeting)
  const removeFavoriteMeeting = useRecoveryStore((s) => s.removeFavoriteMeeting)
  const setHomeGroup = useRecoveryStore((s) => s.setHomeGroup)
  const currentList = useRecoveryStore((s) => s.bmltApiRoot)
  const setMeetingReminder = useRecoveryStore((s) => s.setMeetingReminder)
  const updateNotificationPermission = useRecoveryStore((s) => s.updateNotificationPermission)
  // Whether the phone may notify, learned when a reminder is chosen, for the meeting it was chosen on.
  const [notifyFor, setNotifyFor] = useState<{ id: string; allowed: boolean } | null>(null)
  const reminderLabelId = useId()

  if (!meeting) return null

  const start = startNow(meeting, picked, now)
  const location = typeof meeting.location === 'string' ? undefined : meeting.location
  const place = typeof meeting.location === 'string' ? meeting.location : undefined
  const reminder = meeting.reminderEnabled ? meeting.reminderMinutesBefore : 0
  const kind = [meeting.program, formatLabel(meeting.format), ...kindsOf(meeting)].filter(Boolean).join(' · ')
  const closed = venueClosedNote(meeting)
  const address = location ? [location.address, location.city, location.state].filter(Boolean).join(', ') : ''
  // Nobody should travel to an online meeting or a closed hall, whatever address the list still holds for it.
  const canDirect = !!(hasOpenVenue(meeting) && location?.lat && location?.lng)
  const placeText = meeting.format === 'in-person' || hasOpenVenue(meeting) ? location?.name || place || address : ''
  const online = meeting.format === 'in-person' ? undefined : meeting.onlineDetails
  const phone = dialIn(online?.phone)
  const correction = correctionSite(meeting, currentList)
  const homeGroup = meeting.id === homeGroupId

  const toggleFavorite = () => {
    if (meeting.isFavorite) {
      removeFavoriteMeeting(meeting.id)
      haptics.light()
    } else {
      keepMeeting(meeting)
      addFavoriteMeeting(meeting.id)
      haptics.success()
    }
  }

  const chooseReminder = async (minutes: number) => {
    if (minutes > 0) keepMeeting(meeting)
    setMeetingReminder(meeting.id, minutes > 0, minutes)
    if (minutes === 0) {
      setNotifyFor(null)
      return
    }
    if (!canScheduleReminders()) return
    const permission = await ensureNotificationPermission()
    updateNotificationPermission(permission)
    setNotifyFor({ id: meeting.id, allowed: permission === 'granted' })
  }
  const notifyNote = !canScheduleReminders()
    ? 'Shows on Home before it starts. Reminders on your phone come with the Android and iPhone app.'
    : reminder === 0
      ? 'Pick a time and your phone reminds you before it starts.'
      : notifyFor?.id === meeting.id && !notifyFor.allowed
        ? 'Notifications are off for this app, so the reminder shows on Home only. Turn them on in your phone settings.'
        : `Your phone reminds you ${reminder === 60 ? 'an hour' : `${reminder} minutes`} before, and it shows on Home.`

  const exportCalendar = async () => {
    const calendar = meetingToICS(meeting)
    if (!calendar) return
    const file = new Blob([calendar], { type: 'text/calendar;charset=utf-8' })
    try {
      await downloadBlob(file, `${meeting.name.replace(/[^a-z0-9]/gi, '_') || 'meeting'}.ics`)
      setCalendarSavedFor(meeting.id)
    } catch {
      // The phone's share sheet was closed without choosing, so no file was saved and the row does not say one was.
    }
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="meeting-sheet">
        <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[0.8125rem] font-semibold text-muted-foreground">{kind}</p>
              <DrawerTitle className="mt-1 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">
                {meeting.name || 'Meeting'}
              </DrawerTitle>
            </div>
            {!guest && (
              <button
                type="button"
                onClick={toggleFavorite}
                aria-pressed={meeting.isFavorite}
                aria-label={meeting.isFavorite ? 'Saved to your meetings' : 'Save to your meetings'}
                className={cn(
                  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  meeting.isFavorite ? 'bg-foreground text-background' : 'bg-foreground/[0.07] text-foreground hover:bg-foreground/[0.11]',
                )}
                data-testid="button-favorite-meeting"
              >
                <Star className={cn(GLYPH, meeting.isFavorite && 'fill-current')} aria-hidden="true" />
              </button>
            )}
          </div>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">{whenLine(meeting, start, now)}</DrawerDescription>
          {closed && (
            <p className="mt-3 rounded-2xl bg-foreground/[0.04] px-4 py-3 text-sm leading-snug text-foreground" data-testid="meeting-closed-note">
              {closed}. {meeting.format === 'in-person' ? 'Ask someone from the group before you travel.' : 'Join from your phone instead.'}
            </p>
          )}

          <div className="mt-5">
            {!guest && (
              <RowLink
                href={`/room?meeting=${encodeURIComponent(meeting.id)}`}
                leading={
                  <RowGlyph>
                    <Coffee className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                  </RowGlyph>
                }
                title="I’m here now"
                detail="Catch a line, sort out your share, play bingo"
                testId="link-room"
              />
            )}
            {location && canDirect && (
              <RowAnchor
                href={`https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`}
                external
                leading={
                  <RowGlyph>
                    <MapPin className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                  </RowGlyph>
                }
                title={location.name || address || 'Directions'}
                detail={[location.name ? address : '', meeting.distanceKm ? `${formatDistance(meeting.distanceKm)} away` : '']
                  .filter(Boolean)
                  .join(' · ') || 'Directions'}
                trailing={<ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                testId="meeting-directions"
              />
            )}
            {placeText && !canDirect && (
              <div className="flex min-h-14 items-center gap-3.5 py-2.5">
                <RowGlyph>
                  <MapPin className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                </RowGlyph>
                <div className="min-w-0">
                  <p className="text-[0.9375rem] font-semibold leading-snug text-foreground">{placeText}</p>
                  {location?.name && address && <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{address}</p>}
                </div>
              </div>
            )}
            {online?.link && (
              <RowAnchor
                href={online.link}
                external
                leading={
                  <RowGlyph>
                    <Video className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                  </RowGlyph>
                }
                title="Join online"
                detail={[`Opens ${hostOf(online.link)}`, online.accessCode].filter(Boolean).join(' · ')}
                trailing={<ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                testId="meeting-join-online"
              />
            )}
            {online?.accessCode && !online.link && (
              <div className="flex min-h-14 items-center gap-3.5 py-2.5" data-testid="meeting-join-details">
                <RowGlyph>
                  <Video className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                </RowGlyph>
                <div className="min-w-0">
                  <p className="text-[0.9375rem] font-semibold leading-snug text-foreground">To join online</p>
                  <p className="mt-0.5 text-sm leading-snug text-muted-foreground [overflow-wrap:anywhere]">{online.accessCode}</p>
                </div>
              </div>
            )}
            {phone && (
              <RowAnchor
                href={phone.href}
                leading={
                  <RowGlyph>
                    <Phone className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                  </RowGlyph>
                }
                title="Dial in"
                detail={phone.number + (phone.keys.length > 0 ? `, then key in ${phone.keys.join(' and ')}` : '')}
                testId="meeting-dial-in"
              />
            )}
            {!guest && <AskIfOn key={meeting.id} meeting={meeting} start={start} now={now} />}
          </div>

          {guest && (
            <p className="mt-3 text-sm leading-snug text-muted-foreground" data-testid="meeting-holiday-note">
              Holiday times can differ. Check before you go.
            </p>
          )}

          {meeting.notes && (
            <p className="mt-4 whitespace-pre-wrap rounded-2xl bg-foreground/[0.04] px-4 py-3 text-[0.9375rem] leading-relaxed text-foreground">
              {meeting.notes}
            </p>
          )}

          {meeting.listedBy && (
            <p className="mt-3 text-[0.8125rem] leading-snug text-muted-foreground" data-testid="meeting-listed-by">
              Listed by {meeting.listedBy}, through the BMLT aggregator. Check with them before a long trip.
            </p>
          )}

          {!guest && (
            <>
              <div className="mt-4">
                <Submit onPress={() => onLog?.(meeting)} testId="button-log-attendance">
                  Log that I went
                </Submit>
              </div>
              <div className="mt-3">
                <RowLink
                  href={reflectOn(meeting.id)}
                  leading={
                    <RowGlyph>
                      <Quote className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                    </RowGlyph>
                  }
                  title="Write what spoke to you"
                  testId="link-reflect-meeting"
                />
              </div>
              {meeting.isFavorite && homeGroupId !== undefined && (
                <RowButton
                  onClick={() => setHomeGroup(homeGroup ? null : meeting.id)}
                  leading={<RowGlyph strong={homeGroup}><House className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
                  title={homeGroup ? 'Clear home group' : 'Make this my home group'}
                  detail={homeGroup ? 'This meeting will stay saved.' : homeGroupId ? 'Replaces your current home group at the top of Meetings.' : 'Show it first in Meetings, even offline.'}
                  testId="button-home-group"
                />
              )}
              {(start || meeting.reminderEnabled) && (
                <div className="mt-6 space-y-2.5">
                  <Question id={reminderLabelId}>Reminder</Question>
                  <p className="-mt-1 text-sm text-muted-foreground" role="status" data-testid="text-reminder-note">
                    {start ? notifyNote : 'Your reminder will resume if a meeting time becomes available.'}
                  </p>
                  <div className="flex flex-wrap gap-2" role="group" aria-labelledby={reminderLabelId}>
                    {REMINDERS.map((option) => (start || option.minutes === 0) && (
                      <Choice
                        key={option.minutes}
                        shape="chip"
                        pressed={reminder === option.minutes}
                        onPress={() => void chooseReminder(option.minutes)}
                        testId={option.minutes === 0 ? 'reminder-off' : `reminder-${option.minutes}`}
                      >
                        {start ? option.label : 'Cancel reminder'}
                      </Choice>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          <div className="mt-3">
            {start && (
              <>
                <RowButton
                  onClick={exportCalendar}
                  leading={
                    <RowGlyph>
                      <CalendarPlus className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                    </RowGlyph>
                  }
                  title="Add to calendar"
                  detail={
                    calendarSavedFor === meeting.id ? 'Saved. Open the file to add it to your calendar.' : 'Saves a weekly event file'
                  }
                  testId="button-export-calendar"
                />
                <p className="sr-only" role="status" data-testid="text-calendar-status">
                  {calendarSavedFor === meeting.id ? 'Calendar file saved. Open it to add the meeting to your calendar.' : ''}
                </p>
              </>
            )}
            {correction && (
              <RowAnchor
                href={correction.url}
                external
                leading={<RowGlyph><ExternalLink className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
                title="Has this meeting moved?"
                detail={`${correction.detail} No report is sent.`}
                testId="meeting-correction"
              />
            )}
            {meeting.program === 'AA' && (
              <RowAnchor
                href={AA_FINDER_URL}
                external
                leading={
                  <RowGlyph>
                    <ExternalLink className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                  </RowGlyph>
                }
                title="AA meeting finder"
                detail="Opens aa.org in your browser"
                testId="button-meeting-guide"
              />
            )}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
