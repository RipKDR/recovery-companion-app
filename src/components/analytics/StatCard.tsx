import { cn } from '@/lib/utils'

interface StatCardProps {
  title: string
  value: string | number
  /** Small text after the value, e.g. "out of 10". */
  unit?: string
  caption: string
  /** The one figure the screen leads with. */
  hero?: boolean
  testId: string
  valueTestId: string
}

/** A number and what it is. Proportional figures, text ink: the number is the chart. */
export function StatCard({ title, value, unit, caption, hero = false, testId, valueTestId }: StatCardProps) {
  return (
    <div data-testid={testId}>
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      <p className="mt-1 flex items-baseline gap-2">
        <span
          className={cn(
            'font-semibold tracking-[-0.02em] text-foreground',
            hero ? 'text-[3.5rem] leading-none' : 'text-[1.75rem] leading-tight',
          )}
          data-testid={valueTestId}
        >
          {value}
        </span>
        {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{caption}</p>
    </div>
  )
}
