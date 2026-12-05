import { useRef, type ReactNode } from 'react'
import { AnimatePresence, motion, type Variants } from 'framer-motion'
import { useLocation } from 'wouter'

const prefersReducedMotion = () =>
  typeof window === 'undefined' ? false : window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Direction is +1 when moving right along this order, -1 otherwise (including routes not listed).
const ORDERED_ROUTES = ['/', '/steps', '/journal', '/more']

const pageVariants: Variants = {
  initial: (direction: number) => ({
    opacity: prefersReducedMotion() ? 1 : 0,
    x: prefersReducedMotion() ? 0 : direction > 0 ? 20 : -20,
    scale: prefersReducedMotion() ? 1 : 0.98,
  }),
  animate: { opacity: 1, x: 0, scale: 1 },
  exit: (direction: number) => ({
    opacity: prefersReducedMotion() ? 1 : 0,
    x: prefersReducedMotion() ? 0 : direction > 0 ? -20 : 20,
    scale: prefersReducedMotion() ? 1 : 0.98,
  }),
}

// Evaluated once at load, as in the original.
const pageTransition = { duration: prefersReducedMotion() ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] as const }

interface PageTransitionProps {
  children: ReactNode
  route?: string
}

export function PageTransition({ children, route }: PageTransitionProps) {
  const [location] = useLocation()
  const currentRoute = route || location
  const index = ORDERED_ROUTES.indexOf(currentRoute)
  const previousIndex = useRef(index)
  const direction = index > previousIndex.current ? 1 : -1
  previousIndex.current = index

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={currentRoute}
        custom={direction}
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={pageTransition}
        className="w-full"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  )
}
