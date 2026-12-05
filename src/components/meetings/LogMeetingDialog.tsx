import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

export interface LogMeetingForm {
  name: string
  type: string
  location: string
  date: string
  notes: string
}

export function emptyLogMeetingForm(): LogMeetingForm {
  return { name: '', type: 'NA', location: '', date: new Date().toISOString().split('T')[0], notes: '' }
}

interface LogMeetingDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  form: LogMeetingForm
  onFormChange: (form: LogMeetingForm) => void
  onSave: () => void
}

function RequiredMark() {
  return <span className="text-destructive">*</span>
}

export function LogMeetingDialog({ open, onOpenChange, form, onFormChange, onSave }: LogMeetingDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log Meeting Attendance</DialogTitle>
          <DialogDescription>Record the meeting you attended</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">
              Meeting Name <RequiredMark />
            </Label>
            <Input
              id="name"
              value={form.name}
              onChange={(event) => onFormChange({ ...form, name: event.target.value })}
              placeholder="Monday Night Step Study"
              data-testid="input-meeting-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="type">Fellowship Type</Label>
            <Select value={form.type} onValueChange={(type) => onFormChange({ ...form, type })}>
              <SelectTrigger id="type" data-testid="select-meeting-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NA">NA - Narcotics Anonymous</SelectItem>
                <SelectItem value="AA">AA - Alcoholics Anonymous</SelectItem>
                <SelectItem value="CA">CA - Cocaine Anonymous</SelectItem>
                <SelectItem value="SMART">SMART Recovery</SelectItem>
                <SelectItem value="Other">Other Fellowship</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="location">
              Location <RequiredMark />
            </Label>
            <Input
              id="location"
              value={form.location}
              onChange={(event) => onFormChange({ ...form, location: event.target.value })}
              placeholder="Community Center, Main St"
              data-testid="input-meeting-location"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="date">
              Date <RequiredMark />
            </Label>
            <Input
              id="date"
              type="date"
              value={form.date}
              onChange={(event) => onFormChange({ ...form, date: event.target.value })}
              data-testid="input-meeting-date"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={form.notes}
              onChange={(event) => onFormChange({ ...form, notes: event.target.value })}
              placeholder="Speaker topic, key takeaways, etc."
              className="min-h-20"
              data-testid="textarea-meeting-notes"
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel-meeting">
            Cancel
          </Button>
          <Button onClick={onSave} data-testid="button-save-meeting">
            Save Meeting
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
