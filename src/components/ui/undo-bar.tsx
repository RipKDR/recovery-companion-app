import { useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { DeferredRemoval } from '@/hooks/use-deferred-removal'
import { useReduceMotion } from '@/lib/motion'

interface UndoBarProps {
  removal: DeferredRemoval
  message: string
  testId?: string
  undoTestId?: string
}

/** The undo for a removal: a dark bar above the tab bar, within reach of the thumb that removed it. */
export function UndoBar({ removal, message, testId, undoTestId }: UndoBarProps) {
  const reduceMotion = useReduceMotion()
  const { pending, undo, hold } = removal
  // What was removed took the focus with it. When it is nowhere, Undo has it; a sheet or menu still closing keeps its own.
  // A new callback for each removal: the same item removed again finds its bar still on the way out, not a new one.
  const takeFocus = useCallback(
    (button: HTMLButtonElement | null) => {
      if (button && pending && document.activeElement === document.body) button.focus({ preventScroll: true })
    },
    [pending],
  )

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence>
        {pending && (
          <motion.div
            key={pending}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38 }}
            className="pointer-events-auto flex min-h-14 w-full max-w-md items-center justify-between gap-3 rounded-2xl bg-foreground pl-5 pr-2 text-background shadow-xl"
            onPointerEnter={() => hold(true)}
            onPointerLeave={() => hold(false)}
            data-testid={testId}
          >
            <span className="text-[0.9375rem] font-medium">{message}</span>
            <button
              ref={takeFocus}
              type="button"
              onClick={undo}
              // Someone using a keyboard gets as long as they need. After a tap the focus is only parked here, and the
              // countdown runs, or the item would never go.
              onFocus={(event) => hold(event.currentTarget.matches(':focus-visible'))}
              onBlur={() => hold(false)}
              className="flex min-h-11 items-center rounded-xl px-4 text-[0.9375rem] font-semibold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-background"
              data-testid={undoTestId}
            >
              Undo
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
