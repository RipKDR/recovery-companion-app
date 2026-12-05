import { useState } from 'react'
import { TriangleAlert } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { exportEncrypted } from '@/lib/export'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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

interface EncryptedBackupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EncryptedBackupDialog({ open, onOpenChange }: EncryptedBackupDialogProps) {
  const [passphrase, setPassphrase] = useState('')
  const [confirmPassphrase, setConfirmPassphrase] = useState('')
  const exportData = useRecoveryStore((s) => s.exportData)
  const { toast } = useToast()

  const createBackup = async () => {
    if (passphrase !== confirmPassphrase) {
      toast({
        title: 'Passphrases do not match',
        description: 'Please ensure both passphrases are identical.',
        variant: 'destructive',
      })
      return
    }
    if (passphrase.length < 8) {
      toast({ title: 'Passphrase too short', description: 'Please use at least 8 characters.', variant: 'destructive' })
      return
    }
    try {
      await exportEncrypted(exportData(), passphrase)
      toast({ title: 'Encrypted backup created', description: 'Your data has been encrypted and exported.' })
      onOpenChange(false)
      setPassphrase('')
      setConfirmPassphrase('')
    } catch {
      toast({ title: 'Export failed', description: 'Failed to create encrypted backup.', variant: 'destructive' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Encrypted Backup</DialogTitle>
          <DialogDescription>Protect your backup with a passphrase</DialogDescription>
        </DialogHeader>
        <Alert variant="destructive">
          <TriangleAlert className="h-4 w-4" />
          <AlertTitle>Important Warning</AlertTitle>
          <AlertDescription>
            If you lose your passphrase, you will NOT be able to recover this backup. Write it down and store it safely.
          </AlertDescription>
        </Alert>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="passphrase">Passphrase</Label>
            <Input
              id="passphrase"
              type="password"
              value={passphrase}
              onChange={(event) => setPassphrase(event.target.value)}
              placeholder="Enter a strong passphrase"
              data-testid="input-passphrase"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-passphrase">Confirm Passphrase</Label>
            <Input
              id="confirm-passphrase"
              type="password"
              value={confirmPassphrase}
              onChange={(event) => setConfirmPassphrase(event.target.value)}
              placeholder="Re-enter your passphrase"
              data-testid="input-confirm-passphrase"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={createBackup} data-testid="button-create-backup">
            Create Backup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
