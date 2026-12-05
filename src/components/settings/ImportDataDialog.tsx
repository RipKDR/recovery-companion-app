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
import { isImportableBackup, readEncryptedBackup, readJSONBackup } from './backup-files'

interface ImportDataDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ImportDataDialog({ open, onOpenChange }: ImportDataDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [isEncrypted, setIsEncrypted] = useState(false)
  const [passphrase, setPassphrase] = useState('')
  const importData = useRecoveryStore((s) => s.importData)
  const { toast } = useToast()

  const runImport = async () => {
    if (!file) return
    try {
      let data: unknown
      if (isEncrypted) {
        if (!passphrase) {
          toast({
            title: 'Passphrase required',
            description: 'Please enter the passphrase for this backup.',
            variant: 'destructive',
          })
          return
        }
        data = await readEncryptedBackup(file, passphrase)
      } else {
        data = await readJSONBackup(file)
      }
      if (!isImportableBackup(data)) throw new Error('Invalid data format')
      importData(data)
      toast({ title: 'Import successful', description: 'Your data has been imported and merged.' })
      onOpenChange(false)
      setFile(null)
      setPassphrase('')
      setIsEncrypted(false)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to import data.'
      toast({ title: 'Import failed', description: message, variant: 'destructive' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Import Data</DialogTitle>
          <DialogDescription>Upload a backup file to restore your data</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="import-file">Select File</Label>
            <Input
              id="import-file"
              type="file"
              accept=".json,.enc"
              onChange={(event) => {
                const selected = event.target.files?.[0]
                if (selected) {
                  setFile(selected)
                  setIsEncrypted(selected.name.endsWith('.enc'))
                }
              }}
              data-testid="input-file"
            />
          </div>
          {isEncrypted && (
            <div className="space-y-2">
              <Label htmlFor="import-passphrase">Passphrase</Label>
              <Input
                id="import-passphrase"
                type="password"
                value={passphrase}
                onChange={(event) => setPassphrase(event.target.value)}
                placeholder="Enter backup passphrase"
                data-testid="input-import-passphrase"
              />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={runImport} disabled={!file} data-testid="button-import-confirm">
            Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
