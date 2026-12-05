import { Lock } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { getRarityBgColor, getRarityColor, type Achievement } from '@/lib/achievements'
import { cn } from '@/lib/utils'
import type { UnlockedAchievement } from '@/store/types'

interface AchievementCardProps {
  achievement: Achievement
  unlocked?: UnlockedAchievement
  progress?: number
  onClick?: () => void
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export function AchievementCard({ achievement, unlocked, progress = 0, onClick }: AchievementCardProps) {
  const isUnlocked = !!unlocked
  const target = achievement.criteria.target
  const percent = Math.min((progress / target) * 100, 100)
  const icon = text(achievement.icon)
  const unlockedAtISO = unlocked ? text(unlocked.unlockedAtISO) : ''

  return (
    <Card
      className={cn(
        'relative overflow-hidden transition-all duration-200',
        onClick && 'cursor-pointer hover:scale-105',
        isUnlocked ? 'border-2' : 'opacity-60',
        isUnlocked && getRarityBgColor(achievement.rarity),
      )}
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            {isUnlocked ? (
              <div className="text-5xl mb-2">{icon}</div>
            ) : (
              <div className="relative text-5xl mb-2 filter grayscale opacity-30">
                <div className="absolute inset-0 flex items-center justify-center">
                  <Lock className="h-8 w-8 text-muted-foreground" />
                </div>
                {icon}
              </div>
            )}
            <CardTitle className={cn('text-lg', getRarityColor(achievement.rarity))}>{text(achievement.title)}</CardTitle>
            <span className={cn('text-xs font-medium uppercase tracking-wide', getRarityColor(achievement.rarity))}>
              {achievement.rarity}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-sm mb-3">{text(achievement.description)}</CardDescription>
        {!isUnlocked && progress > 0 && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progress</span>
              <span>
                {progress} / {target}
              </span>
            </div>
            <Progress value={percent} className="h-2" />
          </div>
        )}
        {isUnlocked && (
          <div className="text-xs text-muted-foreground">
            Unlocked {new Date(unlockedAtISO).toLocaleDateString()}
          </div>
        )}
      </CardContent>
      <div
        className={cn(
          'absolute bottom-0 left-0 right-0 h-1',
          achievement.rarity === 'common' && 'bg-muted',
          achievement.rarity === 'uncommon' && 'bg-secondary',
          achievement.rarity === 'rare' && 'bg-primary',
          achievement.rarity === 'epic' && 'bg-accent',
        )}
      />
    </Card>
  )
}
