import { useState } from 'react'
import { Download, EyeOff, FileText, Lock, Trash2, Upload } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { exportToJSON } from '@/lib/export'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EncryptedBackupDialog } from './EncryptedBackupDialog'
import { ImportDataDialog } from './ImportDataDialog'
import { SwitchRow } from './SettingRow'

export function PrivacyTab() {
  const exportData = useRecoveryStore((s) => s.exportData)
  const cloudSync = useRecoveryStore((s) => s.settings.cloudSync)
  const discreetMode = useRecoveryStore((s) => s.settings.discreetMode)
  const updateSettings = useRecoveryStore((s) => s.updateSettings)
  const clearAllData = useRecoveryStore((s) => s.clearAllData)
  const [isBackupOpen, setIsBackupOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const { toast } = useToast()

  const exportJSON = () => {
    exportToJSON(exportData())
    toast({ title: 'Export successful', description: 'Your data has been exported as JSON.' })
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <EyeOff className="h-5 w-5 text-primary" />
            <CardTitle>On a shared phone</CardTitle>
          </div>
          <CardDescription>For a phone someone else might pick up or look over</CardDescription>
        </CardHeader>
        <CardContent>
          <SwitchRow
            id="discreet-mode"
            label="Discreet mode"
            description="Plain shapes instead of keytags, and neutral words under them on Home."
            checked={discreetMode}
            onCheckedChange={(checked) => updateSettings({ discreetMode: checked })}
            testId="switch-discreet-mode"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-primary" />
            <CardTitle>Data Management</CardTitle>
          </div>
          <CardDescription>Export, import, and backup your data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button variant="outline" className="w-full justify-start gap-3" onClick={exportJSON} data-testid="button-export">
            <Download className="h-4 w-4" />
            Export Data (JSON)
          </Button>
          <Button
            variant="outline"
            className="w-full justify-start gap-3"
            onClick={() => setIsImportOpen(true)}
            data-testid="button-import"
          >
            <Upload className="h-4 w-4" />
            Import Data
          </Button>
          <Button
            variant="outline"
            className="w-full justify-start gap-3"
            onClick={() => setIsBackupOpen(true)}
            data-testid="button-backup"
          >
            <Lock className="h-4 w-4" />
            Create Encrypted Backup
          </Button>
          {/* New in the rebuild: the original Settings had no way to reset data. */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start gap-3 text-destructive"
                data-testid="button-reset-data"
              >
                <Trash2 className="h-4 w-4" />
                Reset All Data
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset all data?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently deletes everything stored on this device: your profile, journal, step work, meetings
                  and settings. Export a backup first if you want to keep it. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className={buttonVariants({ variant: 'destructive' })}
                  onClick={() => {
                    clearAllData()
                    toast({ title: 'Data reset', description: 'All your data has been deleted from this device.' })
                  }}
                  data-testid="button-reset-confirm"
                >
                  Delete Everything
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>

      <Card className="border-muted">
        <CardHeader>
          <CardTitle>Cloud Sync (Beta)</CardTitle>
          <CardDescription>Sync your data across devices (feature coming soon)</CardDescription>
        </CardHeader>
        <CardContent>
          <SwitchRow id="cloud-sync" label="Enable Cloud Sync" checked={cloudSync} disabled testId="switch-cloud-sync" />
        </CardContent>
      </Card>

      <div className="text-center text-sm text-muted-foreground pt-4">
        <p>Recovery Companion v1.0.0</p>
        <p className="mt-1">Privacy-first • Offline-capable • Open source</p>
      </div>

      <EncryptedBackupDialog open={isBackupOpen} onOpenChange={setIsBackupOpen} />
      <ImportDataDialog open={isImportOpen} onOpenChange={setIsImportOpen} />
    </>
  )
}
