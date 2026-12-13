import { useId, useRef, useState } from 'react'
import { format } from 'date-fns'
import { ChevronDown } from 'lucide-react'
import { NoteField } from './NoteField'
import type { SponsorNotes } from '@/lib/sponsor-link/format'
import {
  LABEL,
  PILL,
  TEXT_LINK,
  itemKey,
  stepNoteKey,
  unknownKeys,
  type AnswerMap,
  type SetNote,
  type SponsorStep,
} from './shared'

const SELECT =
  'h-11 rounded-full border-0 bg-foreground/[0.06] pl-4 pr-9 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring'

function notesAsText(step: SponsorStep, notes: SponsorNotes, count: number): string {
  const lines = [`Sponsor notes, Step ${step.number} (${count} ${count === 1 ? 'note' : 'notes'})`]
  const stepNote = notes[stepNoteKey(step.number)]
  if (stepNote) lines.push('', 'Whole step:', stepNote.text)
  step.questions.forEach((question, index) => {
    const note = notes[itemKey(step.number, question.id)]
    if (note) lines.push('', `Q${index + 1}. ${question.prompt}`, note.text)
  })
  for (const key of unknownKeys(step, Object.keys(notes))) lines.push('', `${key}`, notes[key]?.text ?? '')
  return lines.join('\n')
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
  onBackup: () => void
  /** Resolves true when the file was a notes backup and its notes were merged in. */
  onRestore: (file: File) => Promise<boolean>
  /** False when no copy of the step work is on this phone: then a missing answer means unknown, not unanswered. */
  answersShown: boolean
}) {
  const pickerId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [picked, setPicked] = useState<number | undefined>()
  const [fileStatus, setFileStatus] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const step = steps.find((candidate) => candidate.number === (picked ?? defaultStep)) ?? steps[0]

  const allNotes = Object.values(notes)
  const newest = allNotes.reduce((latest, note) => (note.updatedAtISO > latest ? note.updatedAtISO : latest), '')
  const backupDue = allNotes.length > 0 && (!lastBackupISO || newest > lastBackupISO)
  const lastBackup = lastBackupISO ? format(new Date(lastBackupISO), 'd MMM yyyy, h:mm a') : 'never'

  const prefix = step ? `${step.number}:` : ''
  const count = step ? Object.keys(notes).filter((key) => key.startsWith(prefix)).length : 0
  const noted = step
    ? step.questions
        .map((question, index) => ({ question, index, key: itemKey(step.number, question.id) }))
        .filter((entry) => notes[entry.key])
    : []
  const others = step ? unknownKeys(step, Object.keys(notes)) : []

  const copy = async () => {
    if (!step) return
    try {
      await navigator.clipboard.writeText(notesAsText(step, notes, count))
      setCopyStatus(`Step ${step.number} notes copied.`)
    } catch {
      setCopyStatus("Couldn't copy the notes. Select and copy them by hand.")
    }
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
        <p className="mt-1 font-mono text-[0.75rem] tracking-[0.02em] text-muted-foreground">
          Last backup: {lastBackup}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className={PILL}
            disabled={allNotes.length === 0}
            onClick={() => {
              onBackup()
              setFileStatus('Backup file saved. Keep it somewhere safe.')
            }}
            data-testid="button-sponsor-backup"
          >
            Back up notes
          </button>
          <button
            type="button"
            className={PILL}
            onClick={() => fileInput.current?.click()}
            data-testid="button-sponsor-restore"
          >
            Restore notes
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Notes backup file"
            data-testid="input-sponsor-restore-file"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (!file) return
              void onRestore(file).then((ok) =>
                setFileStatus(ok ? 'Notes restored.' : "That file isn't a notes backup."),
              )
            }}
          />
        </div>
        <p className="mt-2 min-h-5 text-sm text-muted-foreground" role="status" data-testid="text-sponsor-notes-status">
          {fileStatus}
        </p>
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
            <span className="font-mono text-[0.75rem] tracking-[0.02em] text-muted-foreground">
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
            {noted.map(({ question, index, key }) => (
              <li key={key} className="space-y-2 border-b border-border/60 py-4 last:border-b-0">
                <p className="font-mono text-[0.75rem] tracking-[0.02em] text-muted-foreground">
                  Q{index + 1}
                  {question.section ? ` · ${question.section}` : ''}
                </p>
                <p className="text-[0.9375rem] font-semibold leading-snug text-foreground">{question.prompt}</p>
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
