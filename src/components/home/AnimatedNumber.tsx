import { useEffect } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { cn } from '@/lib/utils'

interface AnimatedNumberProps {
  value: number
  decimals?: number
  className?: string
  prefix?: string
  suffix?: string
}

/** Springs from 0 to the value. */
export function AnimatedNumber({ value, decimals = 0, className, prefix = '', suffix = '' }: AnimatedNumberProps) {
  const target = useMotionValue(0)
  const spring = useSpring(target, { stiffness: 50, damping: 30, mass: 1 })
  const display = useTransform(spring, (current) => current.toFixed(decimals))

  useEffect(() => {
    target.set(value)
  }, [target, value])

  return (
    <motion.span
      className={cn('tabular-nums', className)}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
    >
      {prefix}
      <motion.span>{display}</motion.span>
      {suffix}
    </motion.span>
  )
}
