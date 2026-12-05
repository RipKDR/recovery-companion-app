import { useState } from 'react'
import { Check, ChevronDown, Moon, Sparkles } from 'lucide-react'
import { useLocation } from 'wouter'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { haptics } from '@/lib/haptics'
import type { DailyCard, StayedCleanAnswer, StayedConnected } from '@/store/types'

export type { StayedCleanAnswer, StayedConnected }

const NOT_CONNECTED: StayedConnected = { meetings: false, sponsor: false, recoveryFriends: false }

function isStayedCleanAnswer(value: unknown): value is StayedCleanAnswer {
  return value === 'yes' || value === 'no' || value === 'close-call'
}

/** Accepts the original's string answer, or the store's current boolean. */
function readStayedClean(card: DailyCard | undefined): StayedCleanAnswer | undefined {
  const value: unknown = card?.eveningStayedClean
  if (isStayedCleanAnswer(value)) return value
  if (value === true) return 'yes'
  if (value === false) return 'no'
  return undefined
}

/** Accepts the original's { meetings, sponsor, recoveryFriends } object; the store's boolean maps to "not set". */
function readStayedConnected(card: DailyCard | undefined): StayedConnected {
  const value: unknown = card?.eveningStayedConnected
  if (typeof value !== 'object' || value === null) return NOT_CONNECTED
  const flag = (key: keyof StayedConnected) => key in value && Reflect.get(value, key) === true
  return { meetings: flag('meetings'), sponsor: flag('sponsor'), recoveryFriends: flag('recoveryFriends') }
}

const CONNECTION_ROWS: { key: keyof StayedConnected; id: string; label: string }[] = [
  { key: 'meetings', id: 'connected-meetings', label: 'Meetings' },
  { key: 'sponsor', id: 'connected-sponsor', label: 'Sponsor' },
  { key: 'recoveryFriends', id: 'connected-friends', label: 'Recovery Friends' },
]

interface EveningInventoryCardProps {
  dailyCard?: DailyCard
  onComplete: (stayedClean: StayedCleanAnswer, connected: StayedConnected, gratitude?: string, improvement?: string) => void
}

export function EveningInventoryCard({ dailyCard, onComplete }: EveningInventoryCardProps) {
  const [, navigate] = useLocation()
  const [stayedClean, setStayedClean] = useState(() => readStayedClean(dailyCard))
  const [connected, setConnected] = useState(() => readStayedConnected(dailyCard))
  const [gratitude, setGratitude] = useState(dailyCard?.eveningGratitude || '')
  const [improvement, setImprovement] = useState(dailyCard?.eveningImprovement || '')
  const [isExpanded, setIsExpanded] = useState(!dailyCard?.eveningCompleted)
  // ponytail: the store types eveningStayedClean as boolean, so a "no" answer would read as not done
  // with the original's `eveningCompleted && eveningStayedClean`. Done follows eveningCompleted alone.
  const isDone = Boolean(dailyCard?.eveningCompleted)

  const toggleConnection = (key: keyof StayedConnected) => {
    haptics.light()
    setConnected((previous) => ({ ...previous, [key]: !previous[key] }))
  }

  const complete = () => {
    if (!stayedClean) return
    haptics.success()
    onComplete(stayedClean, connected, gratitude.trim() || undefined, improvement.trim() || undefined)
    setIsExpanded(false)
  }

  const reflectOnToday = () => {
    const cleanText =
      stayedClean === 'yes' ? 'stayed clean' : stayedClean === 'no' ? 'did not stay clean' : 'had a close call'
    const message = `Can you help me reflect on today? I ${cleanText} today. ${connected.meetings ? 'I went to a meeting. ' : ''}${connected.sponsor ? 'I connected with my sponsor. ' : ''}${connected.recoveryFriends ? 'I connected with recovery friends. ' : ''}${gratitude ? `I'm grateful for: ${gratitude}. ` : ''}${improvement ? `I'd like to improve: ${improvement}. ` : ''}Can you help me process today and prepare for tomorrow?`
    sessionStorage.setItem('copilot_initial_message', message)
    navigate('/ai-sponsor')
  }

  return (
    <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
      <Card className="w-full transition-all duration-200" data-testid="evening-inventory-card">
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-4">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div
              className={`p-3 rounded-lg ${isDone ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'} transition-colors`}
            >
              <Moon className="h-5 w-5" />
            </div>
            <div className="flex flex-col gap-1 flex-1 min-w-0">
              <CardTitle className="text-lg">Tiny Inventory</CardTitle>
              {isDone && !isExpanded && (
                <p className="text-sm text-muted-foreground truncate">
                  {stayedClean === 'yes' ? 'Stayed clean ✓' : stayedClean === 'no' ? 'Did not stay clean' : 'Close call'}
                </p>
              )}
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
          <CardContent className="space-y-6 pt-2">
            <div className="space-y-3">
              <Label className="text-base font-semibold">Did I stay clean today?</Label>
              <RadioGroup
                value={stayedClean}
                onValueChange={(value) => {
                  haptics.light()
                  if (isStayedCleanAnswer(value)) setStayedClean(value)
                }}
                className="space-y-3"
                data-testid="stayed-clean-radio"
              >
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="yes" id="clean-yes" />
                  <Label htmlFor="clean-yes" className="text-base cursor-pointer">
                    Yes
                  </Label>
                </div>
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="no" id="clean-no" />
                  <Label htmlFor="clean-no" className="text-base cursor-pointer">
                    No
                  </Label>
                </div>
                <div className="flex items-center space-x-3">
                  <RadioGroupItem value="close-call" id="clean-close" />
                  <Label htmlFor="clean-close" className="text-base cursor-pointer">
                    Close call
                  </Label>
                </div>
              </RadioGroup>
            </div>
            <div className="space-y-3">
              <Label className="text-base font-semibold">Did I stay connected?</Label>
              <div className="space-y-3">
                {CONNECTION_ROWS.map(({ key, id, label }) => (
                  <div key={key} className="flex items-center justify-between">
                    <Label htmlFor={id} className="text-base cursor-pointer">
                      {label}
                    </Label>
                    <Switch id={id} checked={connected[key]} onCheckedChange={() => toggleConnection(key)} data-testid={id} />
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="evening-gratitude" className="text-base font-semibold">
                One thing I'm grateful for (optional)
              </Label>
              <Textarea
                id="evening-gratitude"
                value={gratitude}
                onChange={(event) => setGratitude(event.target.value)}
                placeholder="Something I'm grateful for today..."
                className="min-h-20 resize-none"
                data-testid="evening-gratitude-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="evening-improvement" className="text-base font-semibold">
                One thing I'd like to do differently tomorrow (optional)
              </Label>
              <Textarea
                id="evening-improvement"
                value={improvement}
                onChange={(event) => setImprovement(event.target.value)}
                placeholder="Something I'd like to improve..."
                className="min-h-20 resize-none"
                data-testid="evening-improvement-input"
              />
            </div>
            <Button variant="outline" onClick={reflectOnToday} className="w-full gap-2">
              <Sparkles className="h-4 w-4" />
              Reflect on Today
            </Button>
            <Button
              onClick={complete}
              disabled={stayedClean === undefined}
              className="w-full h-12"
              data-testid="complete-evening-inventory"
              aria-label="Complete evening inventory"
            >
              <Check className="h-4 w-4 mr-2" />
              Complete Inventory
            </Button>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}
