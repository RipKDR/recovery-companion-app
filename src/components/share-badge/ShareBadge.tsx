import { Check, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/hooks/use-toast'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import type { SponsorRelationship } from '@/store/types'

interface ShareBadgeProps {
  itemType: string
  itemId: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
}

const ICON_SIZES = { sm: 'h-3 w-3', md: 'h-4 w-4', lg: 'h-5 w-5' }

function partnerName(relationship: SponsorRelationship | undefined): string {
  return relationship?.role === 'sponsor' ? relationship.sponseeName || 'Sponsee' : relationship?.sponsorName || 'Sponsor'
}

/** Eye icon dropdown that shares an item with each active sponsor relationship. Hidden with no relationships. */
export function ShareBadge({ itemType, itemId, className, size = 'md', showLabel = false }: ShareBadgeProps) {
  const { toast } = useToast()
  // Subscribe to the raw data so the badge re-renders when sharing changes; the getters read the latest state.
  useRecoveryStore((state) => state.sharedItems)
  useRecoveryStore((state) => state.sponsorRelationships)
  const getActiveRelationships = useRecoveryStore((state) => state.getActiveRelationships)
  const shareItem = useRecoveryStore((state) => state.shareItem)
  const revokeSharing = useRecoveryStore((state) => state.revokeSharing)
  const getSharedItemsForItem = useRecoveryStore((state) => state.getSharedItemsForItem)
  const isItemShared = useRecoveryStore((state) => state.isItemShared)

  const relationships = getActiveRelationships()
  const activeShares = getSharedItemsForItem(itemType, itemId).filter((shared) => !shared.revokedAtISO)
  const isShared = activeShares.length > 0
  const sharedWithNames = activeShares
    .map((shared) => partnerName(relationships.find((relationship) => relationship.id === shared.relationshipId)))
    .filter(Boolean)

  const toggleShare = (relationshipId: string) => {
    if (isItemShared(itemType, itemId, relationshipId)) {
      const shared = activeShares.find((item) => item.relationshipId === relationshipId)
      if (shared) {
        revokeSharing(shared.id)
        haptics.light()
        toast({ title: 'Sharing stopped', description: 'This item is no longer shared' })
      }
    } else {
      shareItem(itemType, itemId, relationshipId)
      haptics.light()
      toast({ title: 'Item shared', description: 'Your sponsor can now view this item' })
    }
  }

  if (relationships.length === 0) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn('h-auto p-1.5 rounded-full hover:bg-muted', isShared && 'bg-primary/10', className)}
          aria-label={isShared ? `Shared with ${sharedWithNames.join(', ')}` : 'Share with sponsor'}
        >
          {isShared ? (
            <Eye className={cn(ICON_SIZES[size], 'text-primary')} />
          ) : (
            <EyeOff className={cn(ICON_SIZES[size], 'text-muted-foreground')} />
          )}
          {showLabel && <span className="ml-1.5 text-xs">{isShared ? 'Shared' : 'Share'}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Share with</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {relationships.map((relationship) => (
          <DropdownMenuItem
            key={relationship.id}
            onClick={() => toggleShare(relationship.id)}
            className="cursor-pointer min-h-[44px]"
          >
            <div className="flex items-center justify-between w-full">
              <span>{partnerName(relationship)}</span>
              {isItemShared(itemType, itemId, relationship.id) && <Check className="h-4 w-4 text-primary" />}
            </div>
          </DropdownMenuItem>
        ))}
        {isShared && (
          <>
            <DropdownMenuSeparator />
            <div className="px-2 py-1.5 text-xs text-muted-foreground">Shared with: {sharedWithNames.join(', ')}</div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default ShareBadge
