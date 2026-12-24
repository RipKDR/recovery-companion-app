import { SwitchRow } from '@/components/settings/SettingRow'
import { useRecoveryStore } from '@/store'
import type { CopilotSettings } from '@/store/types'
import { ActionButton } from './parts'

type SourceKey = 'includeJournals' | 'includeStepWork' | 'includeDailyCards'

// These must match buildContextWindow (context.ts).
const SOURCES: { key: SourceKey; id: string; label: string; description: string }[] = [
  {
    key: 'includeJournals',
    id: 'ai-include-journals',
    label: 'Journal entries',
    description: 'The first 200 characters of your five latest entries, with date, mood and trigger mark',
  },
  {
    key: 'includeStepWork',
    id: 'ai-include-steps',
    label: 'Step answers',
    description: 'The first 150 characters of your five latest answers, with step number',
  },
  {
    key: 'includeDailyCards',
    id: 'ai-include-check-ins',
    label: 'Check-ins',
    description: 'Your average mood and cravings over the last week',
  },
]

interface SourcesViewProps {
  /** The stored settings merged onto the defaults (the page does the merge). */
  settings: CopilotSettings
  onWithdraw: () => void
}

/** "What gets sent": the switches for what a summary or pattern search may include. */
export function SourcesView({ settings, onWithdraw }: SourcesViewProps) {
  const updateCopilotSettings = useRecoveryStore((s) => s.updateCopilotSettings)

  return (
    <div data-testid="ai-sources">
      <p className="text-base text-muted-foreground">
        A chat message is sent on its own, with nothing added. These switches choose what a weekly summary or pattern
        search may include. You see the exact text before it is sent.
      </p>
      <div className="mt-4 divide-y divide-border/60">
        {SOURCES.map((source) => (
          <SwitchRow
            key={source.key}
            id={source.id}
            label={source.label}
            description={source.description}
            checked={settings[source.key]}
            onCheckedChange={(checked) => updateCopilotSettings({ [source.key]: checked })}
            testId={`switch-${source.id}`}
          />
        ))}
      </div>

      <p className="mt-6 border-t border-border/80 pt-4 text-sm text-muted-foreground">
        Our server also sees your internet address, like any website. Your chat history is saved on this phone, not on
        our server. OpenCode handles what you send under its own terms.
      </p>

      <section aria-labelledby="ai-stop" className="mt-6 border-t border-border/80 pt-4">
        <h3 id="ai-stop" className="text-[0.8125rem] font-semibold text-muted-foreground">
          Stop sending
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          The Writing Helper will ask again before anything else is sent. Your chat stays on this phone.
        </p>
        <ActionButton onClick={onWithdraw} quiet className="mt-4" testId="button-ai-withdraw-consent">
          Stop using the Writing Helper
        </ActionButton>
      </section>
    </div>
  )
}
