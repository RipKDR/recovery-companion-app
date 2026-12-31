import { useId, useLayoutEffect, useRef } from 'react'
import { EASE_OUT, isStill } from '@/lib/motion'
import type { JournalEntry } from '@/store/types'
import { cn } from '@/lib/utils'
import { dayKey, hasMood, moodWord } from './mood'

interface WeekStripProps {
  entries: JournalEntry[]
  /** The last of the seven days shown. */
  today: Date
}

interface Day {
  key: string
  letter: string
  name: string
  count: number
  mood: number | null
  isToday: boolean
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/**
 * The last seven days at a glance: one column a day, filled to that day's average mood, empty on a day with nothing
 * written. Every column is also written out for screen readers, and the line above it says the same in words, so the
 * bars only ever repeat what is said.
 */
export function WeekStrip({ entries, today }: WeekStripProps) {
  const headingId = useId()

  const days: Day[] = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - index))
    const key = dayKey(date)
    const onDay = entries.filter((entry) => dayKey(new Date(entry.date)) === key)
    const moods = onDay.flatMap((entry) => (hasMood(entry.mood) ? [entry.mood] : []))
    return {
      key,
      letter: date.toLocaleDateString('en-AU', { weekday: 'narrow' }),
      name: date.toLocaleDateString('en-AU', { weekday: 'long' }),
      count: onDay.length,
      mood: moods.length > 0 ? moods.reduce((sum, mood) => sum + mood, 0) / moods.length : null,
      isToday: index === 6,
    }
  })

  const weekKeys = new Set(days.map((day) => day.key))
  const week = entries.filter((entry) => weekKeys.has(dayKey(new Date(entry.date))))
  const triggers = week.filter((entry) => entry.isTrigger).length
  const moods = week.flatMap((entry) => (hasMood(entry.mood) ? [entry.mood] : []))
  const average = moods.length > 0 ? moods.reduce((sum, mood) => sum + mood, 0) / moods.length : null

  // A bar that changes while the strip is on screen grows or shrinks to its new height. Arriving on the page, the
  // strip is just drawn.
  const strip = useRef<HTMLOListElement>(null)
  const drawn = useRef<Map<string, number>>(null)
  const heights = days.map((day) => (day.count === 0 || day.mood === null ? 0 : Math.max(12, (day.mood / 10) * 100)))
  useLayoutEffect(() => {
    const before = drawn.current
    drawn.current = new Map(days.map((day, index) => [day.key, heights[index]]))
    if (!before || isStill()) return
    strip.current?.querySelectorAll<HTMLElement>('[data-bar]').forEach((bar) => {
      const key = bar.dataset.bar ?? ''
      const was = before.get(key)
      const is = drawn.current?.get(key) ?? 0
      if (was === undefined || was === is || is === 0) return
      // Late enough to be seen: the sheet that saved it is still sliding away.
      bar.animate([{ transform: `scaleY(${was / is})` }, { transform: 'none' }], { duration: 420, delay: 240, easing: EASE_OUT, fill: 'backwards' })
    })
  })

  const parts = [plural(week.length, 'entry', 'entries')]
  if (triggers > 0) parts.push(plural(triggers, 'trigger', 'triggers'))
  if (average !== null) parts.push(`mood ${average.toFixed(1)} of 10`)

  return (
    <section aria-labelledby={headingId} className="over-scene mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <h2 id={headingId} className="text-[1.0625rem] font-semibold tracking-[-0.01em] text-foreground">
          Last seven days
        </h2>
        <p className="text-[0.8125rem] text-muted-foreground" data-testid="journal-summary">
          {parts.join(', ')}
        </p>
      </div>

      <ol ref={strip} className="mt-3 grid grid-cols-7 gap-[min(0.375rem,1.5vw)]" data-testid="journal-week">
        {days.map((day, index) => {
          const label =
            day.count === 0
              ? `${day.name}: nothing written`
              : `${day.name}: ${plural(day.count, 'entry', 'entries')}${
                  day.mood !== null ? `, mood ${moodWord(Math.round(day.mood)).toLowerCase()}, ${day.mood.toFixed(1)} of 10` : ''
                }`
          return (
            <li key={day.key} className="flex flex-col items-center gap-1.5">
              <span className="sr-only">{label}</span>
              <span
                aria-hidden="true"
                className={cn(
                  'relative flex h-[4.5rem] w-full items-end justify-center overflow-hidden rounded-xl bg-foreground/[0.045] p-1',
                  day.isToday && 'ring-1 ring-inset ring-foreground/25',
                )}
              >
                {day.count > 0 &&
                  (day.mood !== null ? (
                    <span
                      className="block w-full origin-bottom rounded-lg bg-foreground/80"
                      style={{ height: `${heights[index]}%` }}
                      data-bar={day.key}
                    />
                  ) : (
                    <span className="mb-1 block h-1.5 w-1.5 rounded-full bg-foreground/70" />
                  ))}
              </span>
              <span
                aria-hidden="true"
                className={cn('text-[0.75rem]', day.isToday ? 'font-semibold text-foreground' : 'text-muted-foreground')}
              >
                {day.letter}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
