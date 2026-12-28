import { useMemo } from 'react'
import { format, parseISO } from 'date-fns'
import { Download, SlidersHorizontal, Trash2 } from 'lucide-react'
import { DailyCountChart, type DailyCount } from '@/components/analytics/charts'
import { RowButton, RowGlyph, RowLink, Section } from '@/components/ui/section'
import { UndoBar } from '@/components/ui/undo-bar'
import {
  calculateMetrics,
  downloadAnalyticsExport,
  getDailyEventCounts,
  listActivities,
} from '@/components/usage-insights/metrics'
import { useDeferredRemoval } from '@/hooks/use-deferred-removal'
import { useRecoveryStore } from '@/store'
import type { AnalyticsEvent } from '@/store/types'

const DAYS_SHOWN = 28
const HEADING = 'font-serif text-[min(2.5rem,12vw)] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]'
const PAGE = 'mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8'

/** Deletes the counts made up to `cutoffISO`, the moment Delete was pressed; anything counted since stays. */
function deleteCountsUpTo(cutoffISO: string) {
  useRecoveryStore.setState((state) => {
    const kept: Record<string, AnalyticsEvent> = {}
    for (const [id, event] of Object.entries(state.analyticsEvents || {})) {
      if (event.timestamp > cutoffISO) kept[id] = event
    }
    return { analyticsEvents: kept }
  })
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`
}

/**
 * Usage insights, from Settings: what the app has counted about how it is used, on this phone only. Its job is
 * transparency, so it says what is kept and for how long, and lets the member take the counts away or delete them.
 */
export default function UsageInsights() {
  const analyticsEvents = useRecoveryStore((s) => s.analyticsEvents)
  const analyticsSettings = useRecoveryStore((s) => s.settings.analytics)
  const streaks = useRecoveryStore((s) => s.streaks)
  const profile = useRecoveryStore((s) => s.profile)
  const journalEntries = useRecoveryStore((s) => s.journalEntries)
  const dailyCards = useRecoveryStore((s) => s.dailyCards)
  const meetings = useRecoveryStore((s) => s.meetings)

  const removal = useDeferredRemoval(deleteCountsUpTo)
  // While a delete waits on its undo, show the screen as it will be.
  const events = useMemo(() => {
    const all = analyticsEvents || {}
    if (!removal.pending) return all
    const cutoff = removal.pending
    return Object.fromEntries(Object.entries(all).filter(([, event]) => event.timestamp > cutoff))
  }, [analyticsEvents, removal.pending])

  const total = Object.keys(events).length
  const activities = useMemo(() => listActivities(events), [events])
  const days: DailyCount[] = useMemo(
    () =>
      getDailyEventCounts(events, DAYS_SHOWN).map(({ day, count }) => {
        const date = parseISO(day)
        return { day, count, tick: format(date, 'd MMM'), fullLabel: format(date, 'EEEE d MMMM') }
      }),
    [events],
  )
  const busiest = activities[0]?.count ?? 0
  const retention = analyticsSettings.retentionDays

  const header = <h1 className={HEADING}>Usage insights</h1>

  if (!analyticsSettings.enabled && total === 0) {
    return (
      <div className={PAGE}>
        {header}
        <p className="mt-4 text-[1.1875rem] font-semibold leading-snug tracking-[-0.015em]" data-testid="text-usage-headline">
          Counting is off
        </p>
        <p className="mt-2 text-base text-muted-foreground">
          Turn it on to see which parts of the app you use most. The counts stay on this phone and are never sent anywhere.
        </p>
        <Section id="usage-off" label="Settings" className="mt-8">
          <div className="plate rows">
            <RowLink
              href="/settings?section=usage"
              leading={
                <RowGlyph>
                  <SlidersHorizontal className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                </RowGlyph>
              }
              title="Turn on counting"
              detail="In Settings, under Usage insights"
              testId="link-enable-analytics"
            />
          </div>
        </Section>
      </div>
    )
  }

  const settingsSummary = [
    analyticsSettings.enabled ? 'Counting on' : 'Counting off',
    `kept ${retention} days`,
    analyticsSettings.collectUsageData ? 'screens and features' : null,
    analyticsSettings.collectPerformanceData ? 'speed' : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className={PAGE}>
      {header}
      <p className="mt-4 text-[1.1875rem] font-semibold leading-snug tracking-[-0.015em]" data-testid="text-usage-headline">
        {total === 0 ? 'Nothing counted yet' : `${plural(total, 'thing', 'things')} counted`}
      </p>
      <p className="mt-2 text-base text-muted-foreground" data-testid="text-usage-promise">
        {analyticsSettings.enabled
          ? `Kept on this phone for ${retention} days, then deleted. Nothing is sent anywhere.`
          : 'Counting is off, so nothing new is added. What was counted before is still here until you delete it.'}
      </p>

      <div className="mt-8 space-y-7">
        {total > 0 && (
          <DailyCountChart data={days} caption={`Everything counted on each of the last ${DAYS_SHOWN} days.`} />
        )}

        {activities.length > 0 && (
          <Section id="usage-activities" label="What you used" meta={plural(activities.length, 'kind', 'kinds')}>
            <ul className="plate space-y-3.5 p-4" data-testid="list-usage-activities">
              {activities.map((activity) => (
                <li key={activity.label} data-testid={`activity-${activity.type}`}>
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="min-w-0 text-[0.9375rem] font-semibold leading-snug text-foreground">{activity.label}</span>
                    <span className="shrink-0 text-[0.9375rem] font-semibold tabular-nums text-foreground">{activity.count}</span>
                  </div>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-r-[3px] bg-foreground/[0.06]" aria-hidden="true">
                    <span
                      className="block h-full rounded-r-[3px] bg-foreground"
                      style={{ width: `${Math.max((activity.count / busiest) * 100, 2)}%` }}
                    />
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section id="usage-data" label="Your counts">
          <ul className="plate rows">
            <li>
              <RowButton
                onClick={() => {
                  const metrics = calculateMetrics({ analyticsEvents: events, streaks, profile, journalEntries, dailyCards, meetings })
                  downloadAnalyticsExport(metrics, events, analyticsSettings)
                }}
                disabled={total === 0}
                className="disabled:pointer-events-none disabled:opacity-50"
                leading={
                  <RowGlyph>
                    <Download className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                  </RowGlyph>
                }
                title="Save the counts as a file"
                detail="Every count, to keep or to check"
                trailing={<span />}
                testId="button-export-analytics"
              />
            </li>
            <li>
              <RowButton
                onClick={() => removal.remove(new Date().toISOString())}
                disabled={total === 0}
                className="disabled:pointer-events-none disabled:opacity-50"
                leading={
                  <RowGlyph>
                    <Trash2 className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                  </RowGlyph>
                }
                title="Delete the counts"
                detail="From this phone, now. Your journal and check-ins are not touched."
                trailing={<span />}
                testId="button-delete-analytics"
              />
            </li>
            <li>
              <RowLink
                href="/settings?section=usage"
                leading={
                  <RowGlyph>
                    <SlidersHorizontal className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                  </RowGlyph>
                }
                title="What gets counted"
                detail={settingsSummary}
                testId="link-analytics-settings"
              />
            </li>
          </ul>
        </Section>
      </div>

      <UndoBar removal={removal} message="Counts deleted" testId="undo-delete-analytics" undoTestId="button-undo-delete-analytics" />
    </div>
  )
}
