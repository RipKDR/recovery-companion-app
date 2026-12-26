import { useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { Archive, Copy, Share2, SquarePen, Trash2 } from 'lucide-react'
import { haptics } from '@/lib/haptics'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const LONG_PRESS_MS = 700
const MOVE_TOLERANCE_PX = 10

interface EntryContextMenuProps {
  children: ReactNode
  onEdit?: () => void
  onDelete?: () => void
  onShare?: () => void
  onArchive?: () => void
  onCopy?: () => void
  disabled?: boolean
}

// ponytail: local stand-in for @radix-ui/react-context-menu (not installed). A controlled DropdownMenu is
// anchored at the pointer and opened by right-click or a 700 ms touch long-press. Swap for the real
// ContextMenu primitive if that package is added.
export function EntryContextMenu({ children, onEdit, onDelete, onShare, onArchive, onCopy, disabled = false }: EntryContextMenuProps) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pressStart = useRef({ x: 0, y: 0 })
  const suppressClick = useRef(false)
  const wrapperRef = useRef<HTMLDivElement>(null)

  if (disabled) return <>{children}</>

  // Anchored relative to the wrapper: a fixed anchor breaks inside transformed ancestors (page transition, swipe).
  const openAt = (x: number, y: number) => {
    const rect = wrapperRef.current?.getBoundingClientRect()
    setPosition({ x: x - (rect?.left ?? 0), y: y - (rect?.top ?? 0) })
    setOpen(true)
  }
  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current)
    pressTimer.current = null
  }
  const handleContextMenu = (event: MouseEvent) => {
    event.preventDefault()
    cancelPress()
    openAt(event.clientX, event.clientY)
  }
  const handlePointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') return
    pressStart.current = { x: event.clientX, y: event.clientY }
    const { clientX, clientY } = event
    pressTimer.current = setTimeout(() => {
      suppressClick.current = true
      openAt(clientX, clientY)
    }, LONG_PRESS_MS)
  }
  const handlePointerMove = (event: PointerEvent) => {
    if (!pressTimer.current) return
    const dx = Math.abs(event.clientX - pressStart.current.x)
    const dy = Math.abs(event.clientY - pressStart.current.y)
    if (dx > MOVE_TOLERANCE_PX || dy > MOVE_TOLERANCE_PX) cancelPress()
  }
  // A long-press must not also count as a tap on the card underneath.
  const handleClickCapture = (event: MouseEvent) => {
    if (!suppressClick.current) return
    suppressClick.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  const run = (action?: () => void) => {
    if (!action) return
    haptics.medium()
    action()
  }

  return (
    <div
      ref={wrapperRef}
      className="relative"
      aria-label="Open context menu"
      onContextMenu={handleContextMenu}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={cancelPress}
      onPointerCancel={cancelPress}
      onClickCapture={handleClickCapture}
    >
      {children}
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          <span aria-hidden="true" tabIndex={-1} className="absolute h-0 w-0" style={{ left: position.x, top: position.y }} />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-48" align="start" sideOffset={0} aria-label="Context menu">
          {onEdit && (
            <DropdownMenuItem onClick={() => run(onEdit)} aria-label="Edit item" className="gap-0">
              <SquarePen className="mr-2 h-4 w-4" aria-hidden="true" />
              <span>Edit</span>
            </DropdownMenuItem>
          )}
          {onCopy && (
            <DropdownMenuItem onClick={() => run(onCopy)} aria-label="Copy item" className="gap-0">
              <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
              <span>Copy</span>
            </DropdownMenuItem>
          )}
          {onShare && (
            <DropdownMenuItem onClick={() => run(onShare)} aria-label="Share item" className="gap-0">
              <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
              <span>Share</span>
            </DropdownMenuItem>
          )}
          {(onEdit || onCopy || onShare) && (onArchive || onDelete) && <DropdownMenuSeparator />}
          {onArchive && (
            <DropdownMenuItem onClick={() => run(onArchive)} aria-label="Archive item" className="gap-0">
              <Archive className="mr-2 h-4 w-4" aria-hidden="true" />
              <span>Archive</span>
            </DropdownMenuItem>
          )}
          {onDelete && (
            <DropdownMenuItem
              onClick={() => run(onDelete)}
              className="gap-0 text-destructive-text focus:text-destructive-text"
              aria-label="Delete item"
            >
              <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
              <span>Delete</span>
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
