import { useRef, useState, type ReactNode } from 'react'
import { motion, useMotionValue, useSpring, useTransform, type PanInfo } from 'framer-motion'
import { Archive, Trash2 } from 'lucide-react'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'

const DEFAULT_DELETE_THRESHOLD = 150

interface SwipeableCardProps {
  children: ReactNode
  onDelete?: () => void
  onArchive?: () => void
  deleteThreshold?: number
  className?: string
  disabled?: boolean
}

/**
 * Swipe left to delete, right to archive (when given). Delete and "a" do the same from the keyboard: the keys bubble up
 * from the focused row inside, so this wrapper is not itself a second, nested button.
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
  const offsetX = useMotionValue(0)
  const springX = useSpring(offsetX, { stiffness: 500, damping: 40, mass: 0.5 })
  const deleteOpacity = useTransform(springX, (x) => Math.max(0, Math.min(1, -x / deleteThreshold)))
  const archiveOpacity = useTransform(springX, (x) => Math.max(0, Math.min(1, x / deleteThreshold)))

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (disabled) {
      offsetX.set(0)
      return
    }
    const { x: offset } = info.offset
    if (Math.abs(offset) > deleteThreshold || Math.abs(info.velocity.x) > 500) {
      if (offset < 0 && onDelete) {
        haptics.success()
        onDelete()
      } else if (offset > 0 && onArchive) {
        haptics.medium()
        onArchive()
      }
    }
    offsetX.set(0)
    setDragging(false)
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
          style={{ opacity: deleteOpacity }}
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
        dragConstraints={{ left: onArchive ? -deleteThreshold : 0, right: 0 }}
        dragElastic={0.2}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        style={{ x: springX }}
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
