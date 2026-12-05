import { ChartColumn } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import type { AnalyticsSettings } from '@/store/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { SwitchRow } from './SettingRow'

export function AnalyticsTab() {
  const analytics = useRecoveryStore((s) => s.settings.analytics)
  const updateSettings = useRecoveryStore((s) => s.updateSettings)
  const update = (changes: Partial<AnalyticsSettings>) => updateSettings({ analytics: { ...analytics, ...changes } })

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <ChartColumn className="h-5 w-5 text-primary" />
          <CardTitle>Usage Analytics</CardTitle>
        </div>
        <CardDescription>Privacy-first insights (stored locally only)</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <SwitchRow
          id="analytics-enabled"
          label="Enable Analytics"
          description="Track your usage patterns (never sent to servers)"
          checked={analytics.enabled}
          onCheckedChange={(enabled) => update({ enabled })}
          testId="switch-analytics-enabled"
        />
        {analytics.enabled && (
          <>
            <Separator />
            <SwitchRow
              id="usage-data"
              label="Collect Usage Data"
              description="Track feature usage and activity"
              checked={analytics.collectUsageData}
              onCheckedChange={(collectUsageData) => update({ collectUsageData })}
              testId="switch-usage-data"
            />
            <SwitchRow
              id="performance-data"
              label="Collect Performance Data"
              description="Track app performance metrics"
              checked={analytics.collectPerformanceData}
              onCheckedChange={(collectPerformanceData) => update({ collectPerformanceData })}
              testId="switch-performance-data"
            />
            <div className="space-y-2">
              <Label htmlFor="retention-days">Data Retention (days)</Label>
              <div className="flex items-center gap-4">
                <Input
                  id="retention-days"
                  type="number"
                  min="7"
                  max="365"
                  value={analytics.retentionDays}
                  onChange={(event) => update({ retentionDays: parseInt(event.target.value) || 90 })}
                  className="w-24"
                  data-testid="input-retention-days"
                />
                <p className="text-sm text-muted-foreground">Delete analytics data older than this</p>
              </div>
            </div>
            <Separator />
            <div className="rounded-lg bg-muted p-4 space-y-2">
              <p className="text-sm font-medium">Privacy Guarantee</p>
              <p className="text-xs text-muted-foreground">
                All analytics data is stored locally on your device. Nothing is ever sent to external servers. You can
                view and export all collected data on the Usage Insights page.
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
