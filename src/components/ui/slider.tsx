import type { ComponentProps } from 'react'
import * as SliderPrimitive from '@radix-ui/react-slider'
import { cn } from '@/lib/utils'

interface SliderProps extends ComponentProps<typeof SliderPrimitive.Root> {
  /** Accessible name for the thumb, the part a screen reader lands on. A label pointed at the root does not reach it. */
  thumbLabel?: string
  /** Read out in place of the bare number, e.g. "Steady, 5 out of 10". */
  valueText?: string
  /** Overrides for the rail and its filled part, where the default grey would vanish on a tinted surface. */
  trackClassName?: string
  rangeClassName?: string
}

export function Slider({ className, thumbLabel, valueText, trackClassName, rangeClassName, ...props }: SliderProps) {
  return (
    <SliderPrimitive.Root className={cn('relative flex w-full touch-none select-none items-center', className)} {...props}>
      <SliderPrimitive.Track
        className={cn('relative h-2 w-full grow overflow-hidden rounded-full bg-secondary', trackClassName)}
      >
        <SliderPrimitive.Range className={cn('absolute h-full bg-primary', rangeClassName)} />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={thumbLabel}
        aria-valuetext={valueText}
        className="block h-5 w-5 rounded-full border-2 border-primary bg-background ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
      />
    </SliderPrimitive.Root>
  )
}
