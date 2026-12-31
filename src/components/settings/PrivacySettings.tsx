import { useRef, useState } from 'react'
import { Lock, Trash2, Upload } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { withdrawAIConsent } from '@/components/ai-sponsor/consent'
import { ConfirmSheet } from '@/components/ui/confirm-sheet'
import { RowButton, RowGlyph, Section } from '@/components/ui/section'
import { toast } from '@/hooks/use-toast'
import { closeMailboxesBeforeWipe } from '@/lib/voice-link/client'
import { stopBackups } from '@/lib/device-protection'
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
        description="When on, your personal Home, Talk card and share code are hidden. Tap to see saved numbers in Talk. Other screens stay unlocked."
        checked={discreetMode}
        onCheckedChange={(checked) => updateSettings({ discreetMode: checked })}
        testId="switch-discreet-mode"
      />
    </Section>
  )
}

/** Taking the member's data out, bringing it back, and wiping it. */
export function DataSection() {
  const sharing = useRecoveryStore((s) => Boolean(s.sponsorLink))
  const voiceSharing = useRecoveryStore((s) => Object.keys(s.voiceLinks).length > 0)
  const clearAllData = useRecoveryStore((s) => s.clearAllData)
  const [wiping, setWiping] = useState(false)
  const [isBackupOpen, setIsBackupOpen] = useState(false)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [isResetOpen, setIsResetOpen] = useState(false)
  const wipedRef = useRef(false)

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
        onClick={() => setIsImportOpen(true)}
        leading={
          <RowGlyph>
            <Upload className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
          </RowGlyph>
        }
        title="Bring data back"
        detail="From a saved file. Changes don’t sync between devices."
        testId="button-import"
      />
      {/* New in the rebuild: the original Settings had no way to reset data. */}
      <RowButton
        onClick={() => setIsResetOpen(true)}
        aria-haspopup="dialog"
        leading={
          <RowGlyph>
            <Trash2 className={`${GLYPH} text-destructive-text`} strokeWidth={1.75} aria-hidden="true" />
          </RowGlyph>
        }
        title={<span className="text-destructive-text delete-contrast">Delete member data</span>}
        detail="Your profile, journal, step work, meetings and settings"
        testId="button-reset-data"
      />
      <ConfirmSheet
        open={isResetOpen}
        onOpenChange={setIsResetOpen}
        title="Delete member data on this device?"
        description={sharing
          ? 'Your sharing link may stay accessible if deletion fails. Stop sharing from Sponsor link first to confirm it. Deleting here also removes the key you need to stop sharing.'
          : voiceSharing
            ? 'We’ll try to turn off your voice links first. If that cannot be confirmed, you’ll be told. Your profile, journal, step work, meetings and settings cannot be brought back without a backup.'
            : 'Your profile, journal, step work, meetings and settings cannot be brought back without a backup. Separate sponsor notes and exported files are not removed.'}
        confirmLabel="Delete member data"
        cancelLabel="Keep my data"
        busy={wiping}
        busyLabel="Turning voice links off…"
        onConfirm={() => {
          if (wiping) return
          setWiping(true)
          void (async () => {
            try {
              await stopBackups()
            } catch {
              setWiping(false)
              toast({ title: 'Couldn’t stop automatic backups', description: 'Nothing was deleted. Try again from Settings.', variant: 'destructive' })
              return
            }
            const closed = await closeMailboxesBeforeWipe(Object.values(useRecoveryStore.getState().voiceLinks))
            // The app starts again at Getting started once the data is gone; that screen is the confirmation.
            wipedRef.current = true
            setIsResetOpen(false)
            withdrawAIConsent()
            try {
              sessionStorage.removeItem('copilot_initial_message')
              sessionStorage.removeItem('ai-share-draft')
            } catch { /* Session storage may already be unavailable. */ }
            clearAllData()
            if (!closed) {
              toast({
                title: 'Member data deleted',
                description: <span data-testid="voice-wipe-warning">A voice link could not be turned off. It may keep accepting recordings that nobody can open. Recordings left there are removed after 30 days when the service next tidies up.</span>,
                variant: 'destructive',
                duration: 60_000,
              })
            }
          })()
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