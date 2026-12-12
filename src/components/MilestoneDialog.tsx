import { CircleCheckBig, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Milestone } from '@/lib/achievements'

interface MilestoneDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  milestone: Milestone | null
  onShare?: () => void
}

/**
 * An unlocked achievement, opened from Achievements in More. Clean-time milestones don't use it: a new keytag drops
 * onto the Home keyring instead. States what happened and gets out of the way.
 */
export function MilestoneDialog({ open, onOpenChange, milestone, onShare }: MilestoneDialogProps) {
  if (!milestone) return null
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]" data-testid="dialog-milestone">
        <DialogHeader className="space-y-3 text-left">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-foreground"
            data-testid="icon-milestone"
          >
            <CircleCheckBig className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle className="text-xl font-semibold tracking-[-0.01em]" data-testid="text-milestone-title">
            {milestone.title}
          </DialogTitle>
          <DialogDescription className="text-base" data-testid="text-milestone-message">
            {milestone.message}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex flex-col gap-2 pt-2 sm:flex-row">
          {onShare && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onShare()
                onOpenChange(false)
              }}
              className="w-full sm:w-auto"
              data-testid="button-share"
            >
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </Button>
          )}
          <Button type="button" onClick={() => onOpenChange(false)} className="w-full sm:w-auto" data-testid="button-continue">
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
