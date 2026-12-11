import { useState } from 'react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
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
import {
  buildCleanDateISO,
  cleanDateInputValue,
  cleanTimeInputValue,
  detectTimezone,
  getTodayDateKey,
} from '@/lib/time'

interface EditProfileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** New in the rebuild: the original "Edit Profile" button did nothing. */
export function EditProfileDialog({ open, onOpenChange }: EditProfileDialogProps) {
  const profile = useRecoveryStore((s) => s.profile)
  const updateProfile = useRecoveryStore((s) => s.updateProfile)
  const { toast } = useToast()
  const timezone = profile?.timezone || detectTimezone()
  const [todayKey] = useState(() => getTodayDateKey(timezone))
  // The parent remounts this dialog (via key) each time it opens, so the fields start from the current profile.
  const [name, setName] = useState(profile?.name ?? '')
  const [cleanDate, setCleanDate] = useState(() => cleanDateInputValue(profile?.cleanDate, timezone))

  const save = () => {
    if (!name.trim() || !cleanDate) {
      toast({ title: 'Missing fields', description: 'Please enter your name and clean date', variant: 'destructive' })
      return
    }
    const nextCleanDate = buildCleanDateISO(
      cleanDate,
      cleanTimeInputValue(profile?.cleanDate, timezone),
      timezone,
    )
    if (!nextCleanDate) {
      toast({
        title: 'Invalid clean date',
        description: 'Please enter a valid date on or before today.',
        variant: 'destructive',
      })
      return
    }
    updateProfile({ name: name.trim(), cleanDate: nextCleanDate })
    toast({ title: 'Profile updated', description: 'Your profile has been saved.' })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
          <DialogDescription>Update your name and clean date</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="profile-name">Name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              data-testid="input-profile-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-clean-date">Clean Date</Label>
            <Input
              id="profile-clean-date"
              type="date"
              value={cleanDate}
              min="1900-01-01"
              max={todayKey}
              onChange={(event) => setCleanDate(event.target.value)}
              data-testid="input-profile-clean-date"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={save} data-testid="button-save-profile">
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
