import { useId, useState } from 'react'
import { FileUp } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Question } from '@/components/home/check-in-kit'
import { cn } from '@/lib/utils'
import { isImportableBackup, readEncryptedBackup, readJSONBackup } from './backup-files'
import { SETTINGS_FIELD } from './settings-styles'
import { FieldProblem, SettingsSheet } from './SettingsSheet'

interface ImportDataDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type Problem = 'passphrase' | 'file' | null

export function ImportDataDialog({ open, onOpenChange }: ImportDataDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [passphrase, setPassphrase] = useState('')
  const [problem, setProblem] = useState<Problem>(null)
  const [busy, setBusy] = useState(false)
  const importData = useRecoveryStore((s) => s.importData)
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
    importData(data)
    setBusy(false)
    toast({ title: 'Your data is back', description: 'Anything already on this phone was kept.' })
    close(false)
  }

  return (
    <SettingsSheet
      open={open}
      onOpenChange={close}
      eyebrow="Your data"
      title="Bring data back"
      description="From an export or an encrypted backup. Anything already on this phone stays; where both have the same entry, the newer one wins."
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
            SETTINGS_FIELD,
            'flex cursor-pointer items-center gap-3 peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
            !file && 'text-muted-foreground',
          )}
        >
          <FileUp className="h-[1.125rem] w-[1.125rem] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="min-w-0 truncate">{file ? file.name : 'Choose a .json or .enc file'}</span>
        </label>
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
            className={SETTINGS_FIELD}
            data-testid="input-import-passphrase"
          />
          {problem === 'passphrase' && (
            <FieldProblem id={problemId}>That passphrase doesn't open this backup.</FieldProblem>
          )}
        </div>
      )}
    </SettingsSheet>
  )
}
