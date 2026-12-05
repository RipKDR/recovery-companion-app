import { useState, type ReactNode } from 'react'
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

/** Swipe left to delete, right to archive (when given). Delete key and "a" do the same from the keyboard. */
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
    setDragging(true)
    haptics.light()
  }

  return (
    <div className={cn('relative overflow-hidden', className)}>
      <div className="absolute inset-y-0 right-0 flex items-center gap-2 pr-4">
        <motion.div
          style={{ opacity: deleteOpacity }}
          className="flex items-center justify-center w-16 h-16 rounded-full bg-destructive text-destructive-foreground"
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
        className={cn('relative bg-card', dragging && 'cursor-grabbing')}
        role={swipeable ? 'button' : undefined}
        aria-label={swipeable ? (onDelete ? 'Swipe left to delete' : 'Swipe to archive') : undefined}
        tabIndex={swipeable && !disabled ? 0 : undefined}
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
