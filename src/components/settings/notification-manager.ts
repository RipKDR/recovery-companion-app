import { Capacitor } from '@capacitor/core'
import { LocalNotifications, Weekday, type LocalNotificationSchema } from '@capacitor/local-notifications'
import { formatMeetingTime, toMeetingView } from '@/components/home/meetings'
import { localStart, meetingWarnings } from '@/components/meetings/meeting-utils'
import type { Meeting, NotificationSettings } from '@/store/types'

// Reminders the phone itself fires, scheduled with the OS through LocalNotifications so they arrive with the app closed.
// The original posted settings to a service worker that used setTimeout, which never fired once the app was closed,
// and meeting reminders were never sent at all: they only showed on Home.
//
// Only the Android and iPhone apps can schedule them. The plugin's web version sends a repeating notification at once
// instead of on its day and time, so in a browser nothing is scheduled; Home still shows the next meeting reminder.
export const canScheduleReminders = () => Capacitor.isNativePlatform()

interface DailyReminder {
  id: number
  key: 'morningCheckIn' | 'middayPulseCheck' | 'eveningReflection'
  title: string
  body: string
  route: string
}

const DAILY: DailyReminder[] = [
  { id: 1, key: 'morningCheckIn', title: 'Morning check-in', body: 'A minute to set your intention for today', route: '/?checkin=morning' },
  { id: 3, key: 'middayPulseCheck', title: 'Midday check-in', body: 'A moment to see how you feel', route: '/?checkin=midday' },
  { id: 2, key: 'eveningReflection', title: 'Evening reflection', body: 'A few minutes to look back on the day', route: '/?checkin=evening' },
]

// Meeting reminders take ids from here up, one per meeting, so rescheduling can find and replace its own.
const MEETING_ID_BASE = 1000
const MEETING_ID_SPAN = 1_000_000

// What the lock screen shows in discreet mode: nothing about recovery, meetings or the app's purpose.
const DISCREET_TITLE = 'Reminder'
const DISCREET_BODY = 'Something you set for yourself'

const WEEKDAYS: Weekday[] = [
  Weekday.Sunday,
  Weekday.Monday,
  Weekday.Tuesday,
  Weekday.Wednesday,
  Weekday.Thursday,
  Weekday.Friday,
  Weekday.Saturday,
]

const DAY_MINUTES = 24 * 60

/** Minutes after midnight, or null. A cleared time field is an empty string, and one bad time would stop every reminder. */
export function toMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(time)
  if (!match) return null
  const [hours, minutes] = [Number(match[1]), Number(match[2])]
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null
}

/** Same rule as the original: quiet hours may wrap past midnight. */
export function inQuietHours(time: string, quiet: NotificationSettings['quietHours']) {
  if (!quiet.enabled) return false
  const at = toMinutes(time)
  const start = toMinutes(quiet.start)
  const end = toMinutes(quiet.end)
  if (at === null) return false
  if (start === null || end === null || start === end) return true
  return start <= end ? at >= start && at < end : at >= start || at < end
}

/** Whether a midday reminder will actually fire: master on, its switch on, a real time and outside quiet hours. */
export function middayReminderOn(notifications: NotificationSettings | undefined): boolean {
  const setting = notifications?.middayPulseCheck
  if (!notifications?.enabled || !setting?.enabled) return false
  return toMinutes(setting.time) !== null && !inQuietHours(setting.time, notifications.quietHours)
}

/** A stable notification id for a meeting, so the same meeting always replaces its own reminder. */
export function meetingNotificationId(meetingId: string): number {
  let hash = 5381
  for (let i = 0; i < meetingId.length; i++) hash = ((hash * 33) ^ meetingId.charCodeAt(i)) >>> 0
  return MEETING_ID_BASE + (hash % MEETING_ID_SPAN)
}

const ownsId = (id: number) => DAILY.some((reminder) => reminder.id === id) || id >= MEETING_ID_BASE

function beforeLabel(minutes: number): string {
  if (minutes >= 60 && minutes % 60 === 0) return minutes === 60 ? 'in an hour' : `in ${minutes / 60} hours`
  return `in ${minutes} min`
}

export interface ReminderPlan {
  settings: NotificationSettings
  /** Meetings with a reminder set, listings only (not logged attendance). */
  meetings: Meeting[]
  discreet: boolean
}

/**
 * Every notification the settings and saved meetings call for. Pure, so it can be checked without a phone.
 *
 * isExactNotification is false on all of them. The plugin's default asks Android 12 and later for exact alarms, which
 * this app does not declare: it opened the phone's Alarms settings on every launch and scheduled nothing. A reminder
 * that lands a few minutes either side is fine here.
 */
export function buildNotifications({ settings, meetings, discreet }: ReminderPlan, now: Date = new Date()): LocalNotificationSchema[] {
  const daily = settings.enabled
    ? DAILY.flatMap((reminder): LocalNotificationSchema[] => {
        const setting = settings[reminder.key]
        if (!setting?.enabled) return []
        const at = toMinutes(setting.time)
        if (at === null || inQuietHours(setting.time, settings.quietHours)) return []
        return [
          {
            id: reminder.id,
            title: discreet ? DISCREET_TITLE : reminder.title,
            body: discreet ? DISCREET_BODY : reminder.body,
            schedule: { on: { hour: Math.floor(at / 60), minute: at % 60 }, allowWhileIdle: true },
            isExactNotification: false,
            extra: { route: reminder.route },
          },
        ]
      })
    : []

  // A meeting reminder is one the member set on that meeting, so it fires whatever the daily switch and quiet hours say.
  const weekly = meetings.flatMap((meeting): LocalNotificationSchema[] => {
    const view = toMeetingView(meeting)
    // The phone repeats a reminder by its own clock. ponytail: when clocks change in only one of the two zones, a reminder
    // for a meeting elsewhere is up to an hour out until the app is next opened. Schedule single dates if that matters.
    const local = localStart(view, now)
    const starts = toMinutes(local.time)
    if (!view.reminderEnabled || starts === null || !Number.isInteger(view.dayOfWeek) || view.dayOfWeek < 0 || view.dayOfWeek > 6) return []
    const before = view.reminderMinutesBefore
    if (!Number.isInteger(before) || before < 0 || before >= 7 * DAY_MINUTES) return []
    let at = starts - before
    let day = local.dayOfWeek
    // A reminder an hour before a 12:30am meeting fires the evening before.
    while (at < 0) {
      at += DAY_MINUTES
      day = (day + 6) % 7
    }
    const name = view.name.trim() || 'Your meeting'
    return [
      {
        id: meetingNotificationId(view.id),
        title: discreet ? DISCREET_TITLE : `Meeting ${beforeLabel(before)}`,
        body: discreet ? DISCREET_BODY : [`${name}, ${formatMeetingTime(view, now)}`, ...meetingWarnings(view.record, now)].join('. '),
        schedule: { on: { weekday: WEEKDAYS[day], hour: Math.floor(at / 60), minute: at % 60 }, allowWhileIdle: true },
        isExactNotification: false,
        extra: { route: '/meetings' },
      },
    ]
  })

  return [...daily, ...weekly]
}

const asPermission = (display: string): NotificationPermission =>
  display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'default'

/** What the phone allows now, without asking. It can change in phone settings while the app is in the background. */
export async function readNotificationPermission(): Promise<NotificationPermission | null> {
  if (!canScheduleReminders()) return null
  try {
    return asPermission((await LocalNotifications.checkPermissions()).display)
  } catch {
    return null
  }
}

const canNotify = async () => (await readNotificationPermission()) === 'granted'

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  try {
    const { display } = await LocalNotifications.requestPermissions()
    return asPermission(display)
  } catch {
    return 'denied'
  }
}

/** Asks once if the phone has not been asked; says whether notifications can be sent. */
export async function ensureNotificationPermission(): Promise<NotificationPermission> {
  if (await canNotify()) return 'granted'
  return requestNotificationPermission()
}

/** Replaces what this app has scheduled with what the plan calls for. */
export async function syncNotifications(plan: ReminderPlan): Promise<void> {
  if (!canScheduleReminders()) return
  try {
    const { notifications: pending } = await LocalNotifications.getPending()
    const ours = pending.filter((notification) => ownsId(notification.id))
    if (ours.length) await LocalNotifications.cancel({ notifications: ours.map(({ id }) => ({ id })) })
    if (!(await canNotify())) return
    const notifications = buildNotifications(plan)
    if (notifications.length) await LocalNotifications.schedule({ notifications })
  } catch (error) {
    // Reminder contents can name a meeting, so only the failure itself is logged.
    console.error('Scheduling reminders failed:', error instanceof Error ? error.name : 'unknown')
  }
}

/** Tapping a reminder opens its screen: daily reminders open their check-in, a meeting the Meetings tab. */
export function listenForNotificationTaps(navigate: (path: string) => void) {
  void LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
    const route: unknown = notification.extra?.route
    if (typeof route === 'string' && (route === '/meetings' || DAILY.some((daily) => daily.route === route))) navigate(route)
  })
}