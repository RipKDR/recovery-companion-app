import { useId, useState } from 'react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { exportEncrypted } from '@/lib/export'
import { exportMedia } from '@/lib/media'
import { allBooks } from '@/store/step-books'
import { Question } from '@/components/home/check-in-kit'
import { FIELD } from '@/components/ui/field-styles'
import { FieldProblem, FormSheet } from '@/components/ui/form-sheet'

interface EncryptedBackupDialogProps {
  open: boolean
  step?: number
  /** The book the step is in. Absent means the open one. */
  bookId?: string
  onOpenChange: (open: boolean) => void
}

const MIN_LENGTH = 8

export function EncryptedBackupDialog({ open, onOpenChange, step, bookId }: EncryptedBackupDialogProps) {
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
    if (busy || tooShort || !confirmPassphrase || mismatch) {
      setConfirmTouched(true)
      return
    }
    setBusy(true)
    setFailed(false)
    try {
      if (step !== undefined) {
        const state = useRecoveryStore.getState()
        const openBookId = bookId ?? state.openBookId
        const answers = allBooks(state).find((book) => book.id === openBookId)?.answers ?? {}
        const stepAnswers = Object.fromEntries(Object.entries(answers).filter(([, answer]) => answer.stepNumber === step))
        // Named, so a restore puts it back in the book it came from.
        await exportEncrypted({ stepAnswers, openBookId }, passphrase, `step-${step}`)
      } else {
        const data = exportData()
        const media = await exportMedia([
          ...Object.values(data.voiceNotes).map((note) => note.mediaId),
          ...Object.values(data.stepBooks).flatMap((book) => book.cover.pictureId ?? []),
        ])
        await exportEncrypted({ ...data, media }, passphrase)
      }
      setBusy(false)
      toast({ title: 'Encrypted file prepared', description: 'Check where you saved it and keep your passphrase safe.' })
      close(false)
    } catch {
      setBusy(false)
      setFailed(true)
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={close}
      eyebrow="Your data"
      title={step !== undefined ? `Back up step ${step}` : 'Encrypted backup'}
      description={step !== undefined
        ? 'Only this step’s answers go in the file. To restore them, use Bring data back in Settings. Keep your passphrase safe.'
        : 'Includes journal drafts and step answers, not your sponsor link. Only your passphrase opens this file. It can’t be reset.'}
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
          className={FIELD}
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
          className={FIELD}
          data-testid="input-confirm-passphrase"
        />
        {showMismatch && <FieldProblem id={mismatchId}>These don't match yet.</FieldProblem>}
      </div>
      {failed && (
        <FieldProblem id={failedId}>The backup couldn't be saved. Nothing was changed; try again.</FieldProblem>
      )}
    </FormSheet>
  )
}