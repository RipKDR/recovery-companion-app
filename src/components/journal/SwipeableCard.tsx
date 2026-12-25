import { useRef, useState, type ReactNode } from 'react'
import { animate, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { Archive, Trash2 } from 'lucide-react'
import { haptics } from '@/lib/haptics'
import { isStill } from '@/lib/motion'
import { cn } from '@/lib/utils'

const DEFAULT_DELETE_THRESHOLD = 150
/** A flick has to travel this far as well as be fast, so a jitter never removes anything. */
const FLICK_TRAVEL = 48

interface SwipeableCardProps {
  children: ReactNode
  onDelete?: () => void
  onArchive?: () => void
  deleteThreshold?: number
  className?: string
  disabled?: boolean
}

/**
 * Swipe left to delete, right to archive (when given). The card stays under the finger up to the point where letting
 * go will act, and drags heavily past it; the icon fills out as it gets there. Delete and "a" do the same from the
 * keyboard, without the slide: the keys bubble up from the focused row inside, so this wrapper is not itself a second,
 * nested button.
 */
export function SwipeableCard({
  children,
  onDelete,
  onArchive,
  deleteThreshold = DEFAULT_DELETE_THRESHOLD,
  className,
  disabled = false,
}: SwipeableCardProps) {
  const swipeable = !!(onDelete || onArchive)
  const [dragging, setDragging] = useState(false)
  // A drag ends with a pointerup over the row, which the browser also reports as a click: that click must not open it.
  const dragged = useRef(false)
  const armed = useRef(false)
  const x = useMotionValue(0)
  const deleteOpacity = useTransform(x, [-deleteThreshold, -16, 0], [1, 0.35, 0])
  const deleteScale = useTransform(x, [-deleteThreshold - 1, -deleteThreshold + 1, 0], [1.15, 0.95, 0.6])
  const archiveOpacity = useTransform(x, [0, 16, deleteThreshold], [0, 0.35, 1])

  const past = (offset: number) => (offset < 0 && !!onDelete && offset < -deleteThreshold) || (offset > 0 && !!onArchive && offset > deleteThreshold)

  const rest = () => {
    if (isStill()) x.set(0)
    else void animate(x, 0, { type: 'spring', stiffness: 520, damping: 42 })
  }

  const handleDrag = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (past(info.offset.x) === armed.current) return
    armed.current = !armed.current
    haptics.selectionChanged()
  }

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setDragging(false)
    armed.current = false
    const offset = info.offset.x
    const flicked = Math.abs(info.velocity.x) > 500 && Math.sign(info.velocity.x) === Math.sign(offset) && Math.abs(offset) > FLICK_TRAVEL
    const commit = offset < 0 ? onDelete : onArchive
    if (disabled || !commit || !(past(offset) || flicked)) {
      rest()
      return
    }
    if (offset < 0) haptics.success()
    else haptics.medium()
    if (isStill()) {
      x.set(0)
      commit()
      return
    }
    // It leaves the way it was going, and then the list closes over it.
    const width = window.innerWidth
    void animate(x, offset < 0 ? -width : width, { duration: 0.16, ease: 'easeOut' }).then(() => commit())
  }

  const handleDragStart = () => {
    if (disabled) return
    dragged.current = true
    setDragging(true)
    haptics.light()
  }

  return (
    <div className={cn('relative overflow-hidden', className)}>
      <div className="absolute inset-y-0 right-0 flex items-center gap-2 pr-4">
        <motion.div
          style={{ opacity: deleteOpacity, scale: deleteScale }}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
          aria-hidden="true"
        >
          <Trash2 className="h-5 w-5" aria-hidden="true" />
        </motion.div>
      </div>
      {onArchive && (
        <div className="absolute inset-y-0 left-0 flex items-center gap-2 pl-4">
          <motion.div
            style={{ opacity: archiveOpacity }}
            className="flex items-center justify-center w-16 h-16 rounded-full bg-muted text-muted-foreground"
            aria-hidden="true"
          >
            <Archive className="h-5 w-5" aria-hidden="true" />
          </motion.div>
        </div>
      )}
      <motion.div
        drag={swipeable && !disabled ? 'x' : false}
        dragDirectionLock
        dragMomentum={false}
        dragConstraints={{ left: onDelete ? -deleteThreshold : 0, right: onArchive ? deleteThreshold : 0 }}
        dragElastic={0.14}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        style={{ x }}
        className={cn('relative bg-background', dragging && 'cursor-grabbing')}
        onPointerDownCapture={() => {
          dragged.current = false
        }}
        onClickCapture={(event) => {
          if (!dragged.current) return
          dragged.current = false
          event.preventDefault()
          event.stopPropagation()
        }}
        onKeyDown={(event) => {
          if (!swipeable || disabled) return
          if (event.key === 'Delete' && onDelete) {
            event.preventDefault()
            onDelete()
          } else if (event.key === 'a' && onArchive) {
            event.preventDefault()
            onArchive()
          }
        }}
      >
        {children}
      </motion.div>
    </div>
  )
}
