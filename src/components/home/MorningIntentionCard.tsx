import { useState } from 'react'
import { Check, ChevronDown, Sunrise } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Textarea } from '@/components/ui/textarea'
import { haptics } from '@/lib/haptics'
import type { DailyCard } from '@/store/types'

const INTENTIONS = [
  { value: 'stay-clean', label: 'Stay Clean', color: 'bg-green-500/10 text-green-700 dark:text-green-400' },
  { value: 'stay-connected', label: 'Stay Connected', color: 'bg-blue-500/10 text-blue-700 dark:text-blue-400' },
  { value: 'be-gentle', label: 'Be Gentle with Myself', color: 'bg-purple-500/10 text-purple-700 dark:text-purple-400' },
]

interface MorningIntentionCardProps {
  dailyCard?: DailyCard
  onComplete: (intention: string, custom?: string, reminder?: string) => void
}

export function MorningIntentionCard({ dailyCard, onComplete }: MorningIntentionCardProps) {
  const [intention, setIntention] = useState(dailyCard?.morningIntention)
  const [isCustomOpen, setIsCustomOpen] = useState(false)
  const [customIntention, setCustomIntention] = useState(dailyCard?.morningIntentionCustom || '')
  const [isReminderOpen, setIsReminderOpen] = useState(false)
  const [reminder, setReminder] = useState(dailyCard?.morningReminder || '')
  const [isExpanded, setIsExpanded] = useState(!dailyCard?.morningCompleted || !dailyCard?.morningIntention)
  const isDone = Boolean(dailyCard?.morningCompleted && dailyCard?.morningIntention)

  const choose = (value: string) => {
    haptics.light()
    setIntention(value)
    setIsCustomOpen(value === 'custom')
  }

  const complete = () => {
    if (!intention) return
    haptics.success()
    onComplete(
      intention,
      intention === 'custom' ? customIntention : undefined,
      isReminderOpen && reminder ? reminder : undefined,
    )
    setIsExpanded(false)
  }

  const canComplete = intention && (intention !== 'custom' || customIntention.trim())
  const summary = intention === 'custom' ? customIntention : INTENTIONS.find((item) => item.value === intention)?.label

  return (
    <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
      <Card className="w-full transition-all duration-200" data-testid="morning-intention-card">
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div
              className={`p-3 rounded-lg ${isDone ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'} transition-colors`}
            >
              <Sunrise className="h-5 w-5" />
            </div>
            <div className="flex flex-col gap-1 flex-1 min-w-0">
              <CardTitle className="text-lg">Set the Tone</CardTitle>
              {isDone && !isExpanded && <p className="text-sm text-muted-foreground truncate">{summary}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isDone && (
              <Badge variant="default" className="h-8">
                <Check className="h-3 w-3 mr-1" />
                Done
              </Badge>
            )}
            <CollapsibleTrigger asChild>
              <Button size="icon" variant="ghost" className="h-12 w-12" aria-label={isExpanded ? 'Collapse' : 'Expand'}>
                <ChevronDown className={`h-5 w-5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
          </div>
        </CardHeader>
        <CollapsibleContent>
          <CardContent className="space-y-4 pt-2">
            <div>
              <p className="text-sm text-muted-foreground mb-3">Pick one intention for today (or create your own)</p>
              <div className="grid grid-cols-1 gap-3">
                {INTENTIONS.map((item) => (
                  <Button
                    key={item.value}
                    variant={intention === item.value ? 'default' : 'outline'}
                    className={`h-14 text-base justify-start ${intention === item.value ? item.color : ''}`}
                    onClick={() => choose(item.value)}
                    aria-label={`Select intention: ${item.label}`}
                    data-testid={`intention-${item.value}`}
                  >
                    {item.label}
                  </Button>
                ))}
                <Button
                  variant={intention === 'custom' ? 'default' : 'outline'}
                  className="h-14 text-base justify-start"
                  onClick={() => choose('custom')}
                  aria-label="Select custom intention"
                  data-testid="intention-custom"
                >
                  Custom
                </Button>
              </div>
            </div>
            {isCustomOpen && (
              <div className="space-y-2">
                <label htmlFor="custom-intention" className="text-sm font-medium">
                  Your custom intention
                </label>
                <Textarea
                  id="custom-intention"
                  value={customIntention}
                  onChange={(event) => setCustomIntention(event.target.value)}
                  placeholder="What's your intention for today?"
                  className="min-h-20 resize-none"
                  data-testid="custom-intention-input"
                />
              </div>
            )}
            <div className="space-y-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsReminderOpen(!isReminderOpen)}
                className="w-full"
                aria-expanded={isReminderOpen}
              >
                {isReminderOpen ? 'Hide' : 'Add'} reminder
              </Button>
              {isReminderOpen && (
                <div className="space-y-2">
                  <label htmlFor="reminder" className="text-sm font-medium">
                    If today gets hard, remember...
                  </label>
                  <Textarea
                    id="reminder"
                    value={reminder}
                    onChange={(event) => setReminder(event.target.value)}
                    placeholder="One thing to remember if things get difficult..."
                    className="min-h-20 resize-none"
                    data-testid="reminder-input"
                  />
                </div>
              )}
            </div>
            <Button
              onClick={complete}
              disabled={!canComplete}
              className="w-full h-12"
              data-testid="complete-morning-intention"
              aria-label="Complete morning intention"
            >
              <Check className="h-4 w-4 mr-2" />
              Set Intention
            </Button>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
