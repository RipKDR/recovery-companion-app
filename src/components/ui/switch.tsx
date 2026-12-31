import type { ComponentProps } from 'react'
import * as SwitchPrimitive from '@radix-ui/react-switch'
import { cn } from '@/lib/utils'

/**
 * The button is a 44px square so the touch target always passes, and the pill inside it is the visible switch.
 * Off is a light knob on the dark track; on is a dark knob on the accent track, so the two states never blur.
 */
export function Switch({ className, ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'peer group relative inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 h-6 w-11 -translate-y-1/2 rounded-full border-2 border-transparent bg-input transition-colors group-data-[state=checked]:bg-primary"
      />
      <SwitchPrimitive.Thumb
        className="pointer-events-none relative block h-5 w-5 rounded-full bg-foreground shadow-lg ring-0 transition-transform duration-200 [transition-timing-function:cubic-bezier(.23,1,.32,1)] group-data-[state=checked]:bg-background data-[state=checked]:translate-x-[0.625rem] data-[state=unchecked]:-translate-x-[0.625rem]"
      />
    </SwitchPrimitive.Root>
  )
}
