import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { RefreshCw } from 'lucide-react'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'

const DEFAULT_THRESHOLD = 80
const MAX_PULL = 120

const prefersReducedMotion = () =>
  typeof window === 'undefined' ? false : window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface PullToRefreshProps {
  onRefresh: () => Promise<void>
  children: ReactNode
  threshold?: number
  disabled?: boolean
  className?: string
}

export function PullToRefresh({
  onRefresh,
  children,
  threshold = DEFAULT_THRESHOLD,
  disabled = false,
  className,
}: PullToRefreshProps) {
  const [isPulling, setIsPulling] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [canPull, setCanPull] = useState(true)
  const touchStartY = useRef(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const pullDistance = useMotionValue(0)
  const springDistance = useSpring(pullDistance, { stiffness: 300, damping: 30, mass: 0.5 })
  const pullProgress = useTransform(springDistance, [0, threshold], [0, 1])
  const iconRotation = useTransform(pullProgress, [0, 1], prefersReducedMotion() ? [0, 0] : [0, 180])
  const indicatorOpacity = useTransform(pullProgress, [0, 0.5, 1], [0, 0.5, 1])
  const indicatorY = useTransform(springDistance, (distance) => distance - 40)

  useEffect(() => {
    const container = containerRef.current
    if (!container || disabled) return

    const handleTouchStart = (event: TouchEvent) => {
      if (isRefreshing) return
      if ((container.scrollTop || window.scrollY) === 0) {
        setCanPull(true)
        touchStartY.current = event.touches[0].clientY
      } else {
        setCanPull(false)
      }
    }

    const handleTouchMove = (event: TouchEvent) => {
      if (!canPull || isRefreshing) return
      const delta = event.touches[0].clientY - touchStartY.current
      if (delta > 0 && container.scrollTop === 0) {
        event.preventDefault()
        setIsPulling(true)
        const distance = Math.min(delta * 0.5, MAX_PULL)
        pullDistance.set(distance)
        if (distance >= threshold && !isPulling) haptics.medium()
      }
    }

    const handleTouchEnd = async () => {
      if (!canPull || isRefreshing) return
      const distance = springDistance.get()
      setIsPulling(false)
      if (distance >= threshold) {
        setIsRefreshing(true)
        haptics.success()
        pullDistance.set(threshold)
        try {
          await onRefresh()
        } finally {
          setTimeout(() => {
            pullDistance.set(0)
            setIsRefreshing(false)
          }, 300)
        }
      } else {
        pullDistance.set(0)
      }
    }

    container.addEventListener('touchstart', handleTouchStart, { passive: false })
    container.addEventListener('touchmove', handleTouchMove, { passive: false })
    container.addEventListener('touchend', handleTouchEnd)
    return () => {
      container.removeEventListener('touchstart', handleTouchStart)
      container.removeEventListener('touchmove', handleTouchMove)
      container.removeEventListener('touchend', handleTouchEnd)
    }
  }, [canPull, isRefreshing, isPulling, onRefresh, springDistance, threshold, pullDistance, disabled])

  return (
    <div
      ref={containerRef}
      className={cn('relative', className)}
      role="region"
      aria-label="Pull to refresh"
      aria-live="polite"
      aria-atomic="true"
    >
      <motion.div
        className="absolute top-0 left-0 right-0 flex items-center justify-center z-10"
        style={{ y: indicatorY, opacity: indicatorOpacity }}
        role="status"
        aria-live="polite"
        aria-label={isRefreshing ? 'Refreshing content' : 'Pull down to refresh'}
      >
        <motion.div
          style={{ rotate: iconRotation }}
          className="rounded-full bg-card border border-card-border p-2 shadow-lg"
          aria-hidden="true"
        >
          <RefreshCw className={cn('h-5 w-5 text-primary', isRefreshing && 'animate-spin')} aria-hidden="true" />
        </motion.div>
      </motion.div>
      <motion.div style={{ y: springDistance }}>{children}</motion.div>
    </div>
  )
}
