import { useMemo, useState } from 'react'
import { Bell, BellOff, ChevronRight, Clock } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import { Section } from '@/components/ui/section'
import { FlipList } from '@/components/ui/flip-list'
import { getNextReminder, untilReminder } from '@/components/home/meetings'
import { DAY_NAMES, formatLabel, localStart, meetingWarnings, nextOccurrence } from './meeting-utils'
import { StartTime } from './StartTime'
import { canScheduleReminders, ensureNotificationPermission } from '@/components/settings/notification-manager'
import type { MeetingRecord } from './types'

const DEFAULT_REMINDER = 30

interface SavedMeetingsProps {
  meetings: MeetingRecord[]
  homeGroupId?: string | null
  onOpen: (meeting: MeetingRecord) => void
}

/**
 * The home group first, then the other saved meetings by next start. The bell turns the meeting's
 * reminder on or off, on the phone and on Home; how long before is set on the meeting itself.
 */
export function SavedMeetings({ meetings, homeGroupId, onOpen }: SavedMeetingsProps) {
  const setMeetingReminder = useRecoveryStore((s) => s.setMeetingReminder)
  const updateNotificationPermission = useRecoveryStore((s) => s.updateNotificationPermission)
  // Read once when the screen opens, so a render never reads the clock.
  const [now] = useState(() => new Date())

  const sorted = useMemo(
    () => meetings.map((meeting) => ({ meeting, start: nextOccurrence(meeting, now) })).sort((a, b) =>
      Number(b.meeting.id === homeGroupId) - Number(a.meeting.id === homeGroupId)
      || (a.start?.getTime() ?? Infinity) - (b.start?.getTime() ?? Infinity)),
    [meetings, homeGroupId, now],
  )
  const next = useMemo(() => getNextReminder(meetings), [meetings])

  // The bell that was just switched on rings once.
  const [rang, setRang] = useState<string>()

  const toggleReminder = (meeting: MeetingRecord) => {
    const on = !meeting.reminderEnabled
    setMeetingReminder(meeting.id, on, on ? meeting.reminderMinutesBefore || DEFAULT_REMINDER : 0)
    setRang(on ? meeting.id : undefined)
    if (on) {
      haptics.success()
      // The phone asks once; if it says no, the reminder still shows on Home.
      if (canScheduleReminders()) void ensureNotificationPermission().then(updateNotificationPermission)
    } else haptics.light()
  }

  return (
    <Section
      id="meetings-mine"
      label="Your meetings"
      meta={next ? untilReminder(next.minutesUntil) : meetings.length}
      className="scroll-mt-6"
      testId="meetings-mine"
    >
      <FlipList as="ul" className="space-y-2" signature={sorted.map(({ meeting }) => meeting.id).join()}>
        {sorted.map(({ meeting, start: scheduled }) => {
          const reminder = scheduled && meeting.reminderEnabled ? `Reminder ${meeting.reminderMinutesBefore} min before` : ''
          const local = localStart(meeting, now)
          const detail = [scheduled ? `${DAY_NAMES[local.dayOfWeek] ?? ''}s` : '', meeting.program, formatLabel(meeting.format), ...meetingWarnings(meeting, now), reminder]
            .filter(Boolean)
            .join(' · ')
          return (
            <li key={meeting.id} data-flip={meeting.id} className="-mx-[min(0.75rem,3.75vw)] flex flex-wrap items-center justify-end gap-x-2 rounded-2xl bg-card px-[min(0.75rem,3.75vw)]" data-testid={`saved-meeting-${meeting.id}`}>
              <button
                type="button"
                onClick={() => onOpen(meeting)}
                className="group flex min-h-16 min-w-0 flex-1 basis-40 flex-wrap items-center gap-x-3.5 rounded-2xl py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
                data-testid={`button-open-saved-${meeting.id}`}
              >
                {scheduled ? <StartTime time={local.time} /> : (
                  <Clock aria-hidden="true" className="h-5 w-[min(3rem,15vw)] shrink-0 text-muted-foreground" />
                )}
                <span className="min-w-0 flex-1 basis-32">
                  {meeting.id === homeGroupId && <span className="block text-sm font-medium text-muted-foreground">Home group</span>}
                  <span className="block truncate text-[0.9375rem] font-semibold leading-snug text-foreground group-hover:underline group-hover:underline-offset-4">
                    {meeting.name || 'Meeting'}
                  </span>
                  {!scheduled && <span className="block text-sm">Time not listed</span>}
                  <span className="mt-0.5 block text-sm leading-snug text-muted-foreground [overflow-wrap:anywhere]">{detail}</span>
                  {!scheduled && meeting.reminderEnabled && <span className="block text-sm">Reminder paused</span>}
                </span>
                {!scheduled && <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden="true" />}
              </button>
              {scheduled && (
                <button
                  type="button"
                  onClick={() => toggleReminder(meeting)}
                  aria-pressed={meeting.reminderEnabled}
                  aria-label={`Reminder for ${meeting.name || 'this meeting'}`}
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    meeting.reminderEnabled
                      ? 'bg-foreground text-background'
                      : 'bg-foreground/[0.07] text-muted-foreground hover:bg-foreground/[0.11] hover:text-foreground',
                  )}
                  data-testid={`button-reminder-${meeting.id}`}
                >
                  {meeting.reminderEnabled ? (
                    <Bell className={cn('h-[1.125rem] w-[1.125rem]', rang === meeting.id && 'motion-ring')} aria-hidden="true" />
                  ) : (
                    <BellOff className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                  )}
                </button>
              )}
            </li>
          )
        })}
      </FlipList>
    </Section>
  )
}
