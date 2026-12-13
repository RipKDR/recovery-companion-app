import { SwitchRow } from '@/components/settings/SettingRow'
import { useRecoveryStore } from '@/store'
import type { CopilotSettings } from '@/store/types'
import { ActionButton } from './parts'

type SourceKey = 'includeJournals' | 'includeStepWork' | 'includeScenes' | 'includeDailyCards'

// These must match buildContextWindow (context.ts) and the consent gate's list.
const SOURCES: { key: SourceKey; id: string; label: string; description: string }[] = [
  {
    key: 'includeJournals',
    id: 'ai-include-journals',
    label: 'Journal entries',
    description: 'The first 200 characters of your five latest entries, with their mood',
  },
  {
    key: 'includeStepWork',
    id: 'ai-include-steps',
    label: 'Step answers',
    description: 'The first 150 characters of your five latest answers',
  },
  {
    key: 'includeScenes',
    id: 'ai-include-scenes',
    label: 'Recovery scenes',
    description: 'The triggers and actions of the scenes you have turned on',
  },
  {
    key: 'includeDailyCards',
    id: 'ai-include-check-ins',
    label: 'Check-ins',
    description: 'Your average mood and cravings over the last week',
  },
]

const ALWAYS = [
  'What you type, and the last ten messages of the chat',
  'How many days in a row you have journaled, checked in, gone to meetings and worked on steps',
  'Your region, so it suggests crisis numbers that work where you are',
]

interface SourcesViewProps {
  /** The stored settings merged onto the defaults (the page does the merge). */
  settings: CopilotSettings
  onWithdraw: () => void
}

/** "What it can see": the switches for what goes with each message, and what always goes. */
export function SourcesView({ settings, onWithdraw }: SourcesViewProps) {
  const updateCopilotSettings = useRecoveryStore((s) => s.updateCopilotSettings)

  return (
    <div data-testid="ai-sources">
      <p className="text-base text-muted-foreground">
        Sent with each message, so its answers fit your days. Turn off any of them and it still answers, from what you
        type.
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

      <section aria-labelledby="ai-always-sent" className="mt-6 border-t border-border/80 pt-4">
        <h3 id="ai-always-sent" className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Always sent
        </h3>
        <ul className="mt-3 space-y-2.5">
          {ALWAYS.map((item) => (
            <li key={item} className="flex gap-3 text-[0.9375rem] leading-snug text-foreground">
              <span aria-hidden="true" className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-foreground/60" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">Nothing else leaves this phone. The chat itself is kept only here.</p>
      </section>

      <section aria-labelledby="ai-stop" className="mt-6 border-t border-border/80 pt-4">
        <h3 id="ai-stop" className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Stop sending
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          The AI Sponsor will ask again before anything else is sent. Your chat stays on this phone.
        </p>
        <ActionButton onClick={onWithdraw} quiet className="mt-4" testId="button-ai-withdraw-consent">
          Stop using the AI Sponsor
        </ActionButton>
      </section>
    </div>
  )
}
