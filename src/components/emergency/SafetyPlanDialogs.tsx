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
