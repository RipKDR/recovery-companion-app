import type { ReactNode } from 'react'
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
