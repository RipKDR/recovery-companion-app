import { Bell } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import type { NotificationSettings } from '@/store/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { BmltSettingsCard } from './BmltSettingsCard'
import { clearNotifications, requestNotificationPermission, scheduleNotifications } from './notification-manager'
import { SwitchRow } from './SettingRow'

type TimedReminder = 'morningCheckIn' | 'eveningReflection'

function permissionHint(permission: NotificationPermission): string {
  if (permission === 'granted') return 'Get helpful reminders and alerts'
  if (permission === 'denied') return 'Blocked - please enable in browser settings'
  return 'Request permission to show notifications'
}

export function NotificationsTab() {
  const notifications = useRecoveryStore((s) => s.settings.notifications)
  const updateNotificationSettings = useRecoveryStore((s) => s.updateNotificationSettings)
  const enableNotifications = useRecoveryStore((s) => s.enableNotifications)
  const disableNotifications = useRecoveryStore((s) => s.disableNotifications)
  const updateNotificationPermission = useRecoveryStore((s) => s.updateNotificationPermission)
  const { toast } = useToast()

  const turnOn = async () => {
    try {
      const permission = await requestNotificationPermission()
      updateNotificationPermission(permission)
      if (permission === 'granted') {
        enableNotifications()
        // The original passed the pre-enable settings (enabled: false), so nothing was ever scheduled.
        await scheduleNotifications({ ...notifications, enabled: true, permission })
        toast({ title: 'Notifications enabled', description: 'You will receive reminders based on your settings.' })
      } else {
        toast({
          title: 'Permission denied',
          description: 'Please enable notifications in your browser settings.',
          variant: 'destructive',
        })
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to enable notifications.', variant: 'destructive' })
    }
  }

  const turnOff = async () => {
    disableNotifications()
    await clearNotifications()
    toast({ title: 'Notifications disabled', description: 'You will no longer receive notifications.' })
  }

  const changeTime = async (reminder: TimedReminder, time: string) => {
    const updated = { ...notifications[reminder], time }
    updateNotificationSettings({ [reminder]: updated })
    if (notifications.enabled) {
      const next: NotificationSettings = { ...notifications, [reminder]: updated }
      await scheduleNotifications(next)
    }
  }

  const timedReminder = (reminder: TimedReminder, id: string, label: string, timeId: string, testId: string) => (
    <div className="space-y-2 pt-2 border-t">
      <SwitchRow
        id={id}
        label={label}
        checked={notifications[reminder].enabled}
        onCheckedChange={(enabled) => updateNotificationSettings({ [reminder]: { ...notifications[reminder], enabled } })}
        testId={`switch-${id}`}
      />
      {notifications[reminder].enabled && (
        <div className="flex items-center gap-2">
          <Label htmlFor={timeId} className="text-sm text-muted-foreground">
            Time:
          </Label>
          <Input
            id={timeId}
            type="time"
            value={notifications[reminder].time}
            onChange={(event) => void changeTime(reminder, event.target.value)}
            className="w-32"
            data-testid={testId}
          />
        </div>
      )}
    </div>
  )

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-primary" />
            <CardTitle>Notifications</CardTitle>
          </div>
          <CardDescription>Manage reminders and alerts</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <SwitchRow
            id="notifications-enabled"
            label="Enable Notifications"
            description={permissionHint(notifications.permission)}
            checked={notifications.enabled}
            onCheckedChange={(checked) => void (checked ? turnOn() : turnOff())}
            disabled={notifications.permission === 'denied'}
            testId="switch-notifications-enabled"
          />
          {notifications.enabled && (
            <>
              {timedReminder('morningCheckIn', 'morning-checkin', 'Morning Check-in', 'morning-time', 'input-morning-time')}
              {timedReminder(
                'eveningReflection',
                'evening-reflection',
                'Evening Reflection',
                'evening-time',
                'input-evening-time',
              )}
              <div className="space-y-3 pt-2 border-t">
                <SwitchRow
                  id="milestone-alerts"
                  label="Milestone Alerts"
                  description="Celebrate achievements"
                  checked={notifications.milestoneAlerts}
                  onCheckedChange={(checked) => updateNotificationSettings({ milestoneAlerts: checked })}
                  testId="switch-milestone-alerts"
                />
                <SwitchRow
                  id="streak-reminders"
                  label="Streak Reminders"
                  description="Maintain your habits"
                  checked={notifications.streakReminders}
                  onCheckedChange={(checked) => updateNotificationSettings({ streakReminders: checked })}
                  testId="switch-streak-reminders"
                />
              </div>
              <div className="space-y-2 pt-2 border-t">
                <SwitchRow
                  id="quiet-hours"
                  label="Quiet Hours"
                  description="No notifications during these times"
                  checked={notifications.quietHours.enabled}
                  onCheckedChange={(enabled) =>
                    updateNotificationSettings({ quietHours: { ...notifications.quietHours, enabled } })
                  }
                  testId="switch-quiet-hours"
                />
                {notifications.quietHours.enabled && (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="quiet-start" className="text-sm text-muted-foreground">
                        From:
                      </Label>
                      <Input
                        id="quiet-start"
                        type="time"
                        value={notifications.quietHours.start}
                        onChange={(event) =>
                          updateNotificationSettings({ quietHours: { ...notifications.quietHours, start: event.target.value } })
                        }
                        className="w-32"
                        data-testid="input-quiet-start"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor="quiet-end" className="text-sm text-muted-foreground">
                        To:
                      </Label>
                      <Input
                        id="quiet-end"
                        type="time"
                        value={notifications.quietHours.end}
                        onChange={(event) =>
                          updateNotificationSettings({ quietHours: { ...notifications.quietHours, end: event.target.value } })
                        }
                        className="w-32"
                        data-testid="input-quiet-end"
                      />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
          <Separator />
          <div className="space-y-4">
            <SwitchRow
              id="meeting-reminders-enabled"
              label="Meeting Reminders"
              description="Get notified before your favorite meetings"
              checked={notifications.meetingReminders.enabled}
              onCheckedChange={(enabled) =>
                updateNotificationSettings({ meetingReminders: { ...notifications.meetingReminders, enabled } })
              }
              testId="switch-meeting-reminders-enabled"
            />
            {notifications.meetingReminders.enabled && (
              <div className="space-y-4 pl-6 border-l-2">
                <SwitchRow
                  id="respect-quiet-hours-meetings"
                  label="Respect Quiet Hours"
                  checked={notifications.meetingReminders.respectQuietHours}
                  onCheckedChange={(respectQuietHours) =>
                    updateNotificationSettings({
                      meetingReminders: { ...notifications.meetingReminders, respectQuietHours },
                    })
                  }
                />
                <div className="space-y-2">
                  <Label>Default Reminder Times</Label>
                  <p className="text-sm text-muted-foreground">
                    Available reminder times: {notifications.meetingReminders.minutesBefore.join(', ')} minutes before
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      <BmltSettingsCard />
    </>
  )
}
