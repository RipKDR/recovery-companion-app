import { useEffect, useMemo, useState } from 'react'
import { Download, Filter, Gift, Trophy } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { MilestoneDialog } from '@/components/MilestoneDialog'
import { AchievementCard } from '@/components/achievements/AchievementCard'
import {
  getAchievementProgress,
  getCategoryIcon,
  loadAchievements,
  type Achievement,
  type Milestone,
} from '@/lib/achievements'
import type { Reward } from '@/store/types'

const CATEGORIES = [
  { id: 'sobriety', label: 'Sobriety' },
  { id: 'step-work', label: 'Step Work' },
  { id: 'community', label: 'Community' },
  { id: 'self-care', label: 'Self Care' },
  { id: 'crisis', label: 'Crisis' },
]

function formatTimestamp(value?: string) {
  if (!value) return '—'
  try {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return value
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date)
  } catch {
    return value
  }
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export default function Achievements() {
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [category, setCategory] = useState('all')
  const [milestone, setMilestone] = useState<Milestone | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const state = useRecoveryStore((s) => s)
  const unlockedRaw = useRecoveryStore((s) => s.unlockedAchievements)
  const points = useRecoveryStore((s) => s.recoveryPoints)
  const redeemReward = useRecoveryStore((s) => s.redeemReward)
  const exportRecoveryPointsSummary = useRecoveryStore((s) => s.exportRecoveryPointsSummary)
  const unlocked = unlockedRaw || {}

  useEffect(() => {
    loadAchievements().then(setAchievements)
  }, [])

  useEffect(() => {
    if (!statusMessage) return
    const timer = setTimeout(() => setStatusMessage(null), 4000)
    return () => clearTimeout(timer)
  }, [statusMessage])

  const filtered = category === 'all' ? achievements : achievements.filter((a) => a.category === category)
  const unlockedCount = Object.keys(unlocked).length
  const totalCount = achievements.length
  const unlockedPercent = totalCount > 0 ? (unlockedCount / totalCount) * 100 : 0

  const rewards = useMemo(
    () => Object.values(points.rewards || {}).sort((a, b) => a.cost - b.cost),
    [points.rewards],
  )
  const recentTransactions = useMemo(
    () =>
      Object.values(points.transactions || {})
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 8),
    [points.transactions],
  )
  const redemptions = useMemo(
    () =>
      Object.values(points.redemptions || {}).sort(
        (a, b) => new Date(b.redeemedAtISO).getTime() - new Date(a.redeemedAtISO).getTime(),
      ),
    [points.redemptions],
  )

  const handleRedeem = (reward: Reward) => {
    redeemReward(reward.id)
  }

  const handleExportSummary = () => {
    const summary = exportRecoveryPointsSummary()
    const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `recovery-points-summary-${new Date().toISOString()}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setStatusMessage('An anonymized recovery points summary was exported.')
  }

  const handleAchievementClick = (achievement: Achievement) => {
    if (!unlocked[achievement.id]) return
    setMilestone({
      id: achievement.id,
      type: 'achievement',
      milestone: achievement.id,
      title: text(achievement.title),
      message: text(achievement.description),
    })
  }

  return (
    <div className="max-w-6xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-4">
          <Trophy className="h-8 w-8 text-primary" />
          <h1 className="text-4xl font-bold">Achievements</h1>
        </div>
        <p className="text-muted-foreground text-lg">
          Track your progress and unlock achievements as you continue your recovery journey
        </p>
      </div>

      <Card className="mb-8 border-primary/30">
        <CardHeader>
          <CardTitle>Your Progress</CardTitle>
          <CardDescription>Achievements unlocked</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-bold text-primary">{unlockedCount}</span>
            <span className="text-2xl text-muted-foreground">/ {totalCount}</span>
          </div>
          <div className="mt-4 h-2 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary transition-all duration-500" style={{ width: `${unlockedPercent}%` }} />
          </div>
        </CardContent>
      </Card>

      <Card className="mb-8">
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Recovery Points</CardTitle>
            <CardDescription>Track and redeem supportive rewards</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={handleExportSummary}>
            <Download className="mr-2 h-4 w-4" />
            Export summary
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border p-4 shadow-sm">
              <p className="text-sm text-muted-foreground">Current balance</p>
              <p className="text-3xl font-semibold">{points.balance.current} pts</p>
            </div>
            <div className="rounded-lg border p-4 shadow-sm">
              <p className="text-sm text-muted-foreground">Lifetime earned</p>
              <p className="text-2xl font-semibold">{points.balance.lifetimeEarned} pts</p>
            </div>
            <div className="rounded-lg border p-4 shadow-sm">
              <p className="text-sm text-muted-foreground">Lifetime redeemed</p>
              <p className="text-2xl font-semibold">{points.balance.lifetimeRedeemed} pts</p>
            </div>
          </div>
          {statusMessage && (
            <div className="mt-4 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm text-primary">
              {statusMessage}
            </div>
          )}
        </CardContent>
      </Card>

      <Separator className="my-8" />

      <div className="mb-10">
        <div className="flex items-center gap-3 mb-4">
          <Gift className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Redeem Support Rewards</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rewards.map((reward) => {
            const affordable = points.balance.current >= reward.cost
            return (
              <Card key={reward.id} className="border-muted">
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-lg">{reward.name}</CardTitle>
                    <Badge variant="secondary" className="capitalize">
                      {reward.category.replace('-', ' ')}
                    </Badge>
                  </div>
                  <CardDescription>{reward.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between gap-4">
                  <div className="text-sm text-muted-foreground">
                    Cost: <span className="font-semibold text-primary">{reward.cost} pts</span>
                  </div>
                  <Button variant="default" disabled={!affordable} onClick={() => handleRedeem(reward)}>
                    Redeem
                  </Button>
                </CardContent>
              </Card>
            )
          })}
          {rewards.length === 0 && (
            <Card>
              <CardContent className="py-6 text-center text-muted-foreground">
                No rewards configured yet. Check back soon!
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <Separator className="my-8" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 mb-12">
        <Card>
          <CardHeader>
            <CardTitle>Recent Point Activity</CardTitle>
            <CardDescription>Latest awards and redemptions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentTransactions.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No point activity yet. Earn points by completing achievements and daily practices.
                </p>
              )}
              {recentTransactions.map((transaction) => (
                <div key={transaction.id} className="flex items-start justify-between gap-4 rounded-lg border p-3">
                  <div>
                    <p className="text-sm font-semibold">
                      {transaction.type === 'award' ? 'Points awarded' : 'Points redeemed'}
                    </p>
                    <p className="text-xs text-muted-foreground">{transaction.reason}</p>
                    <p className="text-xs text-muted-foreground mt-1">{formatTimestamp(transaction.timestamp)}</p>
                  </div>
                  <span
                    className={`text-sm font-semibold ${transaction.type === 'award' ? 'text-emerald-600' : 'text-destructive'}`}
                  >
                    {transaction.type === 'award' ? '+' : '-'}
                    {transaction.amount}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Reward Redemptions</CardTitle>
            <CardDescription>Catalogued support unlocks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {redemptions.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No rewards redeemed yet. Redeem a support to see it logged here.
                </p>
              )}
              {redemptions.map((redemption) => {
                const reward = points.rewards[redemption.rewardId]
                return (
                  <div key={redemption.id} className="rounded-lg border p-3">
                    <p className="text-sm font-semibold">{reward?.name ?? redemption.rewardId}</p>
                    <p className="text-xs text-muted-foreground">Redeemed on {formatTimestamp(redemption.redeemedAtISO)}</p>
                    {redemption.notes && <p className="mt-1 text-xs text-muted-foreground">Notes: {redemption.notes}</p>}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Filter className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Filter by Category</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant={category === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setCategory('all')}>
            All Categories
          </Button>
          {CATEGORIES.map((item) => (
            <Button
              key={item.id}
              variant={category === item.id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCategory(item.id)}
            >
              <span className="mr-2">{getCategoryIcon(item.id)}</span>
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((achievement) => (
          <AchievementCard
            key={achievement.id}
            achievement={achievement}
            unlocked={unlocked[achievement.id]}
            progress={getAchievementProgress(achievement, state)}
            onClick={() => handleAchievementClick(achievement)}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Trophy className="h-16 w-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg">No achievements in this category yet</p>
        </div>
      )}

      <MilestoneDialog
        open={!!milestone}
        onOpenChange={(open) => {
          if (!open) setMilestone(null)
        }}
        milestone={milestone}
      />
    </div>
  )
}
