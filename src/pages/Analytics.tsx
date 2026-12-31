import { useMemo, useState } from 'react'
import * as RadioGroup from '@radix-ui/react-radio-group'
import { format } from 'date-fns'
import { NotebookPen } from 'lucide-react'
import { PAGE_TITLE } from '@/components/ui/page-title'
import { RowGlyph, RowLink } from '@/components/ui/section'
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
      { name: 'Struggling', range: '0–3', count: moods.filter((mood) => mood < 4).length },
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

  return (
    <div className="over-scene mx-auto max-w-2xl px-[min(1.5rem,6vw)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-[calc(2rem+env(safe-area-inset-top))] [overflow-wrap:anywhere]">
      <header className="mb-6">
        <h1 className={PAGE_TITLE}>Mood analytics</h1>
        <p className="mt-2 text-pretty text-base text-muted-foreground">From the moods in your journal. Only on this phone.</p>
      </header>

      {/* One range for everything below it. */}
      {allEntries.length > 0 && (
        <RadioGroup.Root
          aria-label="Range"
          value={String(range)}
          onValueChange={(value) => {
            const option = RANGES.find(({ days }) => String(days) === value)
            if (option) setRange(option.days)
          }}
          className="mb-6 flex flex-wrap gap-1 rounded-2xl bg-foreground/[0.06] p-[4px]"
          data-testid="tabs-time-range"
        >
          {RANGES.map((option) => (
            <RadioGroup.Item
              key={option.days}
              value={String(option.days)}
              className="min-h-[44px] flex-[1_0_4.5rem] rounded-xl py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=checked]:bg-primary data-[state=checked]:font-semibold data-[state=checked]:text-primary-foreground"
              data-testid={option.testId}
            >
              {option.label}
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
      )}

      <div className="space-y-6">
        {average === null ? (
          <div data-testid={allEntries.length === 0 ? 'analytics-empty' : inRange.length === 0 ? 'analytics-range-empty' : undefined}>
            {allEntries.length > 0 && (
              <p className="mb-4 text-base" role="status">
                {inRange.length === 0
                  ? `No journal entries in the last ${range} days.`
                  : `${inRange.length} ${inRange.length === 1 ? 'entry' : 'entries'} in the last ${range} days. No moods recorded.`}
                {range < 90 && inRange.length < allEntries.length && ' Try a longer range.'}
              </p>
            )}
            <div className="plate rows">
              <RowLink
                href="/journal"
                leading={<RowGlyph strong><NotebookPen className="size-5" strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
                title="Open your journal"
                detail="Add a mood to a new entry to see it here."
              />
            </div>
          </div>
        ) : (
          <section aria-label="Summary" className="space-y-4 [&_p]:flex-wrap">
            <StatCard
              hero
              title="Average mood"
              value={average.toFixed(1)}
              unit="out of 10"
              caption={`From ${moods.length} ${moods.length === 1 ? 'entry' : 'entries'} with a mood`}
              testId="card-avg-mood"
              valueTestId="text-avg-mood"
            />
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,5rem),1fr))] gap-3 border-t pt-4">
              <StatCard title="Entries" value={inRange.length} caption={`Last ${range} days`} testId="card-total-entries" valueTestId="text-total-entries" />
              <StatCard title="Mood 8–10" value={buckets[0].count} caption={buckets[0].count === 1 ? 'Entry' : 'Entries'} testId="card-high-mood-days" valueTestId="text-high-mood-days" />
              <StatCard title="Mood 0–3" value={buckets[3].count} caption={buckets[3].count === 1 ? 'Entry' : 'Entries'} testId="card-low-mood-days" valueTestId="text-low-mood-days" />
            </div>
          </section>
        )}
        {moods.length > 0 && <MoodTrendChart data={moodTrend} average={average} />}
        {moods.length > 0 && (
          <div className="[&_li]:grid-cols-[min(7.5rem,50%)_minmax(0,1fr)_auto] [&_li]:gap-[min(0.75rem,3vw)]">
            <MoodSpread buckets={buckets} />
          </div>
        )}
        {inRange.length > 0 && <EntryFrequencyChart data={weeklyCounts} />}
      </div>
    </div>
  )
}
