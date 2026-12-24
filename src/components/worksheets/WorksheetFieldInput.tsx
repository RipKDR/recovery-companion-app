import { cn } from '@/lib/utils'
import { FIELD, FIELD_MULTILINE } from '@/components/ui/field-styles'
import type { WorksheetField } from './types'

interface WorksheetFieldInputProps {
  field: WorksheetField
  /** The id of the field's label, for the chip group, which has no single input to point a label at. */
  labelId: string
  value: string
  onChange: (value: string) => void
  invalid?: boolean
  describedBy?: string
}

function optionSlug(option: string): string {
  return option.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

/** One worksheet field. A choice is a row of chips, all in view, rather than a menu to open. */
export function WorksheetFieldInput({ field, labelId, value, onChange, invalid, describedBy }: WorksheetFieldInputProps) {
  const common = {
    id: field.id,
    name: field.id,
    'aria-invalid': invalid || undefined,
    'aria-describedby': describedBy,
  }

  switch (field.type) {
    case 'text':
      return (
        <input
          {...common}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={FIELD}
          data-testid={`input-${field.id}`}
        />
      )
    case 'textarea':
      return (
        <textarea
          {...common}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={FIELD_MULTILINE}
          data-testid={`textarea-${field.id}`}
        />
      )
    case 'number':
      return (
        <input
          {...common}
          type="number"
          inputMode="numeric"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={FIELD}
          data-testid={`number-${field.id}`}
        />
      )
    case 'select':
      return (
        <div
          role="group"
          aria-labelledby={labelId}
          aria-describedby={describedBy}
          className="flex flex-wrap gap-2"
          data-testid={`select-${field.id}`}
        >
          {field.options?.map((option) => {
            const chosen = value === option
            return (
              <button
                key={option}
                type="button"
                aria-pressed={chosen}
                // Tapping the chosen chip again clears it, so a choice can be taken back.
                onClick={() => onChange(chosen ? '' : option)}
                className={cn(
                  'min-h-11 rounded-full px-4 text-[0.9375rem] font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  chosen ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]',
                )}
                data-testid={`option-${field.id}-${optionSlug(option)}`}
              >
                {option}
              </button>
            )
          })}
        </div>
      )
    default:
      return null
  }
}
