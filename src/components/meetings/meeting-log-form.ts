import { todayISODate } from './meeting-utils'

export interface LogMeetingForm {
  name: string
  type: string
  location: string
  date: string
  notes: string
  /** The start time, when logging a meeting from its listing. */
  time?: string
}

export function emptyLogMeetingForm(): LogMeetingForm {
  return { name: '', type: '', location: '', date: todayISODate(), notes: '' }
}
