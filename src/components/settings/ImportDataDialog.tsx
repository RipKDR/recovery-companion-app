import { useId, useState } from 'react'
import { FileUp } from 'lucide-react'
import { useRecoveryStore, waitForSave } from '@/store'
import { useToast } from '@/hooks/use-toast'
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
}

type Problem = 'passphrase' | 'file' | 'storage' | 'sharing' | null

export function ImportDataDialog({ open, onOpenChange }: ImportDataDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [passphrase, setPassphrase] = useState('')
  const [problem, setProblem] = useState<Problem>(null)
  const [busy, setBusy] = useState(false)
  const importData = useRecoveryStore((s) => s.importData)
  const sharing = useRecoveryStore((s) => Boolean(s.sponsorLink))
  const { toast } = useToast()
  const fileId = useId()
  const passId = useId()
  const problemId = useId()
  const isEncrypted = file?.name.endsWith('.enc') ?? false

  const close = (next: boolean) => {
    if (busy) return
    onOpenChange(next)
    if (!next) {
      setFile(null)
      setPassphrase('')
      setProblem(null)
    }
  }

  const runImport = async () => {
    if (!file || (isEncrypted && !passphrase)) return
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
    if (!isImportableBackup(data)) {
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
    toast({ title: 'Your data is back', description: 'Anything already on this phone was kept.' })
    close(false)
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={close}
      eyebrow="Your data"
      title="Bring data back"
      description="From an encrypted backup or older export. Existing entries stay; a backup adds missing ones. Saved meetings return, and alerts start off."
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
          accept=".json,.enc,application/json"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null)
            setProblem(null)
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
          <span className="min-w-0 truncate">{file ? file.name : 'Choose a .json or .enc file'}</span>
        </label>
        {sharing && <p className="text-sm">Stop sponsor sharing before restoring step answers. This keeps imported work private.</p>}
        {problem === 'sharing' && <FieldProblem id={problemId}>Nothing imported. Stop sharing first, then try again.</FieldProblem>}
        {problem === 'storage' && <FieldProblem id={problemId}>Not saved. Keep your backup. Check free space and try again.</FieldProblem>}
        {problem === 'file' && (
          <FieldProblem id={problemId}>This isn't a Recovery Companion export or backup.</FieldProblem>
        )}
      </div>
      {isEncrypted && (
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
