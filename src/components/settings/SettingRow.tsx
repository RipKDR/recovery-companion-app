import type { ReactNode } from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

interface SwitchRowProps {
  id: string
  label: string
  description?: ReactNode
  checked: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
  testId?: string
}

/**
 * A setting that is on or off. All the words are one label, so the whole row reads and toggles it. The switch floats
 * beside the name and the explanation runs the full line under both; at very large text a name that no longer fits
 * beside the switch drops below it.
 */
export function SwitchRow({ id, label, description, checked, onCheckedChange, disabled, testId }: SwitchRowProps) {
  const alone = description === undefined
  return (
    <div className={cn('flow-root min-h-14', disabled && 'opacity-60')}>
      {/* The switch button is 44px tall; pull its empty ring back into the row so the pill keeps the text’s line. */}
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} className={cn('float-right ml-4 -my-2.5', alone ? 'mt-1.5' : '-mt-0.5')} data-testid={testId} />
      <label htmlFor={id} className={cn('block', alone ? 'py-[1.125rem]' : 'py-2.5', disabled ? 'cursor-default' : 'cursor-pointer')}>
        <span className="block text-[0.9375rem] font-semibold leading-snug text-foreground">{label}</span>
        {!alone && <span className="clear-both block pt-0.5 text-sm leading-snug text-muted-foreground">{description}</span>}
      </label>
    </div>
  )
}

interface ChoiceOption<T extends string> {
  value: T
  label: string
}

interface ChoiceRowProps<T extends string> {
  id: string
  label: string
  description?: ReactNode
  value: T
  options: readonly ChoiceOption<T>[]
  onValueChange: (value: T) => void
  testId?: string
}

/** One of a few, all visible: a segmented track of radio buttons, each a full 44px target. */
export function ChoiceRow<T extends string>({ id, label, description, value, options, onValueChange, testId }: ChoiceRowProps<T>) {
  return (
    <div className="space-y-3 py-2.5">
      <div>
        <p id={`${id}-label`} className="text-[0.9375rem] font-semibold leading-snug text-foreground">
          {label}
        </p>
        {description !== undefined && <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{description}</p>}
      </div>
      <RadioGroupPrimitive.Root
        aria-labelledby={`${id}-label`}
        value={value}
        onValueChange={(next) => {
          const option = options.find((candidate) => candidate.value === next)
          if (option) onValueChange(option.value)
        }}
        // Half of one row's height: a pill on one line, and still holding its corners when large text stacks the choices.
        // The track's corner is always the choice's corner plus the 4px between them.
        className="grid rounded-[min(1.625rem,30px)] bg-foreground/[0.06] p-[4px]"
        style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, 4.5rem), 1fr))` }}
        data-testid={testId}
      >
        {options.map((option) => (
          <RadioGroupPrimitive.Item
            key={option.value}
            value={option.value}
            className="min-h-[clamp(44px,2.75rem,52px)] rounded-[min(1.375rem,26px)] px-2 py-1 text-sm font-medium leading-tight text-muted-foreground transition-[background-color,color] duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:bg-foreground data-[state=checked]:text-background data-[state=checked]:shadow-sm"
            data-testid={testId ? `${testId}-${option.value}` : undefined}
          >
            {option.label}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
    </div>
  )
}

