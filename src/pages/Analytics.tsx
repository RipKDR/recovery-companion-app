import { useMemo, useState } from 'react'
import { Calendar, Heart, Smile, TrendingUp } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { StatCard } from '@/components/analytics/StatCard'
import {
  EntryFrequencyChart,
  MoodDistributionChart,
  MoodTrendChart,
  type DistributionSlice,
  type MoodPoint,
  type WeeklyCount,
} from '@/components/analytics/charts'
import { useRecoveryStore } from '@/store'

const DAY_MS = 24 * 60 * 60 * 1000
const SHORT_DATE: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }

export default function Analytics() {
  const journalEntriesById = useRecoveryStore((s) => s.journalEntries)
  const [timeRange, setTimeRange] = useState('30')

  const allEntries = useMemo(
    () => Object.values(journalEntriesById).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [journalEntriesById],
  )

  const entriesInRange = useMemo(() => {
    const cutoff = new Date(Date.now() - parseInt(timeRange) * DAY_MS)
    return allEntries.filter((entry) => new Date(entry.date) >= cutoff)
  }, [allEntries, timeRange])

  const moodTrend = useMemo<MoodPoint[]>(
    () =>
      entriesInRange
        .flatMap((entry) => (entry.mood === undefined ? [] : [{ dateISO: entry.date, mood: entry.mood }]))
        .sort((a, b) => new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime())
        .map(({ dateISO, mood }) => ({ date: new Date(dateISO).toLocaleDateString('en-AU', SHORT_DATE), mood })),
    [entriesInRange],
  )

  const moodDistribution = useMemo<DistributionSlice[]>(() => {
    const buckets: Record<string, number> = { 'Great (8-10)': 0, 'Good (6-7)': 0, 'Okay (4-5)': 0, 'Struggling (1-3)': 0 }
    for (const { mood } of entriesInRange) {
      if (mood === undefined) continue
      if (mood >= 8) buckets['Great (8-10)']++
      else if (mood >= 6) buckets['Good (6-7)']++
      else if (mood >= 4) buckets['Okay (4-5)']++
      else buckets['Struggling (1-3)']++
    }
    return Object.entries(buckets)
      .filter(([, count]) => count > 0)
      .map(([name, value]) => ({ name, value }))
  }, [entriesInRange])

  // Entries per week, oldest week first, weeks starting Monday. Entries arrive newest first, so the weeks are keyed by
  // their start time and sorted, rather than relying on insertion order (which put the newest week first and then kept
  // the oldest eight).
  const weeklyCounts = useMemo<WeeklyCount[]>(() => {
    const counts = new Map<number, number>()
    for (const entry of entriesInRange) {
      const weekStart = new Date(entry.date)
      weekStart.setHours(0, 0, 0, 0)
      weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7))
      const key = weekStart.getTime()
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => a - b)
      .slice(-8)
      .map(([start, count]) => ({ week: new Date(start).toLocaleDateString('en-AU', SHORT_DATE), count }))
  }, [entriesInRange])

  const stats = useMemo(() => {
    const moods = entriesInRange.flatMap((entry) => (entry.mood === undefined ? [] : [entry.mood]))
    return {
      totalEntries: entriesInRange.length,
      avgMood: moods.length > 0 ? (moods.reduce((sum, mood) => sum + mood, 0) / moods.length).toFixed(1) : 'N/A',
      highMoodDays: moods.filter((mood) => mood >= 8).length,
      lowMoodDays: moods.filter((mood) => mood <= 3).length,
    }
  }, [entriesInRange])

  if (allEntries.length === 0) {
    return (
      <div className="max-w-6xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-8">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold text-foreground mb-2">Mood Analytics</h1>
          <p className="text-base text-muted-foreground">Track your mood patterns and journal activity</p>
        </header>
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Smile className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Journal Entries Yet</h2>
            <p className="text-muted-foreground mb-6 max-w-md">
              Start journaling to track your mood and see insights about your recovery journey
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold text-foreground mb-2">Mood Analytics</h1>
        <p className="text-base text-muted-foreground">Track your mood patterns and journal activity over time</p>
      </header>

      <Tabs value={timeRange} onValueChange={setTimeRange} className="mb-8">
        <TabsList data-testid="tabs-time-range">
          <TabsTrigger value="7" data-testid="tab-7-days">
            7 Days
          </TabsTrigger>
          <TabsTrigger value="30" data-testid="tab-30-days">
            30 Days
          </TabsTrigger>
          <TabsTrigger value="90" data-testid="tab-90-days">
            90 Days
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Total Entries"
          icon={Calendar}
          value={stats.totalEntries}
          caption={`Last ${timeRange} days`}
          testId="card-total-entries"
          valueTestId="text-total-entries"
        />
        <StatCard
          title="Average Mood"
          icon={Smile}
          value={stats.avgMood}
          caption="Out of 10"
          testId="card-avg-mood"
          valueTestId="text-avg-mood"
        />
        <StatCard
          title="Great Days"
          icon={TrendingUp}
          value={stats.highMoodDays}
          caption="Mood 8-10"
          testId="card-high-mood-days"
          valueTestId="text-high-mood-days"
          valueClassName="text-green-600 dark:text-green-400"
        />
        <StatCard
          title="Tough Days"
          icon={Heart}
          value={stats.lowMoodDays}
          caption="Mood 1-3"
          testId="card-low-mood-days"
          valueTestId="text-low-mood-days"
          valueClassName="text-orange-600 dark:text-orange-400"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {moodTrend.length > 0 && <MoodTrendChart data={moodTrend} />}
        {moodDistribution.length > 0 && <MoodDistributionChart data={moodDistribution} />}
        {weeklyCounts.length > 0 && <EntryFrequencyChart data={weeklyCounts} />}
      </div>

      {entriesInRange.length === 0 && (
        <Card className="mt-6">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-muted-foreground">No journal entries in the last {timeRange} days. Try a longer time range.</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
