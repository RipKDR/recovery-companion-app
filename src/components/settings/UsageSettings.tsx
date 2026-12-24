import { useId } from 'react'
import { useRecoveryStore } from '@/store'
import type { AnalyticsSettings } from '@/store/types'
import { ChartColumn } from 'lucide-react'
import { RowGlyph, RowLink, Section } from '@/components/ui/section'
import { SwitchRow } from './SettingRow'

/** How the member uses the app, counted on the phone for their own Usage insights. Nothing is sent anywhere. */
export function UsageSection() {
  const analytics = useRecoveryStore((s) => s.settings.analytics)
  const updateSettings = useRecoveryStore((s) => s.updateSettings)
  const update = (changes: Partial<AnalyticsSettings>) => updateSettings({ analytics: { ...analytics, ...changes } })
  const retentionId = useId()

  return (
    <Section card id="settings-usage" label="Usage insights" testId="tab-analytics">
      <SwitchRow
        id="analytics-enabled"
        label="Count how I use the app"
        description="Kept on this phone for your Usage insights. Never sent anywhere."
        checked={analytics.enabled}
        onCheckedChange={(enabled) => update({ enabled })}
        testId="switch-analytics-enabled"
      />
      {analytics.enabled && (
        <div className="ml-4 border-l border-border/80 pl-4">
          <SwitchRow
            id="usage-data"
            label="Screens and features"
            description="Which parts you open, and when"
            checked={analytics.collectUsageData}
            onCheckedChange={(collectUsageData) => update({ collectUsageData })}
            testId="switch-usage-data"
          />
          <SwitchRow
            id="performance-data"
            label="Speed"
            description="How quickly screens load"
            checked={analytics.collectPerformanceData}
            onCheckedChange={(collectPerformanceData) => update({ collectPerformanceData })}
            testId="switch-performance-data"
          />
          <div className="flex min-h-14 items-center justify-between gap-4 py-2.5">
            <label htmlFor={retentionId} className="min-w-0 flex-1">
              <span className="block text-[0.9375rem] font-semibold leading-snug text-foreground">Keep for</span>
              <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">Older counts are deleted</span>
            </label>
            <span className="flex items-center gap-2">
              <input
                id={retentionId}
                type="number"
                inputMode="numeric"
                min={7}
                max={365}
                value={analytics.retentionDays}
                onChange={(event) => {
                  const days = Number.parseInt(event.target.value, 10)
                  if (!Number.isNaN(days)) update({ retentionDays: days })
                }}
                // Clamped when the member leaves the field, so typing "14" does not jump to 7 at the "1".
                onBlur={() => update({ retentionDays: Math.min(365, Math.max(7, analytics.retentionDays || 90)) })}
                className="h-11 w-20 rounded-xl border-0 bg-foreground/[0.06] px-3 text-right font-mono text-[0.9375rem] tabular-nums text-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
                data-testid="input-retention-days"
              />
              <span className="text-sm text-muted-foreground">days</span>
            </span>
          </div>
        </div>
      )}
      <RowLink
        href="/usage-insights"
        leading={
          <RowGlyph>
            <ChartColumn className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
          </RowGlyph>
        }
        title="See what has been counted"
        detail="Save the counts as a file, or delete them"
        testId="link-usage-insights"
      />
    </Section>
  )
}
