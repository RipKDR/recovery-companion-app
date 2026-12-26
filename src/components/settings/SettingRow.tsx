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

/** A setting that is on or off: the words on the left are its label, so the whole row reads and the words toggle it. */
export function SwitchRow({ id, label, description, checked, onCheckedChange, disabled, testId }: SwitchRowProps) {
  return (
    <div className={cn('flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5', disabled && 'opacity-60')}>
      <label htmlFor={id} className={cn('min-w-0 flex-1 basis-[min(8rem,100%)]', disabled ? 'cursor-default' : 'cursor-pointer')}>
        <span className="block text-[0.9375rem] font-semibold leading-snug text-foreground">{label}</span>
        {description !== undefined && <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{description}</span>}
      </label>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} className="ml-auto" data-testid={testId} />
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
        className="grid rounded-full bg-foreground/[0.06] p-1"
        style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, 4.5rem), 1fr))` }}
        data-testid={testId}
      >
        {options.map((option) => (
          <RadioGroupPrimitive.Item
            key={option.value}
            value={option.value}
            className="min-h-11 rounded-full px-3 text-sm font-medium text-muted-foreground transition-[background-color,color] duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:bg-foreground data-[state=checked]:text-background data-[state=checked]:shadow-sm"
            data-testid={testId ? `${testId}-${option.value}` : undefined}
          >
            {option.label}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
    </div>
  )
}

