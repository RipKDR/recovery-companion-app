import { useId, useState } from 'react'
import { useRecoveryStore } from '@/store'
import type { NotificationSettings } from '@/store/types'
import { Section } from '@/components/ui/section'
import { canScheduleReminders, inQuietHours, requestNotificationPermission } from './notification-manager'
import { SwitchRow } from './SettingRow'

type TimedReminder = 'morningCheckIn' | 'middayPulseCheck' | 'eveningReflection'

const TIME_FIELD =
  'h-11 w-32 rounded-xl border-0 bg-foreground/[0.06] px-3 font-mono text-[0.9375rem] tabular-nums text-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'

function permissionHint(permission: NotificationPermission): string {
  if (!canScheduleReminders()) return 'They come with the Android and iPhone app. A browser cannot schedule them.'
  if (permission === 'granted') return 'Pick a time for each check-in. Clearing a time pauses it.'
  if (permission === 'denied') return 'Blocked for this app. Turn notifications on in your phone settings.'
  return 'The phone will ask once'
}

interface TimeFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  testId: string
}

function TimeField({ label, value, onChange, testId }: TimeFieldProps) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-4 pb-2.5">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        {label}
      </label>
      <input id={id} type="time" value={value} onChange={(event) => onChange(event.target.value)} className={TIME_FIELD} data-testid={testId} />
    </div>
  )
}

/**
 * Daily notifications follow quiet hours. An empty time pauses just that reminder.
 * Milestone, streak and meeting switches were here; none of them sent anything, so they are gone. Meeting reminders are
 * set on each meeting and show on Home.
 */
export function RemindersSection() {
  const notifications = useRecoveryStore((s) => s.settings.notifications)
  const updateNotificationSettings = useRecoveryStore((s) => s.updateNotificationSettings)
  const enableNotifications = useRecoveryStore((s) => s.enableNotifications)
  const disableNotifications = useRecoveryStore((s) => s.disableNotifications)
  const updateNotificationPermission = useRecoveryStore((s) => s.updateNotificationPermission)
  const [status, setStatus] = useState('')

  // Every change reschedules (useNotificationSync, in the app shell), so what is set here is what the phone will do.
  const apply = (changes: Partial<NotificationSettings>) => updateNotificationSettings(changes)

  const turnOn = async () => {
    try {
      const permission = await requestNotificationPermission()
      updateNotificationPermission(permission)
      if (permission === 'granted') {
        enableNotifications()
        setStatus('Reminders on. They follow the times below.')
      } else {
        setStatus("Notifications aren't allowed. Turn them on for this app in your phone settings.")
      }
    } catch {
      setStatus("Couldn't turn reminders on. Try again in a moment.")
    }
  }

  const turnOff = () => {
    disableNotifications()
    setStatus('Reminders off.')
  }

  const timed = (reminder: TimedReminder, id: string, label: string, description: string, testId: string) => (
    <div>
      <SwitchRow
        id={id}
        label={label}
        description={description}
        checked={notifications[reminder]?.enabled ?? false}
        onCheckedChange={(enabled) => apply({ [reminder]: { time: notifications[reminder]?.time ?? '', enabled } })}
        testId={`switch-${id}`}
      />
      {notifications[reminder]?.enabled && (
        <TimeField
          label="At"
          value={notifications[reminder].time}
          onChange={(time) => apply({ [reminder]: { ...notifications[reminder], time } })}
          testId={testId}
        />
      )}
      {notifications[reminder]?.enabled && !notifications[reminder].time && (
        <p className="pb-2.5 text-sm text-foreground" role="status">Choose a time to get this reminder.</p>
      )}
      {notifications[reminder]?.enabled && inQuietHours(notifications[reminder].time, notifications.quietHours) && (
        <p className="pb-2.5 text-sm text-foreground" data-testid={`${id}-held`}>
          This is inside your quiet hours, so it won't come.
        </p>
      )}
    </div>
  )

  return (
    <Section card id="settings-reminders" label="Reminders" testId="tab-notifications">
      <SwitchRow
        id="notifications-enabled"
        label="Reminders"
        description={permissionHint(notifications.permission)}
        checked={notifications.enabled}
        onCheckedChange={(checked) => void (checked ? turnOn() : turnOff())}
        disabled={!notifications.enabled && (notifications.permission === 'denied' || !canScheduleReminders())}
        testId="switch-notifications-enabled"
      />
      {/* Always mounted so screen readers announce each change. */}
      <p className={status ? 'pb-2.5 text-sm text-muted-foreground' : 'sr-only'} role="status" data-testid="text-reminders-status">
        {status}
      </p>
      {notifications.enabled && (
        <div className="ml-4 border-l border-border/80 pl-4">
          {timed('morningCheckIn', 'morning-checkin', 'Morning check-in', 'Set the tone for the day', 'input-morning-time')}
          {timed('middayPulseCheck', 'midday-pulse', 'Midday check-in', 'Pause and notice how you feel', 'input-midday-time')}
          {timed('eveningReflection', 'evening-reflection', 'Evening reflection', 'Look back on the day', 'input-evening-time')}
          <SwitchRow
            id="quiet-hours"
            label="Quiet hours"
            description="Pause daily check-ins in this window. Meeting reminders are separate."
            checked={notifications.quietHours.enabled}
            onCheckedChange={(enabled) => apply({ quietHours: { ...notifications.quietHours, enabled } })}
            testId="switch-quiet-hours"
          />
          {notifications.quietHours.enabled && (
            <>
              {(!notifications.quietHours.start || !notifications.quietHours.end || notifications.quietHours.start === notifications.quietHours.end) && (
                <p className="pb-2.5 text-sm text-foreground" role="status">Daily reminders are paused. Pick different start and end times.</p>
              )}
              <TimeField
                label="From"
                value={notifications.quietHours.start}
                onChange={(start) => apply({ quietHours: { ...notifications.quietHours, start } })}
                testId="input-quiet-start"
              />
              <TimeField
                label="To"
                value={notifications.quietHours.end}
                onChange={(end) => apply({ quietHours: { ...notifications.quietHours, end } })}
                testId="input-quiet-end"
              />
            </>
          )}
        </div>
      )}
    </Section>
  )
}