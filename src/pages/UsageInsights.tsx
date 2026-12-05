import { useMemo } from 'react'
import { Activity, Calendar, ChartColumn, Download, TrendingUp } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { EVENT_LABELS, calculateMetrics, downloadAnalyticsExport, getDailyEventCounts } from '@/components/usage-insights/metrics'
import { useRecoveryStore } from '@/store'

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl">{value}</CardTitle>
      </CardHeader>
    </Card>
  )
}

export default function UsageInsights() {
  const analyticsEvents = useRecoveryStore((s) => s.analyticsEvents)
  const analyticsSettings = useRecoveryStore((s) => s.settings.analytics)
  const streaks = useRecoveryStore((s) => s.streaks)
  const profile = useRecoveryStore((s) => s.profile)
  const journalEntries = useRecoveryStore((s) => s.journalEntries)
  const dailyCards = useRecoveryStore((s) => s.dailyCards)
  const meetings = useRecoveryStore((s) => s.meetings)

  const metrics = useMemo(
    () => calculateMetrics({ analyticsEvents, streaks, profile, journalEntries, dailyCards, meetings }),
    [analyticsEvents, streaks, profile, journalEntries, dailyCards, meetings],
  )
  const dailyCounts = useMemo(() => getDailyEventCounts(analyticsEvents, 30), [analyticsEvents])

  if (!analyticsSettings.enabled) {
    return (
      <div className="max-w-4xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Usage Insights</h1>
          <p className="text-muted-foreground mt-2">Privacy-first usage analytics</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <ChartColumn className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Analytics Disabled</h3>
              <p className="text-muted-foreground mb-4">Enable analytics in Settings to see your usage insights.</p>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                All analytics data is stored locally on your device and never sent to external servers. You have complete
                control over what is tracked.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const topActivities = Object.entries(metrics.eventsByType)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)

  const last28Days = Object.entries(dailyCounts)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-28)

  return (
    <div className="max-w-4xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Usage Insights</h1>
        <p className="text-muted-foreground mt-2">Your recovery journey insights (stored locally)</p>
      </div>

      <Card className="mb-6 border-green-500/50 bg-green-500/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Activity className="h-5 w-5 text-green-600 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-semibold text-green-900 dark:text-green-100">Privacy-First Analytics</h3>
              <p className="text-sm text-green-800 dark:text-green-200">
                All data is stored locally on your device. Nothing is sent to external servers. You can export or delete this
                data at any time.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <SummaryCard label="Total Events" value={metrics.totalEvents} />
        <SummaryCard label="Active Streaks" value={metrics.activeStreaks} />
        <SummaryCard label="Sobriety Days" value={metrics.sobrietyDays} />
        <SummaryCard label="Journal Entries" value={metrics.totalJournalEntries} />
      </div>

      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Activity Breakdown</CardTitle>
              <CardDescription>Top activities in your recovery journey</CardDescription>
            </div>
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          {topActivities.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No activity recorded yet. Start using the app to see your insights!
            </p>
          ) : (
            <div className="space-y-4">
              {topActivities.map(([type, count]) => (
                <div key={type} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{EVENT_LABELS[type]}</span>
                    <Badge variant="secondary">{count}</Badge>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-primary transition-all" style={{ width: `${(count / metrics.totalEvents) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>30-Day Activity</CardTitle>
              <CardDescription>Daily event counts for the past month</CardDescription>
            </div>
            <Calendar className="h-5 w-5 text-muted-foreground" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-7 gap-2">
            {last28Days.map(([dateKey, count]) => (
              <div key={dateKey} className="text-center">
                <div
                  className="h-10 rounded bg-primary mb-1"
                  style={{ opacity: count === 0 ? 0.1 : Math.min(0.3 + (count / 20) * 0.7, 1) }}
                  title={`${dateKey}: ${count} events`}
                />
                <p className="text-xs text-muted-foreground">{count}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data Management</CardTitle>
          <CardDescription>Export your analytics data for transparency</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="font-medium">Export Analytics Data</p>
              <p className="text-sm text-muted-foreground">Download all tracked events as JSON</p>
            </div>
            <Button onClick={() => downloadAnalyticsExport(metrics, analyticsEvents, analyticsSettings)} variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
          <Separator />
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              <strong>Retention Period:</strong> {analyticsSettings.retentionDays} days
            </p>
            <p>
              <strong>Usage Data:</strong> {analyticsSettings.collectUsageData ? 'Enabled' : 'Disabled'}
            </p>
            <p>
              <strong>Performance Data:</strong> {analyticsSettings.collectPerformanceData ? 'Enabled' : 'Disabled'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
