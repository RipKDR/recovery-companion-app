import { useMemo } from 'react'
import { BookOpen, Calendar, FileText, Heart, MessageSquare, Phone, TriangleAlert } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import type { DailyCard, JournalEntry, SharedItem, SponsorRelationship } from '@/store/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const ITEM_LABELS: Record<string, string> = {
  'daily-entry': 'Daily Card',
  'journal-entry': 'Journal Entry',
  'step-entry': 'Step Entry',
  scene: 'Recovery Scene',
  'safety-plan': 'Safety Plan',
}

function SharedItemIcon({ itemType }: { itemType: string }) {
  switch (itemType) {
    case 'daily-entry':
      return <Calendar className="h-4 w-4" />
    case 'step-entry':
      return <BookOpen className="h-4 w-4" />
    case 'scene':
      return <Heart className="h-4 w-4" />
    default:
      return <FileText className="h-4 w-4" />
  }
}

function SharedItemCard({ item }: { item: SharedItem }) {
  return (
    <Card className="p-3">
      <div className="flex items-center gap-2">
        <SharedItemIcon itemType={item.itemType} />
        <div className="flex-1">
          <div className="font-medium text-sm">{ITEM_LABELS[item.itemType] ?? 'Item'}</div>
          <div className="text-xs text-muted-foreground">
            Shared {new Date(item.sharedAtISO).toLocaleDateString()}
            {item.lastViewedAtISO && <> • Viewed {new Date(item.lastViewedAtISO).toLocaleDateString()}</>}
          </div>
        </div>
      </div>
    </Card>
  )
}

function EmptyTab({ children }: { children: string }) {
  return <p className="text-sm text-muted-foreground text-center py-4">{children}</p>
}

interface SponseeOverview {
  relationship: SponsorRelationship
  sharedItems: SharedItem[]
  recentDailyCards: DailyCard[]
  recentJournals: JournalEntry[]
  risk: { highCravings: boolean; lowMood: boolean; missedCheckIns: number; riskScore: number }
}

function isPresent<T>(value: T | undefined): value is T {
  return value !== undefined
}

interface SponsorDashboardProps {
  sponsorRelationships: SponsorRelationship[]
  onMessage: (relationshipId: string) => void
}

export function SponsorDashboard({ sponsorRelationships, onMessage }: SponsorDashboardProps) {
  const sharedItemsById = useRecoveryStore((s) => s.sharedItems)
  const getSharedItems = useRecoveryStore((s) => s.getSharedItems)
  const dailyCards = useRecoveryStore((s) => s.dailyCards)
  const journalEntries = useRecoveryStore((s) => s.journalEntries)
  const stepAnswers = useRecoveryStore((s) => s.stepAnswers)

  const overviews = useMemo<SponseeOverview[]>(
    () =>
      sponsorRelationships.map((relationship) => {
        const sharedItems = getSharedItems(relationship.id)
        const recentDailyCards = sharedItems
          .filter((item) => item.itemType === 'daily-entry')
          .map((item) => dailyCards[item.itemId])
          .filter(isPresent)
          .slice(0, 7)
        // The original looked journals up by the shared item's id, so none ever showed; use itemId.
        const recentJournals = sharedItems
          .filter((item) => item.itemType === 'journal-entry')
          .map((item) => journalEntries[item.itemId])
          .filter(isPresent)
          .slice(0, 5)
        const highCravings = recentDailyCards.some((card) => !!card.middayPulseCheck?.craving && card.middayPulseCheck.craving >= 7)
        const lowMood = recentDailyCards.some((card) => !!card.middayPulseCheck?.mood && card.middayPulseCheck.mood <= 2)
        const missedCheckIns = recentDailyCards.filter((card) => !card.morningCompleted && !card.eveningCompleted).length
        const riskScore = (highCravings ? 1 : 0) + (lowMood ? 1 : 0) + (missedCheckIns > 2 ? 1 : 0)
        return {
          relationship,
          sharedItems,
          recentDailyCards,
          recentJournals,
          risk: { highCravings, lowMood, missedCheckIns, riskScore },
        }
      }),
    // sharedItemsById is getSharedItems' input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sponsorRelationships, getSharedItems, sharedItemsById, dailyCards, journalEntries],
  )

  if (sponsorRelationships.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">You don't have any active sponsee connections yet.</p>
          <p className="text-sm text-muted-foreground mt-2">Generate a code to share with your sponsee to get started.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {overviews.map(({ relationship, sharedItems, recentDailyCards, recentJournals, risk }) => {
        const stepItems = sharedItems.filter((item) => item.itemType === 'step-entry')
        return (
          <Card key={relationship.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{relationship.sponseeName || 'Sponsee'}</CardTitle>
                  <CardDescription>
                    {sharedItems.length} item{sharedItems.length !== 1 ? 's' : ''} shared
                  </CardDescription>
                </div>
                {risk.riskScore > 0 && (
                  <Badge variant="destructive" className="flex items-center gap-1">
                    <TriangleAlert className="h-3 w-3" />
                    Risk Indicators
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {risk.riskScore > 0 && (
                <div className="p-3 bg-destructive/10 rounded-lg space-y-2">
                  <div className="font-medium text-sm">Risk Indicators</div>
                  <div className="flex flex-wrap gap-2">
                    {risk.highCravings && (
                      <Badge variant="destructive" className="text-xs">
                        High Cravings
                      </Badge>
                    )}
                    {risk.lowMood && (
                      <Badge variant="destructive" className="text-xs">
                        Low Mood
                      </Badge>
                    )}
                    {risk.missedCheckIns > 0 && (
                      <Badge variant="destructive" className="text-xs">
                        {risk.missedCheckIns} Missed Check-ins
                      </Badge>
                    )}
                  </div>
                </div>
              )}
              <div className="flex gap-2">
                {relationship.sponsorPhone && (
                  <Button variant="outline" size="sm" className="flex-1 min-h-[44px]" asChild>
                    <a href={`tel:${relationship.sponsorPhone}`}>
                      <Phone className="h-4 w-4 mr-2" />
                      Call
                    </a>
                  </Button>
                )}
                {/* The original Message button did nothing, so sponsors could never open a thread. */}
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 min-h-[44px]"
                  onClick={() => onMessage(relationship.id)}
                >
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Message
                </Button>
              </div>
              <Tabs defaultValue="all" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="daily">Daily</TabsTrigger>
                  <TabsTrigger value="journal">Journal</TabsTrigger>
                  <TabsTrigger value="steps">Steps</TabsTrigger>
                </TabsList>
                <TabsContent value="all" className="space-y-2 mt-4">
                  {sharedItems.length === 0 ? (
                    <EmptyTab>No items shared yet</EmptyTab>
                  ) : (
                    sharedItems.map((item) => <SharedItemCard key={item.id} item={item} />)
                  )}
                </TabsContent>
                <TabsContent value="daily" className="space-y-2 mt-4">
                  {recentDailyCards.length === 0 ? (
                    <EmptyTab>No daily cards shared</EmptyTab>
                  ) : (
                    recentDailyCards.map((card) => (
                      <Card key={card.id} className="p-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <div className="flex-1">
                            <div className="font-medium text-sm">{card.date}</div>
                            {card.middayPulseCheck && (
                              <div className="text-xs text-muted-foreground mt-1">
                                Mood: {card.middayPulseCheck.mood}/5 • Cravings: {card.middayPulseCheck.craving}/10
                              </div>
                            )}
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </TabsContent>
                <TabsContent value="journal" className="space-y-2 mt-4">
                  {recentJournals.length === 0 ? (
                    <EmptyTab>No journal entries shared</EmptyTab>
                  ) : (
                    recentJournals.map((entry) => (
                      <Card key={entry.id} className="p-3">
                        <div className="flex items-start gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div className="flex-1">
                            <div className="font-medium text-sm">{new Date(entry.date || '').toLocaleDateString()}</div>
                            <div className="text-xs text-muted-foreground mt-1 line-clamp-2">{entry.content}</div>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </TabsContent>
                <TabsContent value="steps" className="space-y-2 mt-4">
                  {stepItems.length === 0 ? (
                    <EmptyTab>No step entries shared</EmptyTab>
                  ) : (
                    stepItems.map((item) => (
                      <Card key={item.id} className="p-3">
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-muted-foreground" />
                          <div className="flex-1">
                            <div className="font-medium text-sm">Step {stepAnswers[item.itemId]?.stepNumber || 'N/A'}</div>
                            <div className="text-xs text-muted-foreground mt-1">
                              Shared {new Date(item.sharedAtISO).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
