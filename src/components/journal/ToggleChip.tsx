import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

interface ToggleChipProps extends Omit<ComponentProps<'button'>, 'onClick' | 'type'> {
  selected: boolean
  onToggle: () => void
}

/** An on/off pill (tag and filter chips). A real button, so it is focusable and announces its pressed state. */
export function ToggleChip({ selected, onToggle, className, children, ...props }: ToggleChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={cn(
        'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[0.8125rem] font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.96]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        selected
          ? 'bg-foreground text-background'
          : 'bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1] active:bg-foreground/[0.14]',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
