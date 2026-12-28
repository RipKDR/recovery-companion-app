import { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { NotebookPen } from 'lucide-react'
import { Link } from 'wouter'
import { cn } from '@/lib/utils'
import {
  EntryFrequencyChart,
  MoodSpread,
  MoodTrendChart,
  type MoodBucket,
  type MoodPoint,
  type WeeklyCount,
} from '@/components/analytics/charts'
import { StatCard } from '@/components/analytics/StatCard'
import { useRecoveryStore } from '@/store'

const DAY_MS = 24 * 60 * 60 * 1000
const RANGES = [
  { days: 7, label: '7 days', testId: 'tab-7-days' },
  { days: 30, label: '30 days', testId: 'tab-30-days' },
  { days: 90, label: '90 days', testId: 'tab-90-days' },
] as const
type RangeDays = (typeof RANGES)[number]['days']

/** Monday 00:00 of the week the date falls in, local time. */
function weekStartOf(date: Date): Date {
  const start = new Date(date)
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  return start
}

export default function Analytics() {
  const journalEntriesById = useRecoveryStore((s) => s.journalEntries)
  const [range, setRange] = useState<RangeDays>(30)
  // The range counts back from when the screen opened, so it doesn't shift while it's being read.
  const [openedAt] = useState(() => Date.now())

  const allEntries = useMemo(
    () => Object.values(journalEntriesById).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [journalEntriesById],
  )

  const inRange = useMemo(() => {
    const cutoff = openedAt - range * DAY_MS
    return allEntries.filter((entry) => new Date(entry.date).getTime() >= cutoff)
  }, [allEntries, range, openedAt])

  const moods = useMemo(() => inRange.flatMap((entry) => (entry.mood === undefined ? [] : [entry.mood])), [inRange])
  const average = moods.length > 0 ? moods.reduce((sum, mood) => sum + mood, 0) / moods.length : null

  const moodTrend = useMemo<MoodPoint[]>(
    () =>
      inRange.flatMap((entry) => {
        if (entry.mood === undefined) return []
        const date = new Date(entry.date)
        return [{ key: entry.id, label: format(date, 'd MMM'), fullLabel: format(date, 'EEE d MMM, h:mm aaa'), mood: entry.mood }]
      }),
    [inRange],
  )

  const buckets = useMemo<MoodBucket[]>(
    () => [
      { name: 'Great', range: '8–10', count: moods.filter((mood) => mood >= 8).length },
      { name: 'Good', range: '6–7', count: moods.filter((mood) => mood >= 6 && mood < 8).length },
      { name: 'Okay', range: '4–5', count: moods.filter((mood) => mood >= 4 && mood < 6).length },
      { name: 'Struggling', range: '1–3', count: moods.filter((mood) => mood < 4).length },
    ],
    [moods],
  )

  // Entries per week, oldest week first, keyed by the week's start so the order never depends on how entries arrive.
  const weeklyCounts = useMemo<WeeklyCount[]>(() => {
    const counts = new Map<number, number>()
    for (const entry of inRange) {
      const key = weekStartOf(new Date(entry.date)).getTime()
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => a - b)
      .slice(-8)
      .map(([start, count]) => ({ week: format(start, 'd MMM'), fullLabel: `Week of ${format(start, 'd MMMM')}`, count }))
  }, [inRange])

  const header = (
    <header className="mb-6">
      <h1 className="text-[0.8125rem] font-semibold text-muted-foreground">
        Mood analytics
      </h1>
      <p className="mt-3 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">How you've been</p>
      <p className="mt-1 text-base text-muted-foreground">From the moods in your journal. Only on this phone.</p>
    </header>
  )

  if (allEntries.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
        {header}
        <div className="border-t border-border/80 pt-6" data-testid="analytics-empty">
          <p className="text-[0.9375rem] font-semibold text-foreground">Nothing to show yet</p>
          <p className="mt-1 text-[0.9375rem] text-muted-foreground">
            Patterns show up here once your journal has a few entries with a mood.
          </p>
          <Link
            href="/journal"
            className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-foreground px-6 text-[0.9375rem] font-semibold text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <NotebookPen className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Open your journal
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8 over-scene">
      {header}

      {/* One range for everything below it. */}
      <div
        role="radiogroup"
        aria-label="Range"
        className="mb-7 grid grid-cols-3 gap-1 rounded-full bg-foreground/[0.06] p-1"
        data-testid="tabs-time-range"
      >
        {RANGES.map((option) => {
          const chosen = option.days === range
          return (
            <button
              key={option.days}
              type="button"
              role="radio"
              aria-checked={chosen}
              onClick={() => setRange(option.days)}
              className={cn(
                'min-h-10 rounded-full text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                chosen ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
              )}
              data-testid={option.testId}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      <div className="space-y-8">
        <section aria-label="Summary" className="space-y-5">
          <StatCard
            hero
            title="Average mood"
            value={average === null ? '–' : average.toFixed(1)}
            unit={average === null ? undefined : 'out of 10'}
            caption={average === null ? 'No moods recorded in this range' : `From ${moods.length} ${moods.length === 1 ? 'entry' : 'entries'} with a mood`}
            testId="card-avg-mood"
            valueTestId="text-avg-mood"
          />
          <div className="grid grid-cols-3 gap-4">
            <StatCard title="Entries" value={inRange.length} caption={`Last ${range} days`} testId="card-total-entries" valueTestId="text-total-entries" />
            <StatCard title="At 8–10" value={buckets[0].count} caption="Entries" testId="card-high-mood-days" valueTestId="text-high-mood-days" />
            <StatCard title="At 1–3" value={buckets[3].count} caption="Entries" testId="card-low-mood-days" valueTestId="text-low-mood-days" />
          </div>
        </section>

        {inRange.length === 0 ? (
          <p className="border-t border-border/80 pt-4 text-[0.9375rem] text-muted-foreground" data-testid="analytics-range-empty">
            No journal entries in the last {range} days. A longer range shows older ones.
          </p>
        ) : (
          <>
            {moodTrend.length > 0 ? (
              <MoodTrendChart data={moodTrend} average={average} />
            ) : (
              <p className="border-t border-border/80 pt-4 text-[0.9375rem] text-muted-foreground">
                None of these entries has a mood yet, so there's no line to draw.
              </p>
            )}
            {moods.length > 0 && <MoodSpread buckets={buckets} />}
            <EntryFrequencyChart data={weeklyCounts} />
          </>
        )}
      </div>
    </div>
  )
}
