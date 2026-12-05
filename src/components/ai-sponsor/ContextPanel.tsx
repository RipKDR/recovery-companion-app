import { useState } from 'react'
import { Calendar, ChevronDown, FileText, Heart, Info, List } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { cn } from '@/lib/utils'
import type { CopilotSettings } from '@/store/types'
import type { ContextWindow } from './context'

const DAY_MS = 86_400_000

interface ContextPanelProps {
  settings: CopilotSettings
  context: ContextWindow
  cleanDate?: string
}

function ContextRow({ icon: Icon, children }: { icon: typeof Info; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="h-4 w-4 text-primary mt-0.5" />
      <div>{children}</div>
    </div>
  )
}

/** Header "Context" toggle showing which data Recovery Copilot is using. */
export function ContextPanel({ settings, context, cleanDate }: ContextPanelProps) {
  const [isOpen, setIsOpen] = useState(false)
  const daysClean = cleanDate ? Math.max(0, Math.floor((Date.now() - new Date(cleanDate).getTime()) / DAY_MS)) : null

  const sources: string[] = []
  if (settings.includeStepWork) sources.push('Step Work')
  if (settings.includeJournals) sources.push('Journals')
  if (settings.includeScenes) sources.push('Recovery Scenes')
  if (settings.includeDailyCards) sources.push('Daily Check-ins')

  const streaks = context.currentStreaks
  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <Info className="h-4 w-4" />
          <span className="text-xs">Context</span>
          {sources.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              {sources.length}
            </Badge>
          )}
          <ChevronDown className={cn('h-3 w-3 transition-transform', isOpen && 'rotate-180')} />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2">
        <div className="bg-muted/50 rounded-lg p-4 space-y-3 text-sm">
          <p className="text-xs text-muted-foreground">Recovery Copilot uses this information to provide personalized support:</p>
          {sources.length > 0 && (
            <ContextRow icon={Info}>
              <div className="font-medium mb-1">Data Sources</div>
              <div className="flex flex-wrap gap-1">
                {sources.map((source) => (
                  <Badge key={source} variant="secondary" className="text-xs">
                    {source}
                  </Badge>
                ))}
              </div>
            </ContextRow>
          )}
          {daysClean !== null && (
            <ContextRow icon={Calendar}>
              <div className="font-medium">Clean Date</div>
              <div className="text-muted-foreground">{daysClean} days clean</div>
            </ContextRow>
          )}
          {streaks && Object.keys(streaks).length > 0 && (
            <ContextRow icon={Heart}>
              <div className="font-medium mb-1">Current Streaks</div>
              <div className="text-muted-foreground text-xs">
                {Object.entries(streaks)
                  .filter(([, days]) => days > 0)
                  .map(([name, days]) => `${name}: ${days} days`)
                  .join(', ')}
              </div>
            </ContextRow>
          )}
          {context.recentStepWork && context.recentStepWork.length > 0 && (
            <ContextRow icon={List}>
              <div className="font-medium">Recent Step Work</div>
              <div className="text-muted-foreground">Last {context.recentStepWork.length} entries</div>
            </ContextRow>
          )}
          {context.recentJournals && context.recentJournals.length > 0 && (
            <ContextRow icon={FileText}>
              <div className="font-medium">Recent Journals</div>
              <div className="text-muted-foreground">Last {context.recentJournals.length} entries</div>
            </ContextRow>
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
