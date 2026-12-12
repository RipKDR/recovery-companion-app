import type { ReactNode } from 'react'
import * as RadioGroupPrimitive from '@radix-ui/react-radio-group'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

interface SwitchRowProps {
  id: string
  label: string
  description?: ReactNode
  checked: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
  testId?: string
}

/** Label with optional helper text on the left, a switch on the right. */
export function SwitchRow({ id, label, description, checked, onCheckedChange, disabled, testId }: SwitchRowProps) {
  const control = (
    <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} data-testid={testId} />
  )
  if (description === undefined) {
    return (
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {control}
      </div>
    )
  }
  return (
    <div className="flex items-center justify-between">
      <div className="space-y-0.5">
        <Label htmlFor={id}>{label}</Label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {control}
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

/** Label and helper text over a segmented choice: one of a few, all visible, each a full 44px target. */
export function ChoiceRow<T extends string>({ id, label, description, value, options, onValueChange, testId }: ChoiceRowProps<T>) {
  return (
    <div className="space-y-3">
      <div className="space-y-0.5">
        <Label id={`${id}-label`}>{label}</Label>
        {description !== undefined && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      <RadioGroupPrimitive.Root
        aria-labelledby={`${id}-label`}
        value={value}
        onValueChange={(next) => {
          const option = options.find((candidate) => candidate.value === next)
          if (option) onValueChange(option.value)
        }}
        className="grid rounded-full bg-secondary p-1"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
        data-testid={testId}
      >
        {options.map((option) => (
          <RadioGroupPrimitive.Item
            key={option.value}
            value={option.value}
            className="min-h-11 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:bg-foreground data-[state=checked]:text-background data-[state=checked]:shadow-sm"
            data-testid={testId ? `${testId}-${option.value}` : undefined}
          >
            {option.label}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
    </div>
  )
}
