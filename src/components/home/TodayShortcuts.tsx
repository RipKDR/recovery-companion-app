import { BookMarked, ChartColumn, CircleAlert, FileText } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'wouter'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

interface Shortcut {
  title: string
  subtitle: string
  icon: LucideIcon
  path: string
  iconBgColor: string
  iconColor: string
}

const SHORTCUTS: Shortcut[] = [
  {
    title: 'Step Work',
    subtitle: 'Continue Step 4',
    icon: FileText,
    path: '/steps',
    iconBgColor: 'bg-primary/20',
    iconColor: 'text-primary',
  },
  {
    title: 'Journal',
    subtitle: 'Capture what actually happened today',
    icon: BookMarked,
    path: '/journal',
    iconBgColor: 'bg-purple-500/20',
    iconColor: 'text-purple-500',
  },
  {
    title: 'Emergency',
    subtitle: 'Open your support plan instantly',
    icon: CircleAlert,
    path: '/emergency',
    iconBgColor: 'bg-destructive/20',
    iconColor: 'text-destructive',
  },
  {
    title: 'Insights',
    subtitle: 'Patterns, triggers, and progress view',
    icon: ChartColumn,
    path: '/analytics',
    iconBgColor: 'bg-purple-500/20',
    iconColor: 'text-purple-500',
  },
]

export function TodayShortcuts({ currentStep = 4 }: { currentStep?: number }) {
  const shortcuts = SHORTCUTS.map((shortcut) =>
    shortcut.title === 'Step Work' ? { ...shortcut, subtitle: `Continue Step ${currentStep}` } : shortcut,
  )

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-foreground">Today shortcuts</h2>
        <span className="text-xs text-muted-foreground">Curated from your routine</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {shortcuts.map(({ title, subtitle, icon: Icon, path, iconBgColor, iconColor }) => (
          <Link key={path} href={path}>
            <Card className="bg-card-gradient border-card-border cursor-pointer hover-elevate active-elevate-2 transition-smooth card-hover glow-card">
              <CardContent className="p-4">
                <div className="flex flex-col gap-3">
                  <div className={cn('h-10 w-10 rounded-lg flex items-center justify-center', iconBgColor)}>
                    <Icon className={cn('h-6 w-6', iconColor)} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-foreground mb-0.5">{title}</div>
                    <div className="text-xs text-muted-foreground">{subtitle}</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
