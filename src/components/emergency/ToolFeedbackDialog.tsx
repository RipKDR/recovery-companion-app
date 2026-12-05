import { useState } from 'react'
import { useRecoveryStore } from '@/store'
import type { ToolOutcome } from '@/store/types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

type OutcomeResult = ToolOutcome['result']

const RESULTS: { value: OutcomeResult; label: string }[] = [
  { value: 'better', label: 'Better' },
  { value: 'same', label: 'Same' },
  { value: 'worse', label: 'Worse' },
]

interface ToolFeedbackDialogProps {
  usageId: string
  toolName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** "Did <tool> help?" check-in, shown 10 minutes after a coping tool is used. */
export function ToolFeedbackDialog({ usageId, toolName, open, onOpenChange }: ToolFeedbackDialogProps) {
  const recordToolOutcome = useRecoveryStore((s) => s.recordToolOutcome)
  const [result, setResult] = useState<OutcomeResult | null>(null)
  const [notes, setNotes] = useState('')

  // The original also sends cravingChange/moodChange, but has no controls for them, so they were always unset.
  const submit = () => {
    if (!result) return
    recordToolOutcome(usageId, {
      checkedAtISO: new Date().toISOString(),
      result,
      notes: notes.trim() || undefined,
    })
    onOpenChange(false)
    setResult(null)
    setNotes('')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Did {toolName.replace(/-/g, ' ')} help?</DialogTitle>
          <DialogDescription>Your feedback helps us learn what works best for you.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex gap-2">
            {RESULTS.map((option) => (
              <Button
                key={option.value}
                variant={result === option.value ? 'default' : 'outline'}
                onClick={() => setResult(option.value)}
                className="flex-1"
              >
                {option.label}
              </Button>
            ))}
          </div>
          <div className="space-y-2">
            <Label htmlFor="outcome-notes">Notes (optional)</Label>
            <Textarea
              id="outcome-notes"
              placeholder="Any additional thoughts..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={submit} disabled={!result} className="flex-1">
              Submit
            </Button>
            <Button variant="ghost" onClick={() => onOpenChange(false)} className="flex-1">
              Skip
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
