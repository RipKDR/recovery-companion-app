import { useId, useRef, useState } from 'react'
import { format } from 'date-fns'
import { ChevronDown } from 'lucide-react'
import { NoteField } from './NoteField'
import type { SponsorNotes } from '@/lib/sponsor-link/format'
import {
  LABEL,
  PILL,
  TEXT_LINK,
  questionNoteEntries,
  stepNoteKey,
  unknownKeys,
  type AnswerMap,
  type SetNote,
  type SponsorStep,
} from './shared'

const SELECT =
  'h-11 rounded-full border-0 bg-foreground/[0.06] pl-4 pr-9 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'

function notesAsText(step: SponsorStep, notes: SponsorNotes, count: number, answers: AnswerMap): string {
  const lines = [`Sponsor notes, Step ${step.number} (${count} ${count === 1 ? 'note' : 'notes'})`]
  const stepNote = notes[stepNoteKey(step.number)]
  if (stepNote) lines.push('', 'Whole step:', stepNote.text)
  questionNoteEntries(step, notes).forEach(({ question, index, key, round }) => {
    const prompt = notes[key]?.questionText ?? answers.get(key)?.questionText ?? question.prompt
    lines.push('', `Q${index + 1}. ${prompt}${round > 1 ? ` (Round ${round})` : ''}`, notes[key]?.text ?? '')
  })
  for (const key of unknownKeys(step, Object.keys(notes))) lines.push('', notes[key]?.questionText ?? key, notes[key]?.text ?? '')
  return lines.join('\n')
}

const MIN_PASSPHRASE = 8
const INPUT =
  'mt-1 block h-11 w-full rounded-full border-0 bg-foreground/[0.06] px-4 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'
const BACKUP_SAVED = 'Backup file saved. Keep it and your passphrase somewhere safe.'
const BACKUP_FAILED = "Couldn't make the backup file. Try again."

/** 'plain': an unprotected file, not yet confirmed. 'locked': the passphrase didn't open it. */
export type RestoreResult = 'restored' | 'plain' | 'locked' | 'invalid'

const RESTORE_TEXT: Record<RestoreResult, string> = {
  restored: 'Notes restored.',
  plain: 'This older file has no passphrase, so anyone who has it can read it.',
  locked: "Couldn't open that file. Type its passphrase, then choose it again.",
  invalid: "That file isn't a notes backup.",
}

function Passphrase({
  value,
  onChange,
  testId,
}: {
  value: string
  onChange: (value: string) => void
  testId: string
}) {
  return (
    <label className="block text-sm font-medium text-muted-foreground">
      Backup passphrase ({MIN_PASSPHRASE} characters or more)
      <input
        type="password"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={INPUT}
        data-testid={testId}
      />
    </label>
  )
}

/** Notes saved before they were kept per link. They can be saved to a file but are not shown here. */
export function OlderNotes({ onSave }: { onSave: (passphrase: string) => Promise<void> }) {
  const [passphrase, setPassphrase] = useState('')
  const [status, setStatus] = useState('')
  return (
    <section aria-label="Older notes" className="space-y-3 border-t border-border/80 pt-4">
      <p className="text-[0.9375rem] text-foreground">
        Notes from before this update aren't tied to one person, so they are hidden. Save them to a locked file. Restore
        it only under the person they are about.
      </p>
      <Passphrase value={passphrase} onChange={setPassphrase} testId="input-sponsor-older-passphrase" />
      <button
        type="button"
        className={PILL}
        disabled={passphrase.length < MIN_PASSPHRASE}
        onClick={() => {
          void onSave(passphrase).then(
            () => {
              setPassphrase('')
              setStatus(BACKUP_SAVED)
            },
            () => setStatus(BACKUP_FAILED),
          )
        }}
        data-testid="button-sponsor-older-backup"
      >
        Save older notes
      </button>
      <p className="min-h-5 text-sm text-muted-foreground" role="status">
        {status}
      </p>
    </section>
  )
}

function Answer({ text }: { text: string | undefined }) {
  const [expanded, setExpanded] = useState(false)
  if (!text) return <p className="text-sm text-muted-foreground">Not answered yet</p>
  return (
    <div>
      <p
        className={
          expanded
            ? 'whitespace-pre-wrap text-[0.9375rem] leading-relaxed text-foreground'
            : 'line-clamp-3 whitespace-pre-wrap text-[0.9375rem] leading-relaxed text-foreground'
        }
      >
        {text}
      </p>
      {/* A length guess, not a measured overflow: short answers never clamp. */}
      {text.length > 160 && (
        <button
          type="button"
          className={TEXT_LINK}
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded ? 'Show less' : 'Show all'}
        </button>
      )}
    </div>
  )
}

/** The sponsor's notes, a step at a time, with their answers beside them; and the backup that keeps them. */
export function NotesReview({
  steps,
  answers,
  notes,
  setNote,
  defaultStep,
  lastBackupISO,
  onBackup,
  onRestore,
  answersShown,
}: {
  steps: SponsorStep[]
  answers: AnswerMap
  notes: SponsorNotes
  setNote: SetNote
  defaultStep: number
  lastBackupISO: string | undefined
  onBackup: (passphrase: string) => Promise<void>
  /** Merges a backup file's notes in. An unprotected file is merged only when allowPlain is set. */
  onRestore: (file: File, passphrase: string, allowPlain: boolean) => Promise<RestoreResult>
  /** False when no copy of the step work is on this phone: then a missing answer means unknown, not unanswered. */
  answersShown: boolean
}) {
  const pickerId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [picked, setPicked] = useState<number | undefined>()
  const [fileStatus, setFileStatus] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [busy, setBusy] = useState(false)
  const [plainFile, setPlainFile] = useState<File | undefined>()
  const step = steps.find((candidate) => candidate.number === (picked ?? defaultStep)) ?? steps[0]

  const allNotes = Object.values(notes)
  const newest = allNotes.reduce((latest, note) => (note.updatedAtISO > latest ? note.updatedAtISO : latest), '')
  const backupDue = allNotes.length > 0 && (!lastBackupISO || newest > lastBackupISO)
  const lastBackup = lastBackupISO ? format(new Date(lastBackupISO), 'd MMM yyyy, h:mm a') : 'never'

  const prefix = step ? `${step.number}:` : ''
  const count = step ? Object.keys(notes).filter((key) => key.startsWith(prefix)).length : 0
  const noted = step ? questionNoteEntries(step, notes) : []
  const others = step ? unknownKeys(step, Object.keys(notes)) : []

  const copy = async () => {
    if (!step) return
    try {
      await navigator.clipboard.writeText(notesAsText(step, notes, count, answers))
      setCopyStatus(`Step ${step.number} notes copied.`)
    } catch {
      setCopyStatus("Couldn't copy the notes. Select and copy them by hand.")
    }
  }

  const backUp = async () => {
    setBusy(true)
    setFileStatus('')
    try {
      await onBackup(passphrase)
      setPassphrase('')
      setFileStatus(BACKUP_SAVED)
    } catch {
      setFileStatus(BACKUP_FAILED)
    } finally {
      setBusy(false)
    }
  }

  const restore = async (file: File, allowPlain: boolean) => {
    setBusy(true)
    const result = await onRestore(file, passphrase, allowPlain)
    setPlainFile(result === 'plain' ? file : undefined)
    if (result === 'restored') setPassphrase('')
    setFileStatus(RESTORE_TEXT[result])
    setBusy(false)
  }

  return (
    <div className="space-y-6" data-testid="sponsor-notes">
      <div>
        <p className="text-[0.9375rem] text-foreground" data-testid="text-sponsor-backup">
          {backupDue ? (
            <>
              <span className="font-semibold">Changed since the last backup.</span> Notes are kept on this phone only,
              so a cleared browser takes them with it.
            </>
          ) : (
            'Notes are kept on this phone only.'
          )}
        </p>
        <p className="mt-1 text-[0.8125rem] text-muted-foreground">
          Last backup: {lastBackup}
        </p>
        <div className="mt-3">
          <Passphrase value={passphrase} onChange={setPassphrase} testId="input-sponsor-passphrase" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={PILL}
            disabled={busy || allNotes.length === 0 || passphrase.length < MIN_PASSPHRASE}
            onClick={() => void backUp()}
            data-testid="button-sponsor-backup"
          >
            Back up notes
          </button>
          <button
            type="button"
            className={PILL}
            disabled={busy}
            onClick={() => fileInput.current?.click()}
            data-testid="button-sponsor-restore"
          >
            Restore notes
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".enc,application/octet-stream,application/json,.json"
            className="hidden"
            aria-label="Notes backup file"
            data-testid="input-sponsor-restore-file"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void restore(file, false)
            }}
          />
        </div>
        <p className="mt-2 min-h-5 text-sm text-muted-foreground" role="status" data-testid="text-sponsor-notes-status">
          {fileStatus}
        </p>
        {plainFile && (
          <button
            type="button"
            className={PILL}
            disabled={busy}
            onClick={() => void restore(plainFile, true)}
            data-testid="button-sponsor-restore-plain"
          >
            Restore unprotected file
          </button>
        )}
      </div>

      {step && (
        <section aria-labelledby={`${pickerId}-heading`} className="border-t border-border/80 pt-4">
          <h2 id={`${pickerId}-heading`} className={LABEL}>
            Notes by step
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label htmlFor={pickerId} className="sr-only">
              Step
            </label>
            <span className="relative">
              <select
                id={pickerId}
                className={`${SELECT} appearance-none`}
                value={step.number}
                onChange={(event) => setPicked(Number(event.target.value))}
                data-testid="select-sponsor-notes-step"
              >
                {steps.map((option) => (
                  <option key={option.number} value={option.number}>
                    Step {option.number}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              />
            </span>
            <span className="text-[0.8125rem] text-muted-foreground">
              {count} {count === 1 ? 'note' : 'notes'}
            </span>
            <button
              type="button"
              className={`${PILL} ml-auto`}
              disabled={count === 0}
              onClick={() => void copy()}
              data-testid="button-sponsor-copy-notes"
            >
              Copy as text
            </button>
          </div>
          <p
            className="mt-2 min-h-5 text-sm text-muted-foreground"
            role="status"
            data-testid="text-sponsor-copy-status"
          >
            {copyStatus}
          </p>
          {count === 0 && (
            <p className="mt-1 text-[0.9375rem] text-foreground">
              {answersShown
                ? `No notes on Step ${step.number} yet. Open it under Step work and tap Add a note under any answer.`
                : `No notes on Step ${step.number}.`}
            </p>
          )}
          <div className="mt-3">
            <NoteField
              label={`Notes on Step ${step.number} as a whole`}
              noteKey={stepNoteKey(step.number)}
              notes={notes}
              setNote={setNote}
            />
          </div>
          <ul className="mt-2">
            {noted.map(({ question, index, key, round }) => (
              <li key={key} className="space-y-2 border-b border-border/60 py-4 last:border-b-0">
                <p className="text-[0.8125rem] text-muted-foreground">
                  Q{index + 1}
                  {round > 1 ? ` · Round ${round}` : ''}
                  {question.section ? ` · ${question.section}` : ''}
                </p>
                <p className="text-[0.9375rem] font-semibold leading-snug text-foreground [overflow-wrap:anywhere]">{notes[key]?.questionText ?? answers.get(key)?.questionText ?? question.prompt}</p>
                {answersShown && <Answer text={answers.get(key)?.answer} />}
                <NoteField label="Your note" noteKey={key} notes={notes} setNote={setNote} />
              </li>
            ))}
          </ul>
          {others.length > 0 && (
            <section className="pt-4">
              <h3 className={LABEL}>Other notes</h3>
              <ul>
                {others.map((key) => (
                  <li key={key} className="space-y-2 py-4">
                    {notes[key]?.questionText && <p className="font-semibold [overflow-wrap:anywhere]">{notes[key].questionText}</p>}
                    {answersShown && <Answer text={answers.get(key)?.answer} />}
                    <NoteField label={`Note on ${key}`} noteKey={key} notes={notes} setNote={setNote} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </section>
      )}
    </div>
  )
}
