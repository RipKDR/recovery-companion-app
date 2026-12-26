import type { ComponentProps, MouseEvent } from 'react'
import { Slot } from '@radix-ui/react-slot'
import type { VariantProps } from 'class-variance-authority'
import { buttonVariants } from './button-variants'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'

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
      className={cn(buttonVariants({ variant, size, className }), 'transition-transform duration-150 ease-out button-press')}
      onClick={handleClick}
      {...props}
    />
  )
}
