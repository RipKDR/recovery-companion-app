import type { ComponentProps, MouseEvent } from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 hover-elevate active-elevate-2',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground border border-primary-border',
        destructive: 'bg-destructive text-destructive-foreground border border-destructive-border',
        outline: ' border [border-color:var(--button-outline)]  shadow-xs active:shadow-none ',
        secondary: 'border bg-secondary text-secondary-foreground border border-secondary-border ',
        ghost: 'border border-transparent',
      },
      size: {
        default: 'min-h-[44px] px-4 py-2',
        sm: 'min-h-[44px] rounded-md px-3 text-xs',
        lg: 'min-h-[48px] rounded-md px-8',
        icon: 'h-[44px] w-[44px]',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

/** Every click vibrates: a warning pattern for destructive buttons, a light tap otherwise. */
export function Button({ className, variant, size, asChild = false, onClick, ...props }: ButtonProps) {
  const Component = asChild ? Slot : 'button'
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (variant === 'destructive') haptics.warning()
    else haptics.light()
    onClick?.(event)
  }
  return (
    <Component
      className={cn(buttonVariants({ variant, size, className }), 'transition-all duration-fast button-press')}
      onClick={handleClick}
      {...props}
    />
  )
}
