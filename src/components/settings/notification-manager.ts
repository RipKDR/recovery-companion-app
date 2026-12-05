import { LocalNotifications } from '@capacitor/local-notifications'
import type { NotificationSettings } from '@/store/types'

// Native daily reminders. The original posted settings to a service worker that used setTimeout, which never fires
// once the app is closed; LocalNotifications schedules them with the OS instead (also works on web, best effort).
const REMINDERS = [
  { id: 1, key: 'morningCheckIn', title: 'Good morning! ☀️', body: 'Set your intention for today', route: '/' },
  { id: 2, key: 'eveningReflection', title: 'How was your day? 🌙', body: 'Take a moment to reflect', route: '/journal' },
] as const

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

/** Same rule as the original: quiet hours may wrap past midnight. */
function inQuietHours(time: string, quiet: NotificationSettings['quietHours']) {
  if (!quiet.enabled) return false
  const at = toMinutes(time)
  const start = toMinutes(quiet.start)
  const end = toMinutes(quiet.end)
  return start <= end ? at >= start && at < end : at >= start || at < end
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  try {
    const { display } = await LocalNotifications.requestPermissions()
    return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'default'
  } catch {
    return 'denied'
  }
}

export async function clearNotifications() {
  await LocalNotifications.cancel({ notifications: REMINDERS.map(({ id }) => ({ id })) }).catch(() => {})
}

export async function scheduleNotifications(settings: NotificationSettings) {
  await clearNotifications()
  if (!settings.enabled || settings.permission !== 'granted') return
  const notifications = REMINDERS.flatMap((reminder) => {
    const setting = settings[reminder.key]
    if (!setting.enabled || inQuietHours(setting.time, settings.quietHours)) return []
    const [hour, minute] = setting.time.split(':').map(Number)
    return [{ id: reminder.id, title: reminder.title, body: reminder.body, schedule: { on: { hour, minute }, allowWhileIdle: true }, extra: { route: reminder.route } }]
  })
  if (notifications.length) await LocalNotifications.schedule({ notifications }).catch((error) => console.error('Scheduling reminders failed:', error))
}

/** Tapping a reminder opens its screen (original: morning opens Home, evening opens Journal). */
export function listenForNotificationTaps(navigate: (path: string) => void) {
  void LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
    const route: unknown = notification.extra?.route
    if (typeof route === 'string') navigate(route)
  })
}
