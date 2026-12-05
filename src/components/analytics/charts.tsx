import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { PieLabelRenderProps } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const TOOLTIP_STYLE = {
  backgroundColor: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '8px',
}
const TICK = { fill: 'hsl(var(--muted-foreground))' }
const DISTRIBUTION_COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444']

export interface MoodPoint {
  date: string
  mood: number
}
export interface DistributionSlice {
  name: string
  value: number
}
export interface WeeklyCount {
  week: string
  count: number
}

function pieLabel({ name, percent }: PieLabelRenderProps) {
  return `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`
}

export function MoodTrendChart({ data }: { data: MoodPoint[] }) {
  return (
    <Card data-testid="card-mood-trend">
      <CardHeader>
        <CardTitle>Mood Over Time</CardTitle>
        <CardDescription>Track your mood changes</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="date" className="text-xs" tick={TICK} />
            <YAxis domain={[0, 10]} className="text-xs" tick={TICK} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line type="monotone" dataKey="mood" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: 'hsl(var(--primary))' }} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

export function MoodDistributionChart({ data }: { data: DistributionSlice[] }) {
  return (
    <Card data-testid="card-mood-distribution">
      <CardHeader>
        <CardTitle>Mood Distribution</CardTitle>
        <CardDescription>How often you feel each way</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" labelLine={false} label={pieLabel} outerRadius={80} fill="#8884d8" dataKey="value">
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={DISTRIBUTION_COLORS[index % DISTRIBUTION_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={TOOLTIP_STYLE} />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

export function EntryFrequencyChart({ data }: { data: WeeklyCount[] }) {
  return (
    <Card className="lg:col-span-2" data-testid="card-entry-frequency">
      <CardHeader>
        <CardTitle>Journal Activity</CardTitle>
        <CardDescription>Number of entries per week</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="week" className="text-xs" tick={TICK} />
            <YAxis className="text-xs" tick={TICK} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="count" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
