import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { Slider } from '@/components/ui/slider'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'

/** The question a part of a check-in asks. */
export function Question({ children, htmlFor, id }: { children: ReactNode; htmlFor?: string; id?: string }) {
  const className = 'block text-[0.9375rem] font-semibold leading-snug text-foreground'
  return htmlFor ? (
    <label htmlFor={htmlFor} id={id} className={className}>
      {children}
    </label>
  ) : (
    <p id={id} className={className}>
      {children}
    </p>
  )
}

interface OptionalRatingProps {
  question: string
  label: string
  testId: string
  min: number
  max: number
  value?: number
  describe: (value: number) => string
  onChange: (value: number | undefined) => void
}

/** The first stop clears the answer. Its position is never a saved score. */
export function OptionalRating({ question, label, testId, min, max, value, describe, onChange }: OptionalRatingProps) {
  const text = value === undefined ? 'Not set' : describe(value)
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Question>{question}</Question>
        <span className="text-sm font-semibold tabular-nums" aria-hidden="true">{value === undefined ? 'Optional' : text}</span>
      </div>
      <Slider
        id={testId}
        className="min-h-11"
        min={min - 1}
        max={max}
        step={1}
        value={[value ?? min - 1]}
        onValueChange={([score]) => onChange(score < min ? undefined : score)}
        thumbLabel={label}
        valueText={text}
        data-testid={testId}
      />
      <div className="flex justify-between text-xs text-muted-foreground" aria-hidden="true">
        <span>Not set</span>
        <span>{min}–{max}</span>
      </div>
    </div>
  )
}

interface ChoiceProps {
  pressed: boolean
  onPress: () => void
  children: ReactNode
  testId?: string
  id?: string
  /** "row": full width, one per line. "chip": a short pill that wraps with others. */
  shape?: 'row' | 'chip'
}

/** One option that can be on or off. Filled when chosen, with a check on rows. */
export function Choice({ pressed, onPress, children, testId, id, shape = 'row' }: ChoiceProps) {
  return (
    <button
      type="button"
      id={id}
      aria-pressed={pressed}
      onClick={() => {
        haptics.light()
        onPress()
      }}
      data-testid={testId}
      className={cn(
        'flex items-center text-left font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2',
        shape === 'row' ? 'min-h-14 w-full justify-between gap-3 rounded-2xl px-4 text-base' : 'min-h-[clamp(44px,2.75rem,52px)] rounded-full px-[min(1rem,5vw)] py-1 text-sm',
        pressed ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]',
      )}
    >
      {children}
      {shape === 'row' && (
        <Check
          aria-hidden="true"
          className={cn('h-4 w-4 shrink-0 transition-[opacity,transform] duration-200 [transition-timing-function:cubic-bezier(.23,1,.32,1)]', pressed ? 'scale-100 opacity-100' : 'scale-50 opacity-0')}
          strokeWidth={3}
        />
      )}
    </button>
  )
}

interface FieldProps {
  id: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  testId?: string
}

/** A few lines of the member's own words. */
export function Field({ id, value, onChange, placeholder, testId }: FieldProps) {
  return (
    <textarea
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      rows={3}
      data-testid={testId}
      className="block min-h-24 w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
    />
  )
}

interface SubmitProps {
  onPress: () => void
  disabled?: boolean
  children: ReactNode
  testId?: string
  ariaLabel?: string
}

/** The one primary action at the foot of a check-in. */
export function Submit({ onPress, disabled, children, testId, ariaLabel }: SubmitProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled}
      aria-label={ariaLabel}
      data-testid={testId}
      className="flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-6 text-base font-semibold text-background transition-[opacity,transform] duration-150 active:scale-[0.98] disabled:opacity-35"
    >
      {children}
    </button>
  )
}
