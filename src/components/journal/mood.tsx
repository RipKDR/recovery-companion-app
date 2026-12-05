import { Frown, Meh, Smile } from 'lucide-react'

/** Colour for a 0-10 mood score. */
export const moodColor = (mood: number) =>
  mood <= 3 ? 'text-red-500' : mood <= 5 ? 'text-orange-500' : mood <= 7 ? 'text-yellow-500' : 'text-green-500'

export const moodEmoji = (mood: number) => (mood <= 2 ? '😢' : mood <= 4 ? '😔' : mood <= 6 ? '😐' : mood <= 8 ? '🙂' : '😊')

export const moodLabel = (mood: number) => (mood >= 7 ? 'Good' : mood >= 4 ? 'Neutral' : 'Low')

/** Face icon for an entry card; nothing for an unset (or 0) mood, as in the original. */
export function MoodIcon({ mood }: { mood?: number }) {
  if (!mood) return null
  if (mood >= 7) return <Smile className="h-4 w-4 text-green-600" />
  if (mood >= 4) return <Meh className="h-4 w-4 text-yellow-600" />
  return <Frown className="h-4 w-4 text-red-600" />
}

export function formatEntryDate(date: string): string {
  return new Date(date).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}
