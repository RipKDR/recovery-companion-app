import { Badge, type BadgeProps } from '@/components/ui/badge'

interface ToggleChipProps extends BadgeProps {
  selected: boolean
  onToggle: () => void
}

/** Clickable badge (tag and filter chips) that is also reachable and operable from the keyboard. */
export function ToggleChip({ selected, onToggle, ...props }: ToggleChipProps) {
  return (
    <Badge
      variant={selected ? 'default' : 'outline'}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={onToggle}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onToggle()
        }
      }}
      {...props}
    />
  )
}
