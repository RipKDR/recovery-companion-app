import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { WorksheetField } from './types'

interface WorksheetFieldInputProps {
  field: WorksheetField
  value: string
  onChange: (value: string) => void
}

export function WorksheetFieldInput({ field, value, onChange }: WorksheetFieldInputProps) {
  switch (field.type) {
    case 'text':
      return (
        <Input
          id={field.id}
          name={field.id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.help}
          data-testid={`input-${field.id}`}
        />
      )
    case 'textarea':
      return (
        <Textarea
          id={field.id}
          name={field.id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.help}
          className="min-h-24 resize-y"
          data-testid={`textarea-${field.id}`}
        />
      )
    case 'number':
      return (
        <Input
          id={field.id}
          name={field.id}
          type="number"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.help}
          data-testid={`number-${field.id}`}
        />
      )
    case 'select':
      return (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id={field.id} name={field.id} data-testid={`select-${field.id}`}>
            <SelectValue placeholder={field.help || 'Select an option'} />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    default:
      return null
  }
}
