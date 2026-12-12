import { useId, type ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import { cn } from '@/lib/utils'

/*
 * One series per chart, so no legend and no palette: the data is drawn in the app's ink, which clears 3:1 against
 * both surfaces (checked with the dataviz validator). Text stays in text tokens. Grid and axes are solid hairlines.
 */
const INK = 'hsl(var(--foreground))'
const SURFACE = 'hsl(var(--background))'
const GRID = 'hsl(var(--border))'
const MUTED = 'hsl(var(--muted-foreground))'
const TICK = { fill: MUTED, fontSize: 11 }

export interface MoodPoint {
  /** Position on the axis: entries can share a day, so the label alone isn't unique. */
  key: string
  label: string
  /** Longer form for the tooltip and the table. */
  fullLabel: string
  mood: number
}
export interface MoodBucket {
  name: string
  range: string
  count: number
}
export interface WeeklyCount {
  week: string
  fullLabel: string
  count: number
}
export interface DailyCount {
  /** yyyy-MM-dd, local. */
  day: string
  /** Short axis label. */
  tick: string
  fullLabel: string
  count: number
}

function isMoodPoint(value: unknown): value is MoodPoint {
  return typeof value === 'object' && value !== null && 'mood' in value && 'fullLabel' in value
}
function isWeeklyCount(value: unknown): value is WeeklyCount {
  return typeof value === 'object' && value !== null && 'count' in value && 'fullLabel' in value
}

function isDailyCount(value: unknown): value is DailyCount {
  return typeof value === 'object' && value !== null && 'day' in value && 'count' in value && 'fullLabel' in value
}

/** Value first and strong, what it belongs to second. */
function TooltipCard({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="rounded-xl bg-popover px-3 py-2 shadow-lg ring-1 ring-border">
      <p className="text-[0.9375rem] font-semibold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  )
}

function MoodTooltip({ active, payload }: TooltipContentProps) {
  const row: unknown = payload?.[0]?.payload
  if (!active || !isMoodPoint(row)) return null
  return <TooltipCard value={`${row.mood} out of 10`} label={row.fullLabel} />
}

function WeekTooltip({ active, payload }: TooltipContentProps) {
  const row: unknown = payload?.[0]?.payload
  if (!active || !isWeeklyCount(row)) return null
  return <TooltipCard value={`${row.count} ${row.count === 1 ? 'entry' : 'entries'}`} label={row.fullLabel} />
}

function DayTooltip({ active, payload }: TooltipContentProps) {
  const row: unknown = payload?.[0]?.payload
  if (!active || !isDailyCount(row)) return null
  return <TooltipCard value={`${row.count} counted`} label={row.fullLabel} />
}

interface ChartFigureProps {
  title: string
  caption: string
  children: ReactNode
  table: { head: [string, string]; rows: Array<[string, string]> }
  testId: string
}

/** A chart with its title and its table view, the same numbers without the picture. */
function ChartFigure({ title, caption, children, table, testId }: ChartFigureProps) {
  const titleId = useId()
  return (
    <figure className="border-t border-border/80 pt-4" aria-labelledby={titleId} data-testid={testId}>
      <h2 id={titleId} className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {title}
      </h2>
      <figcaption className="mt-1 text-sm text-muted-foreground">{caption}</figcaption>
      <div className="mt-4">{children}</div>
      <details className="group mt-2">
        <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Show as a table</span>
          <span className="hidden group-open:inline">Hide the table</span>
        </summary>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th scope="col" className="py-2 font-medium">
                {table.head[0]}
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                {table.head[1]}
              </th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map(([label, value], index) => (
              <tr key={`${label}-${index}`} className="border-b border-border/60">
                <td className="py-2 text-foreground">{label}</td>
                <td className="py-2 text-right tabular-nums text-foreground">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}

/** Dots on every entry while they stay countable; past that, only the hovered one. */
const DOTS_UP_TO = 31

export function MoodTrendChart({ data, average }: { data: MoodPoint[]; average: number | null }) {
  const dots = data.length <= DOTS_UP_TO
  return (
    <ChartFigure
      title="Mood over time"
      caption="Each journal entry with a mood, 1 to 10."
      table={{ head: ['Entry', 'Mood'], rows: data.map((point) => [point.fullLabel, `${point.mood}`]) }}
      testId="card-mood-trend"
    >
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 52, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke={GRID} strokeWidth={1} />
            <XAxis
              dataKey="key"
              tickFormatter={(key: string) => data.find((point) => point.key === key)?.label ?? ''}
              tick={TICK}
              tickLine={false}
              axisLine={{ stroke: GRID }}
              interval="preserveStartEnd"
              minTickGap={28}
            />
            <YAxis domain={[1, 10]} ticks={[1, 4, 7, 10]} tick={TICK} tickLine={false} axisLine={false} width={40} />
            {average !== null && (
              <ReferenceLine
                y={average}
                stroke={MUTED}
                strokeWidth={1.5}
                strokeDasharray="6 4"
                // In the margin past the line's end, so it never sits on the data.
                label={{ value: `Avg ${average.toFixed(1)}`, position: 'right', fill: MUTED, fontSize: 11 }}
              />
            )}
            <Tooltip content={MoodTooltip} cursor={{ stroke: GRID, strokeWidth: 1 }} isAnimationActive={false} />
            <Line
              // Straight segments: a curve would draw moods between entries that nobody recorded.
              type="linear"
              dataKey="mood"
              stroke={INK}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={dots ? { r: 4, fill: INK, stroke: SURFACE, strokeWidth: 2 } : false}
              activeDot={{ r: 5, fill: INK, stroke: SURFACE, strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartFigure>
  )
}

export function EntryFrequencyChart({ data }: { data: WeeklyCount[] }) {
  return (
    <ChartFigure
      title="Entries each week"
      caption="Weeks start on Monday. The latest eight in the range."
      table={{ head: ['Week of', 'Entries'], rows: data.map((week) => [week.fullLabel, `${week.count}`]) }}
      testId="card-entry-frequency"
    >
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke={GRID} strokeWidth={1} />
            <XAxis dataKey="week" tick={TICK} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" minTickGap={16} />
            <YAxis allowDecimals={false} domain={[0, 'dataMax']} tick={TICK} tickLine={false} axisLine={false} width={40} />
            <Tooltip content={WeekTooltip} cursor={{ fill: 'hsl(var(--foreground) / 0.05)', stroke: 'none' }} isAnimationActive={false} />
            <Bar dataKey="count" fill={INK} maxBarSize={24} radius={[4, 4, 0, 0]} activeBar={{ fillOpacity: 0.75 }} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFigure>
  )
}

/** Everything Usage insights counted, one bar a day. Days with nothing stay on the axis, so a gap reads as a gap. */
export function DailyCountChart({ data, caption }: { data: DailyCount[]; caption: string }) {
  return (
    <ChartFigure
      title="Each day"
      caption={caption}
      table={{ head: ['Day', 'Counted'], rows: data.map((day) => [day.fullLabel, `${day.count}`]) }}
      testId="chart-daily-usage"
    >
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }} barCategoryGap={2}>
            <CartesianGrid vertical={false} stroke={GRID} strokeWidth={1} />
            <XAxis dataKey="tick" tick={TICK} tickLine={false} axisLine={{ stroke: GRID }} interval="preserveStartEnd" minTickGap={28} />
            <YAxis allowDecimals={false} domain={[0, 'dataMax']} tick={TICK} tickLine={false} axisLine={false} width={40} />
            <Tooltip content={DayTooltip} cursor={{ fill: 'hsl(var(--foreground) / 0.05)', stroke: 'none' }} isAnimationActive={false} />
            <Bar dataKey="count" fill={INK} maxBarSize={24} radius={[3, 3, 0, 0]} activeBar={{ fillOpacity: 0.75 }} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartFigure>
  )
}

/**
 * How the moods split, in their own order (great to struggling), as bars on one baseline with the count at each
 * end. Every band shows, a zero included, so an empty band reads as none rather than vanishing.
 */
export function MoodSpread({ buckets }: { buckets: MoodBucket[] }) {
  const total = buckets.reduce((sum, bucket) => sum + bucket.count, 0)
  const titleId = useId()
  return (
    <section className="border-t border-border/80 pt-4" aria-labelledby={titleId} data-testid="card-mood-distribution">
      <h2 id={titleId} className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        How the moods split
      </h2>
      <ul className="mt-3 space-y-3">
        {buckets.map((bucket) => {
          const share = total > 0 ? bucket.count / total : 0
          return (
            <li key={bucket.name} className="grid grid-cols-[7.5rem_1fr_2rem] items-center gap-3" data-testid={`mood-band-${bucket.range}`}>
              <span className="min-w-0">
                <span className="block text-[0.9375rem] font-semibold leading-tight text-foreground">{bucket.name}</span>
                <span className="block text-xs text-muted-foreground">{bucket.range}</span>
              </span>
              <span className="h-2 overflow-hidden rounded-r-[4px] bg-foreground/[0.06]" aria-hidden="true">
                <span
                  className={cn('block h-full rounded-r-[4px] bg-foreground', share === 0 && 'hidden')}
                  style={{ width: `${Math.max(share * 100, 2)}%` }}
                />
              </span>
              <span className="text-right text-[0.9375rem] font-semibold tabular-nums text-foreground">
                {bucket.count}
                <span className="sr-only"> {bucket.count === 1 ? 'entry' : 'entries'}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
