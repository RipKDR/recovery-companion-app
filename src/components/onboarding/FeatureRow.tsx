import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FeatureRowProps {
  icon: LucideIcon
  title: string
  description: string
  /** "plain" for the welcome list, "card" for the bordered rows on later steps. */
  variant?: 'plain' | 'card' | 'card-hover'
}

const VARIANT_CLASSES = {
  plain: 'flex gap-3 items-start',
  card: 'flex items-start gap-3 p-3 rounded-lg border bg-card',
  'card-hover': 'flex items-start gap-3 p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors',
}

export function FeatureRow({ icon: Icon, title, description, variant = 'card' }: FeatureRowProps) {
  return (
    <div className={VARIANT_CLASSES[variant]}>
      <Icon className="h-5 w-5 text-primary shrink-0 mt-0.5" />
      <div className={cn(variant === 'plain' && 'text-sm')}>
        <p className="font-medium">{title}</p>
        <p className="text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}
