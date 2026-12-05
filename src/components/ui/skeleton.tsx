import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

const shapeClasses = {
  default: 'rounded-md',
  text: 'rounded',
  circular: 'rounded-full',
  rectangular: 'rounded-none',
}

interface SkeletonProps extends ComponentProps<'div'> {
  variant?: keyof typeof shapeClasses
}

export function Skeleton({ className, variant = 'default', ...props }: SkeletonProps) {
  return (
    <div
      className={cn(
        'animate-pulse relative overflow-hidden',
        shapeClasses[variant],
        'bg-muted',
        'before:absolute before:inset-0 before:-translate-x-full before:animate-shimmer',
        'before:bg-gradient-to-r before:from-transparent before:via-white/10 before:to-transparent',
        className,
      )}
      role="status"
      aria-label="Loading"
      aria-live="polite"
      {...props}
    />
  )
}
