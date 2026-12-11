import { useId, useRef, useState } from 'react'
import { format } from 'date-fns'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { NoteField } from './NoteField'
import type { SponsorNotes } from '@/lib/sponsor-link/format'
import { itemKey, stepNoteKey, unknownKeys, type AnswerMap, type SetNote, type SponsorStep } from './shared'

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
      <p className={expanded ? 'whitespace-pre-wrap text-sm' : 'line-clamp-3 whitespace-pre-wrap text-sm'}>{text}</p>
      {/* ponytail: length heuristic for the toggle, not a measured overflow */}
      {text.length > 160 && (
        <Button variant="ghost" size="sm" className="h-auto min-h-[44px] p-0" onClick={() => setExpanded((open) => !open)}>
          {expanded ? 'Show less' : 'Show all'}
        </Button>
      )}
    </div>
  )
}

export function NotesReview({
  steps,
  answers,
  notes,
  setNote,
  defaultStep,
  lastBackupISO,
  onBackup,
  onRestore,
}: {
  steps: SponsorStep[]
  answers: AnswerMap
  notes: SponsorNotes
  setNote: SetNote
  defaultStep: number
  lastBackupISO: string | undefined
  onBackup: () => void
  onRestore: (file: File) => void
}) {
  const { toast } = useToast()
  const pickerId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const [picked, setPicked] = useState<number | undefined>()
  const step = steps.find((candidate) => candidate.number === (picked ?? defaultStep)) ?? steps[0]

  const allNotes = Object.values(notes)
  const newest = allNotes.reduce((latest, note) => (note.updatedAtISO > latest ? note.updatedAtISO : latest), '')
  const backupDue = allNotes.length > 0 && (!lastBackupISO || newest > lastBackupISO)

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
      toast({ title: 'Notes copied' })
    } catch {
      toast({ title: "Couldn't copy the notes", variant: 'destructive' })
    }
  }

  return (
    <div className="space-y-4">
      <p className={backupDue ? 'text-sm text-amber-700 dark:text-amber-400' : 'text-sm text-muted-foreground'}>
        Notes are saved on this phone only. Last backup:{' '}
        {lastBackupISO ? format(new Date(lastBackupISO), 'd MMM yyyy, h:mm a') : 'never'}.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-[44px]" disabled={count === 0} onClick={() => void copy()}>
          Copy as text
        </Button>
        <Button variant="outline" className="min-h-[44px]" disabled={allNotes.length === 0} onClick={onBackup}>
          Back up notes
        </Button>
        <Button variant="outline" className="min-h-[44px]" onClick={() => fileInput.current?.click()}>
          Restore notes
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Notes backup file"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onRestore(file)
            event.target.value = ''
          }}
        />
      </div>
      {step && (
        <>
          <div className="flex items-center gap-2">
            <label htmlFor={pickerId} className="text-sm font-medium">
              Step
            </label>
            <select
              id={pickerId}
              className="min-h-[44px] rounded-md border bg-background px-3 text-sm"
              value={step.number}
              onChange={(event) => setPicked(Number(event.target.value))}
            >
              {steps.map((option) => (
                <option key={option.number} value={option.number}>
                  Step {option.number}
                </option>
              ))}
            </select>
            <span className="text-sm text-muted-foreground">
              {count} {count === 1 ? 'note' : 'notes'} on Step {step.number}
            </span>
          </div>
          {count === 0 && <p className="text-sm">No notes yet. Open a step and tap Add note under any answer.</p>}
          <NoteField
            label={`Notes on Step ${step.number} as a whole`}
            noteKey={stepNoteKey(step.number)}
            notes={notes}
            setNote={setNote}
          />
          <ul className="space-y-4">
            {noted.map(({ question, index, key }) => (
              <li key={key} className="space-y-2 border-b pb-4 last:border-b-0">
                <p className="text-xs text-muted-foreground">
                  Q{index + 1}
                  {question.section ? ` · ${question.section}` : ''}
                </p>
                <p className="text-sm font-medium">{question.prompt}</p>
                <Answer text={answers.get(key)?.answer} />
                <NoteField label="Your note" noteKey={key} notes={notes} setNote={setNote} />
              </li>
            ))}
          </ul>
          {others.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">Other notes</h3>
              <ul className="space-y-4">
                {others.map((key) => (
                  <li key={key} className="space-y-2">
                    <Answer text={answers.get(key)?.answer} />
                    <NoteField label={`Note on ${key}`} noteKey={key} notes={notes} setNote={setNote} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
