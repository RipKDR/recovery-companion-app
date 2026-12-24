import { CircleCheckBig, Share2 } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import type { Milestone } from '@/lib/achievements'

interface MilestoneDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  milestone: Milestone | null
  /** A small line above the title, such as the category and the day it was done. */
  eyebrow?: string
  onShare?: () => void
}

const QUIET_BUTTON =
  'flex min-h-12 w-full items-center justify-center gap-2 rounded-full text-[0.9375rem] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/**
 * An unlocked achievement, opened from Achievements in More. Clean-time milestones don't use it: a new keytag drops
 * onto the Home keyring instead. A sheet that states what happened and gets out of the way. Keep `milestone` set while
 * it closes, so the text doesn't vanish halfway down.
 */
export function MilestoneDialog({ open, onOpenChange, milestone, eyebrow, onShare }: MilestoneDialogProps) {
  if (!milestone) return null
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background">
        <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5" data-testid="dialog-milestone">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-full bg-foreground text-background"
            data-testid="icon-milestone"
          >
            <CircleCheckBig className="h-5 w-5" aria-hidden="true" />
          </div>
          {eyebrow && (
            <p className="mt-5 text-[0.8125rem] font-semibold text-muted-foreground">
              {eyebrow}
            </p>
          )}
          <DrawerTitle
            className={eyebrow ? 'mt-1 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground' : 'mt-5 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground'}
            data-testid="text-milestone-title"
          >
            {milestone.title}
          </DrawerTitle>
          <DrawerDescription className="mt-2 text-base text-muted-foreground" data-testid="text-milestone-message">
            {milestone.message}
          </DrawerDescription>
          <div className="mt-8 space-y-2">
            {onShare && (
              <button
                type="button"
                onClick={() => {
                  onShare()
                  onOpenChange(false)
                }}
                className={`${QUIET_BUTTON} border border-border text-foreground`}
                data-testid="button-share"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                Share
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className={`${QUIET_BUTTON} bg-foreground/[0.07] text-foreground`}
              data-testid="button-continue"
            >
              Done
            </button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
