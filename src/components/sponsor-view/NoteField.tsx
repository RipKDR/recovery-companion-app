import { useId } from 'react'
import type { SponsorNotes } from '@/lib/sponsor-link/format'
import { AREA, type SetNote } from './shared'

/** The sponsor's own words on an answer or a whole step. Saved on their phone as they type. */
export function NoteField({
  label,
  noteKey,
  notes,
  setNote,
  autoFocus = false,
}: {
  label: string
  noteKey: string
  notes: SponsorNotes
  setNote: SetNote
  /** When the sponsor has just asked for the field, so they can type straight away. */
  autoFocus?: boolean
}) {
  const id = useId()
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-muted-foreground">
        {label}
      </label>
      <textarea
        id={id}
        rows={2}
        value={notes[noteKey]?.text ?? ''}
        onChange={(event) => setNote(noteKey, event.target.value)}
        placeholder="Only you see this"
        autoFocus={autoFocus}
        className={AREA}
        data-testid={`input-sponsor-note-${noteKey}`}
      />
    </div>
  )
}
