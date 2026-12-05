import { useState } from 'react'
import { Shield } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import SafetyPlanBuilder from '@/components/safety-plan/SafetyPlanBuilder'
import SafetyPlanViewer from '@/components/safety-plan/SafetyPlanViewer'

interface SafetyPlanDialogsProps {
  viewerOpen: boolean
  onViewerOpenChange: (open: boolean) => void
  builderOpen: boolean
  onBuilderOpenChange: (open: boolean) => void
}

const DIALOG_CLASS = 'max-w-4xl max-h-[90vh] overflow-y-auto p-0'

/** Viewer and builder dialogs; saving a new plan opens the viewer straight away. */
export function SafetyPlanDialogs({
  viewerOpen,
  onViewerOpenChange,
  builderOpen,
  onBuilderOpenChange,
}: SafetyPlanDialogsProps) {
  return (
    <>
      <Dialog open={viewerOpen} onOpenChange={onViewerOpenChange}>
        <DialogContent className={DIALOG_CLASS}>
          <DialogTitle className="sr-only">Safety Plan</DialogTitle>
          <DialogDescription className="sr-only">Your personalized safety plan</DialogDescription>
          <SafetyPlanViewer onClose={() => onViewerOpenChange(false)} />
        </DialogContent>
      </Dialog>
      <Dialog open={builderOpen} onOpenChange={onBuilderOpenChange}>
        <DialogContent className={DIALOG_CLASS}>
          <DialogTitle className="sr-only">Create Safety Plan</DialogTitle>
          <DialogDescription className="sr-only">Build your personalized safety plan</DialogDescription>
          <SafetyPlanBuilder
            onComplete={() => {
              onBuilderOpenChange(false)
              onViewerOpenChange(true)
            }}
            onCancel={() => onBuilderOpenChange(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Floating "I Need Help" shield button: opens the plan, or the builder when there is none. */
export function SafetyPlanFab() {
  const [viewerOpen, setViewerOpen] = useState(false)
  const [builderOpen, setBuilderOpen] = useState(false)
  const hasPlan = useRecoveryStore((s) => !!s.safetyPlan)

  return (
    <>
      {/* Fix: the original sat at bottom-6, on top of the fixed bottom nav; lifted clear of it. */}
      <Button
        onClick={() => (hasPlan ? setViewerOpen(true) : setBuilderOpen(true))}
        size="lg"
        className="fixed bottom-[calc(6rem+env(safe-area-inset-bottom))] right-6 h-14 w-14 rounded-full shadow-lg z-50 min-h-[56px] min-w-[56px]"
        aria-label={hasPlan ? 'I Need Help - Open Safety Plan' : 'I Need Help - Create Safety Plan'}
        title={hasPlan ? 'Open Safety Plan' : 'Create Safety Plan'}
      >
        <Shield className="h-6 w-6" aria-hidden="true" />
      </Button>
      <SafetyPlanDialogs
        viewerOpen={viewerOpen}
        onViewerOpenChange={setViewerOpen}
        builderOpen={builderOpen}
        onBuilderOpenChange={setBuilderOpen}
      />
    </>
  )
}
