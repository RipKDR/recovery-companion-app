import { useRef, useState } from 'react'
import { Download, Lock, Trash2, Upload } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { exportToJSON } from '@/lib/export'
import { ConfirmSheet } from '@/components/ui/confirm-sheet'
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
    <Section card id="settings-shared-phone" label="On a shared phone" testId="tab-privacy">
      <SwitchRow
        id="discreet-mode"
        label="Discreet mode"
        description="Plain shapes instead of keytags. Home uses neutral words, leaves out meeting names, and keeps noticed notes closed until you tap Show."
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
  const [isResetOpen, setIsResetOpen] = useState(false)
  const [status, setStatus] = useState('')
  const wipedRef = useRef(false)

  const exportJSON = () => {
    exportToJSON(exportData())
    setStatus('Export saved as a JSON file. Anyone with it can read it, so keep it somewhere private.')
  }

  return (
    <Section card id="settings-data" label="Your data" testId="settings-data">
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

      <p className={status ? 'py-2.5 text-sm text-muted-foreground' : 'sr-only'} role="status" data-testid="text-settings-data-status">
        {status}
      </p>

      {/* New in the rebuild: the original Settings had no way to reset data. */}
      <RowButton
        onClick={() => setIsResetOpen(true)}
        aria-haspopup="dialog"
        leading={
          <RowGlyph>
            <Trash2 className={`${GLYPH} text-destructive`} strokeWidth={1.75} aria-hidden="true" />
          </RowGlyph>
        }
        title={<span className="text-destructive">Delete everything</span>}
        detail="Your profile, journal, step work, meetings and settings"
        testId="button-reset-data"
      />
      <ConfirmSheet
        open={isResetOpen}
        onOpenChange={setIsResetOpen}
        title="Delete everything on this phone?"
        description="Your profile, journal, step work, meetings and settings go, and can't be brought back. Make an encrypted backup first if you might want them."
        confirmLabel="Delete everything"
        cancelLabel="Keep my data"
        onConfirm={() => {
          // The app starts again at Getting started once the data is gone; that screen is the confirmation.
          wipedRef.current = true
          setIsResetOpen(false)
          clearAllData()
        }}
        onCloseAutoFocus={(event) => {
          if (wipedRef.current) event.preventDefault()
        }}
        testId="sheet-reset-data"
        confirmTestId="button-reset-confirm"
        cancelTestId="button-reset-cancel"
      />

      <EncryptedBackupDialog open={isBackupOpen} onOpenChange={setIsBackupOpen} />
      <ImportDataDialog open={isImportOpen} onOpenChange={setIsImportOpen} />
    </Section>
  )
}
