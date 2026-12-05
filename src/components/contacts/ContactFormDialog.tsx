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
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

export interface ContactFormState {
  name: string
  phone: string
  email: string
  relationshipType: string
  isEmergencyContact: boolean
  notes: string
}

export const emptyContactForm = (): ContactFormState => ({
  name: '',
  phone: '',
  email: '',
  relationshipType: 'friend',
  isEmergencyContact: false,
  notes: '',
})

interface ContactFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  isEditing: boolean
  form: ContactFormState
  onFormChange: (form: ContactFormState) => void
  onCancel: () => void
  onSave: () => void
}

export function ContactFormDialog({
  open,
  onOpenChange,
  isEditing,
  form,
  onFormChange,
  onCancel,
  onSave,
}: ContactFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Contact' : 'Add Contact'}</DialogTitle>
          <DialogDescription>
            {isEditing ? 'Update contact information' : 'Add someone from your support network'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(event) => onFormChange({ ...form, name: event.target.value })}
              placeholder="Enter name"
              data-testid="input-contact-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="relationship">Relationship</Label>
            <Select value={form.relationshipType} onValueChange={(value) => onFormChange({ ...form, relationshipType: value })}>
              <SelectTrigger id="relationship" data-testid="select-relationship-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sponsor">Sponsor</SelectItem>
                <SelectItem value="sponsee">Sponsee</SelectItem>
                <SelectItem value="friend">Friend</SelectItem>
                <SelectItem value="home-group">Home Group</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input
              id="phone"
              type="tel"
              value={form.phone}
              onChange={(event) => onFormChange({ ...form, phone: event.target.value })}
              placeholder="+1 (555) 123-4567"
              data-testid="input-contact-phone"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(event) => onFormChange({ ...form, email: event.target.value })}
              placeholder="email@example.com"
              data-testid="input-contact-email"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={form.notes}
              onChange={(event) => onFormChange({ ...form, notes: event.target.value })}
              placeholder="Additional information..."
              rows={3}
              data-testid="textarea-contact-notes"
            />
          </div>
          <div className="flex items-center justify-between p-3 bg-muted rounded-md">
            <Label htmlFor="emergency" className="cursor-pointer">
              Mark as Emergency Contact
            </Label>
            <Switch
              id="emergency"
              checked={form.isEmergencyContact}
              onCheckedChange={(checked) => onFormChange({ ...form, isEmergencyContact: checked })}
              data-testid="switch-emergency-contact"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} data-testid="button-cancel-contact">
            Cancel
          </Button>
          <Button onClick={onSave} data-testid="button-save-contact">
            {isEditing ? 'Update' : 'Add'} Contact
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
