import { useId, useState } from 'react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { exportEncrypted } from '@/lib/export'
import { Question } from '@/components/home/check-in-kit'
import { SETTINGS_FIELD } from './settings-styles'
import { FieldProblem, SettingsSheet } from './SettingsSheet'

interface EncryptedBackupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const MIN_LENGTH = 8

export function EncryptedBackupDialog({ open, onOpenChange }: EncryptedBackupDialogProps) {
  const [passphrase, setPassphrase] = useState('')
  const [confirmPassphrase, setConfirmPassphrase] = useState('')
  // Mismatch shows once the second field has been left, not on every keystroke while it's typed.
  const [confirmTouched, setConfirmTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const exportData = useRecoveryStore((s) => s.exportData)
  const { toast } = useToast()
  const passId = useId()
  const confirmId = useId()
  const hintId = useId()
  const mismatchId = useId()
  const failedId = useId()

  const tooShort = passphrase.length < MIN_LENGTH
  const mismatch = confirmPassphrase.length > 0 && confirmPassphrase !== passphrase
  const showMismatch = mismatch && confirmTouched

  const close = (next: boolean) => {
    if (busy) return
    onOpenChange(next)
    if (!next) {
      setPassphrase('')
      setConfirmPassphrase('')
      setConfirmTouched(false)
      setFailed(false)
    }
  }

  const createBackup = async () => {
    if (tooShort || mismatch) {
      setConfirmTouched(true)
      return
    }
    setBusy(true)
    setFailed(false)
    try {
      await exportEncrypted(exportData(), passphrase)
      setBusy(false)
      toast({ title: 'Backup saved', description: 'Keep the passphrase somewhere safe.' })
      close(false)
    } catch {
      setBusy(false)
      setFailed(true)
    }
  }

  return (
    <SettingsSheet
      open={open}
      onOpenChange={close}
      eyebrow="Your data"
      title="Encrypted backup"
      description="A file of everything in the app that only your passphrase opens. There's no way to reset the passphrase, so write it down."
      submitLabel={busy ? 'Encrypting…' : 'Save backup'}
      onSubmit={() => void createBackup()}
      submitDisabled={busy || tooShort || !confirmPassphrase}
      submitTestId="button-create-backup"
      cancelTestId="button-cancel-backup"
    >
      <div className="space-y-2.5">
        <Question htmlFor={passId}>Passphrase</Question>
        <input
          id={passId}
          type="password"
          value={passphrase}
          onChange={(event) => setPassphrase(event.target.value)}
          autoComplete="new-password"
          aria-describedby={hintId}
          className={SETTINGS_FIELD}
          data-testid="input-passphrase"
        />
        <p id={hintId} className="text-sm text-muted-foreground">
          {passphrase.length > 0 && tooShort
            ? `${MIN_LENGTH - passphrase.length} more ${MIN_LENGTH - passphrase.length === 1 ? 'character' : 'characters'}`
            : `At least ${MIN_LENGTH} characters. A short sentence is easier to remember.`}
        </p>
      </div>
      <div className="space-y-2.5">
        <Question htmlFor={confirmId}>Type it again</Question>
        <input
          id={confirmId}
          type="password"
          value={confirmPassphrase}
          onChange={(event) => setConfirmPassphrase(event.target.value)}
          onBlur={() => setConfirmTouched(true)}
          autoComplete="new-password"
          aria-invalid={showMismatch}
          aria-describedby={showMismatch ? mismatchId : undefined}
          className={SETTINGS_FIELD}
          data-testid="input-confirm-passphrase"
        />
        {showMismatch && <FieldProblem id={mismatchId}>These don't match yet.</FieldProblem>}
      </div>
      {failed && (
        <FieldProblem id={failedId}>The backup couldn't be saved. Nothing was changed; try again.</FieldProblem>
      )}
    </SettingsSheet>
  )
}
