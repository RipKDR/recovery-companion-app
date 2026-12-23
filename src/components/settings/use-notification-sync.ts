import { useEffect } from 'react'
import { useRecoveryStore } from '@/store'
import { readNotificationPermission, syncNotifications, type ReminderPlan } from './notification-manager'

const SETTLE_MS = 400

function currentPlan(): ReminderPlan {
  const state = useRecoveryStore.getState()
  return {
    settings: state.settings.notifications,
    meetings: state.getMeetingsWithReminders(),
    discreet: state.settings.discreetMode,
  }
}

/** What the scheduled reminders depend on, as one string, so a change anywhere else in the store does nothing. */
function planKey(plan: ReminderPlan): string {
  return JSON.stringify([
    plan.settings,
    plan.discreet,
    plan.meetings.map((meeting) => [
      meeting.id,
      meeting.name,
      meeting.dayOfWeek,
      meeting.time,
      meeting.reminderEnabled,
      meeting.reminderMinutesBefore,
    ]),
  ])
}

/**
 * Keeps the phone's scheduled reminders in step with Settings, discreet mode and the meetings that have a reminder.
 * Runs once the saved state is back, then after each change that matters, waiting for a burst of changes to settle.
 * Coming back to the app re-reads the phone's permission, so allowing notifications in phone settings takes effect.
 */
export function useNotificationSync() {
  useEffect(() => {
    let lastKey = ''
    let timer: ReturnType<typeof setTimeout> | undefined
    const schedule = () => {
      const plan = currentPlan()
      const key = planKey(plan)
      if (key === lastKey) return
      lastKey = key
      clearTimeout(timer)
      timer = setTimeout(() => void syncNotifications(currentPlan()), SETTLE_MS)
    }
    let unsubscribe: (() => void) | undefined
    const refreshPermission = async () => {
      if (document.hidden) return
      const permission = await readNotificationPermission()
      const state = useRecoveryStore.getState()
      if (permission && permission !== state.settings.notifications.permission) state.updateNotificationPermission(permission)
    }
    const start = () => {
      schedule()
      void refreshPermission()
      document.addEventListener('visibilitychange', refreshPermission)
      unsubscribe = useRecoveryStore.subscribe(schedule)
    }
    let stopWaiting: (() => void) | undefined
    if (useRecoveryStore.persist.hasHydrated()) start()
    else stopWaiting = useRecoveryStore.persist.onFinishHydration(start)
    return () => {
      stopWaiting?.()
      unsubscribe?.()
      document.removeEventListener('visibilitychange', refreshPermission)
      clearTimeout(timer)
    }
  }, [])
}
