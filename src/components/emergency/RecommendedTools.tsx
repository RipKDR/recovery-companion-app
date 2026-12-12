import { useRecoveryStore } from '@/store'
import { useTodayPulse } from './use-today-pulse'

interface RecommendedToolsProps {
  /** Opens the tool on this screen. The screen logs the use, so this component does not. */
  onPick: (toolName: string) => void
}

const toolTitle = (toolName: string) => {
  const words = toolName.replace(/-/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/**
 * Up to three coping tools ranked for today's mood and craving, as a quiet line of suggestions above the full list.
 * Picking one opens it; before, it only logged the pick and left the member where they were.
 */
export function RecommendedTools({ onPick }: RecommendedToolsProps) {
  const getRecommendedTools = useRecoveryStore((s) => s.getRecommendedTools)
  // Subscribed so recommendations refresh as tool usage and outcomes are recorded.
  useRecoveryStore((s) => s.copingToolEffectiveness)
  const pulse = useTodayPulse()
  const recommendations = getRecommendedTools(pulse).slice(0, 3)

  if (recommendations.length === 0) return null

  return (
    <div className="mb-3 rounded-2xl bg-foreground/[0.04] px-4 py-3.5" data-testid="recommended-tools">
      <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Suggested for right now
      </p>
      <ul className="mt-2 space-y-1">
        {recommendations.map((recommendation) => (
          <li key={recommendation.toolName}>
            <button
              type="button"
              onClick={() => onPick(recommendation.toolName)}
              className="-mx-2 flex w-[calc(100%+1rem)] flex-col items-start rounded-xl px-2 py-2 text-left transition-colors hover:bg-foreground/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="text-[0.9375rem] font-semibold text-foreground">
                {toolTitle(recommendation.toolName)}
                {recommendation.confidence === 'high' && (
                  <span className="ml-2 font-mono text-[0.6875rem] font-normal tracking-[0.06em] text-muted-foreground">
                    strong match
                  </span>
                )}
              </span>
              <span className="mt-0.5 text-sm text-muted-foreground">{recommendation.reason}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
