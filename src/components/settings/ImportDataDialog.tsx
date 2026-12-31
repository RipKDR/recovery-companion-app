import { useEffect, useId, useState } from 'react'
import { FileUp } from 'lucide-react'
import { useRecoveryStore, waitForSave } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { connectDrive, hasProtection, listDriveBackups, protectionStatus, readDriveBackup, stopBackups, type DriveBackup } from '@/lib/device-protection'
import { importMedia } from '@/lib/media'
import { Question } from '@/components/home/check-in-kit'
import { cn } from '@/lib/utils'
import { isImportableBackup, readEncryptedBackup, readJSONBackup } from './backup-files'
import { isCreatingSponsorLink } from '@/lib/sponsor-link/publisher'
import { FIELD } from '@/components/ui/field-styles'
import { FieldProblem, FormSheet } from '@/components/ui/form-sheet'

interface ImportDataDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onRecovered?: () => void
}

type Problem = 'passphrase' | 'file' | 'storage' | 'sharing' | null

export function ImportDataDialog({ open, onOpenChange, onRecovered }: ImportDataDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [passphrase, setPassphrase] = useState('')
  const [problem, setProblem] = useState<Problem>(null)
  const [busy, setBusy] = useState(false)
  const [driveAvailable, setDriveAvailable] = useState(false)
  const [driveFiles, setDriveFiles] = useState<DriveBackup[] | null>(null)
  const [driveProblem, setDriveProblem] = useState('')
  const importData = useRecoveryStore((s) => s.importData)
  const sharing = useRecoveryStore((s) => Boolean(s.sponsorLink))
  const { toast } = useToast()
  const fileId = useId()
  const passId = useId()
  const problemId = useId()
  const isEncrypted = Boolean(onRecovered || file?.name.toLowerCase().endsWith('.enc'))

  useEffect(() => {
    if (!open || !hasProtection) return
    let active = true
    void protectionStatus().then(({ driveAvailable }) => {
      if (active) setDriveAvailable(driveAvailable)
    }, () => { if (active) setDriveAvailable(false) })
    return () => { active = false }
  }, [open])

  const selectFile = (next: File | null) => {
    setFile(next)
    setPassphrase('')
    setProblem(null)
    setDriveProblem('')
  }

  const close = (next: boolean) => {
    if (busy) return
    onOpenChange(next)
    if (!next) {
      selectFile(null)
      setDriveFiles(null)
    }
  }

  const browseDrive = async () => {
    selectFile(null)
    setDriveFiles(null)
    setBusy(true)
    try {
      await connectDrive()
      setDriveFiles(await listDriveBackups())
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'CANCELLED') return
      setDriveProblem('Couldn’t reach Google Drive. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  const takeDriveFile = async (entry: DriveBackup) => {
    selectFile(null)
    setBusy(true)
    try {
      selectFile(await readDriveBackup(entry.id, entry.name))
      setDriveFiles(null)
    } catch {
      setDriveProblem('Couldn’t download that backup. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const runImport = async () => {
    if (busy || !file || (isEncrypted && !passphrase)) return
    setBusy(true)
    setProblem(null)
    let data: unknown
    try {
      data = isEncrypted ? await readEncryptedBackup(file, passphrase) : await readJSONBackup(file)
    } catch {
      setBusy(false)
      setProblem(isEncrypted ? 'passphrase' : 'file')
      return
    }
    if (!isImportableBackup(data) || (onRecovered && (
      data.onboardingComplete !== true || !data.profile?.name?.trim() || typeof data.profile.id !== 'string' ||
      !data.profile.id || !data.profile.timezone || !Number.isFinite(Date.parse(data.profile.cleanDate))
    ))) {
      setBusy(false)
      setProblem('file')
      return
    }
    if ((useRecoveryStore.getState().sponsorLink || isCreatingSponsorLink()) && data.stepAnswers) {
      setBusy(false)
      setProblem('sharing')
      return
    }
    try {
      // A restored profile must explicitly choose where its next copy goes.
      if (onRecovered) await stopBackups()
      // First, so no record is ever saved that names a recording or picture that did not arrive.
      if (data.media) await importMedia(data.media)
    } catch {
      setBusy(false)
      setProblem('storage')
      return
    }
    importData(data)
    if (!(await waitForSave())) {
      setBusy(false)
      setProblem('storage')
      return
    }
    setBusy(false)
    if (onRecovered) {
      useRecoveryStore.getState().completeOnboarding()
      onRecovered()
      return
    }
    toast({ title: 'Your data is back', description: 'Anything already on this phone was kept.' })
    close(false)
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={close}
      eyebrow="Your data"
      title="Bring data back"
      description={onRecovered
        ? 'Choose a full encrypted backup and enter its passphrase. Automatic backups stay off until you turn them on in Settings.'
        : 'From an encrypted backup or older export. Existing entries stay; a backup adds missing ones. Saved meetings return, and alerts start off.'}
      submitLabel={busy ? 'Reading…' : 'Bring it back'}
      onSubmit={() => void runImport()}
      submitDisabled={busy || !file || (isEncrypted && !passphrase)}
      submitTestId="button-import-confirm"
      cancelTestId="button-cancel-import"
    >
      <div className="space-y-2.5">
        <Question htmlFor={fileId}>File</Question>
        <input
          id={fileId}
          type="file"
          accept={onRecovered ? '.enc,application/octet-stream' : '.json,.enc,application/json,application/octet-stream'}
          disabled={busy}
          onChange={(event) => {
            selectFile(event.target.files?.[0] ?? null)
            setDriveFiles(null)
            event.target.value = ''
          }}
          className="peer sr-only"
          aria-invalid={problem === 'file'}
          aria-describedby={problem === 'file' ? problemId : undefined}
          data-testid="input-file"
        />
        <label
          htmlFor={fileId}
          className={cn(
            FIELD,
            'flex cursor-pointer items-center gap-3 peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
            !file && 'text-muted-foreground',
          )}
        >
          <FileUp className="h-[1.125rem] w-[1.125rem] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="min-w-0 truncate">{file ? file.name : onRecovered ? 'Choose a .enc file' : 'Choose a .json or .enc file'}</span>
        </label>
        {driveAvailable && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => void browseDrive()}
              disabled={busy}
              className="flex min-h-11 w-full items-center justify-center rounded-xl border border-border px-4 text-[0.9375rem] font-medium transition-colors hover:bg-accent/40 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="button-import-drive"
            >
              Choose from Google Drive
            </button>
            {driveProblem && <FieldProblem id={`${problemId}-drive`}>{driveProblem}</FieldProblem>}
            {driveFiles && driveFiles.length === 0 && (
              <p className="text-sm text-muted-foreground">No encrypted backups are in your Google Drive yet.</p>
            )}
            {driveFiles && driveFiles.length > 0 && (
              <ul className="space-y-1.5">
                {driveFiles.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => void takeDriveFile(entry)}
                      disabled={busy}
                      className="flex min-h-11 w-full flex-wrap items-center justify-between gap-1 rounded-xl border border-border px-4 py-2.5 text-left text-sm transition-colors hover:bg-accent/40 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      data-testid="button-import-drive-file"
                    >
                      <span className="min-w-0 [overflow-wrap:anywhere]">{new Date(entry.modified).toLocaleString()}</span>
                      <span className="min-w-0 truncate text-muted-foreground">{entry.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {sharing && <p className="text-sm">Stop sponsor sharing before restoring step answers. This keeps imported work private.</p>}
        {problem === 'sharing' && <FieldProblem id={problemId}>Nothing imported. Stop sharing first, then try again.</FieldProblem>}
        {problem === 'storage' && <FieldProblem id={problemId}>Not saved. Keep your backup. Check free space and try again.</FieldProblem>}
        {problem === 'file' && (
          <FieldProblem id={problemId}>{onRecovered ? 'Choose a full encrypted backup, not a single step.' : "This isn't a Recovery Companion export or backup."}</FieldProblem>
        )}
      </div>
      {file && isEncrypted && (
        <div className="space-y-2.5">
          <Question htmlFor={passId}>Passphrase</Question>
          <input
            id={passId}
            type="password"
            value={passphrase}
            onChange={(event) => {
              setPassphrase(event.target.value)
              setProblem(null)
            }}
            autoComplete="current-password"
            aria-invalid={problem === 'passphrase'}
            aria-describedby={problem === 'passphrase' ? problemId : undefined}
            className={FIELD}
            data-testid="input-import-passphrase"
          />
          {problem === 'passphrase' && (
            <FieldProblem id={problemId}>That passphrase doesn't open this backup.</FieldProblem>
          )}
        </div>
      )}
    </FormSheet>
  )
}
