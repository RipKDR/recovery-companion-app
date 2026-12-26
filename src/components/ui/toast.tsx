import type { ComponentProps, ReactElement } from 'react'
import * as ToastPrimitive from '@radix-ui/react-toast'
import { cva, type VariantProps } from 'class-variance-authority'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Swiped down to dismiss, the way it came in. */
export function ToastProvider(props: ComponentProps<typeof ToastPrimitive.Provider>) {
  return <ToastPrimitive.Provider swipeDirection="down" {...props} />
}

/**
 * Above the tab bar, where the undo bar sits: in reach of the thumb that caused it, and clear of each screen's
 * heading. With a sheet or dialog open, a rule in index.css moves them to the top. Errors inside a sheet belong next to
 * the field, not here.
 */
export function ToastViewport({ className, ...props }: ComponentProps<typeof ToastPrimitive.Viewport>) {
  return (
    <ToastPrimitive.Viewport
      className={cn(
        'toast-viewport fixed inset-x-0 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-[100] mx-auto flex max-h-screen w-full max-w-md flex-col gap-2 px-4 outline-none',
        className,
      )}
      {...props}
    />
  )
}

const toastVariants = cva(
  'group pointer-events-auto relative flex min-h-14 w-full items-center justify-between gap-3 overflow-hidden rounded-2xl bg-foreground py-3 pl-5 pr-2 text-background shadow-xl data-[swipe=cancel]:translate-y-0 data-[swipe=cancel]:transition-transform data-[swipe=end]:translate-y-[var(--radix-toast-swipe-end-y)] data-[swipe=move]:translate-y-[var(--radix-toast-swipe-move-y)] data-[swipe=move]:transition-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[swipe=end]:animate-out',
  {
    variants: {
      variant: {
        default: '',
        // The same bar with a red mark: a slip-up in the app should not look like an alarm.
        destructive: 'destructive',
      },
      motion: {
        full: 'data-[state=open]:slide-in-from-bottom-4 data-[state=closed]:slide-out-to-bottom-2 data-[state=open]:duration-300 data-[state=open]:ease-out',
        reduced: 'data-[state=open]:duration-150',
      },
    },
    defaultVariants: { variant: 'default', motion: 'full' },
  },
)

export type ToastProps = ComponentProps<typeof ToastPrimitive.Root> & VariantProps<typeof toastVariants>

export function Toast({ className, variant, motion, ...props }: ToastProps) {
  return <ToastPrimitive.Root className={cn(toastVariants({ variant, motion }), className)} {...props} />
}

export function ToastAction({ className, ...props }: ComponentProps<typeof ToastPrimitive.Action>) {
  return (
    <ToastPrimitive.Action
      className={cn(
        'flex min-h-11 shrink-0 items-center rounded-xl px-4 text-[0.9375rem] font-semibold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export type ToastActionElement = ReactElement<typeof ToastAction>

export function ToastClose({ className, ...props }: ComponentProps<typeof ToastPrimitive.Close>) {
  return (
    <ToastPrimitive.Close
      className={cn(
        'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-background/60 transition-colors hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background',
        className,
      )}
      aria-label="Dismiss"
      toast-close=""
      {...props}
    >
      <X className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
    </ToastPrimitive.Close>
  )
}

export function ToastTitle({ className, ...props }: ComponentProps<typeof ToastPrimitive.Title>) {
  return <ToastPrimitive.Title className={cn('text-[0.9375rem] font-semibold leading-snug', className)} {...props} />
}

export function ToastDescription({ className, ...props }: ComponentProps<typeof ToastPrimitive.Description>) {
  return <ToastPrimitive.Description className={cn('text-sm leading-snug text-background/70', className)} {...props} />
}
