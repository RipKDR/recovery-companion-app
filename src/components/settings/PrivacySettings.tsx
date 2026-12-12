import { useState } from 'react'
import { Download, Lock, Trash2, Upload } from 'lucide-react'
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
import { buttonVariants } from '@/components/ui/button'
import { RowButton, RowGlyph, Section } from '@/components/ui/section'
import { EncryptedBackupDialog } from './EncryptedBackupDialog'
import { ImportDataDialog } from './ImportDataDialog'
import { SwitchRow } from './SettingRow'

const GLYPH = 'h-[1.125rem] w-[1.125rem]'

/** For a phone someone else might pick up or look over. */
export function DiscreetSection() {
  const discreetMode = useRecoveryStore((s) => s.settings.discreetMode)
  const updateSettings = useRecoveryStore((s) => s.updateSettings)

  return (
    <Section id="settings-shared-phone" label="On a shared phone" testId="tab-privacy">
      <SwitchRow
        id="discreet-mode"
        label="Discreet mode"
        description="Plain shapes instead of keytags, and neutral words under them on Home."
        checked={discreetMode}
        onCheckedChange={(checked) => updateSettings({ discreetMode: checked })}
        testId="switch-discreet-mode"
      />
    </Section>
  )
}

/** Taking the member's data out, bringing it back, and wiping it. */
export function DataSection() {
  const exportData = useRecoveryStore((s) => s.exportData)
  const cloudSync = useRecoveryStore((s) => s.settings.cloudSync)
  const clearAllData = useRecoveryStore((s) => s.clearAllData)
  const [isBackupOpen, setIsBackupOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const { toast } = useToast()

  const exportJSON = () => {
    exportToJSON(exportData())
    toast({ title: 'Export saved', description: 'A copy of everything, as a JSON file.' })
  }

  return (
    <Section id="settings-data" label="Your data" testId="settings-data">
      <RowButton
        onClick={() => setIsBackupOpen(true)}
        leading={
          <RowGlyph>
            <Lock className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
          </RowGlyph>
        }
        title="Encrypted backup"
        detail="A file only your passphrase opens"
        testId="button-backup"
      />
      <RowButton
        onClick={exportJSON}
        leading={
          <RowGlyph>
            <Download className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
          </RowGlyph>
        }
        title="Export everything"
        detail="A plain JSON file. Anyone with it can read it."
        testId="button-export"
      />
      <RowButton
        onClick={() => setIsImportOpen(true)}
        leading={
          <RowGlyph>
            <Upload className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
          </RowGlyph>
        }
        title="Bring data back"
        detail="From an export or a backup"
        testId="button-import"
      />
      <SwitchRow
        id="cloud-sync"
        label="Sync across devices"
        description="Not available yet"
        checked={cloudSync}
        disabled
        testId="switch-cloud-sync"
      />

      {/* New in the rebuild: the original Settings had no way to reset data. */}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <RowButton
            leading={
              <RowGlyph>
                <Trash2 className={`${GLYPH} text-destructive`} strokeWidth={1.75} aria-hidden="true" />
              </RowGlyph>
            }
            title={<span className="text-destructive">Delete everything</span>}
            detail="Your profile, journal, step work, meetings and settings"
            className="mt-1"
            testId="button-reset-data"
          />
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete everything on this phone?</AlertDialogTitle>
            <AlertDialogDescription>
              Your profile, journal, step work, meetings and settings go, and can't be brought back. Make an encrypted
              backup first if you might want them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my data</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: 'destructive' })}
              onClick={() => {
                clearAllData()
                toast({ title: 'Everything deleted', description: 'Your data has been removed from this phone.' })
              }}
              data-testid="button-reset-confirm"
            >
              Delete everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <EncryptedBackupDialog open={isBackupOpen} onOpenChange={setIsBackupOpen} />
      <ImportDataDialog open={isImportOpen} onOpenChange={setIsImportOpen} />
    </Section>
  )
}
