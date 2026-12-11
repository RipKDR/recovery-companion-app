import { useId } from 'react'
import { Textarea } from '@/components/ui/textarea'
import type { SponsorNotes } from '@/lib/sponsor-link/format'
import type { SetNote } from './shared'

export function NoteField({
  label,
  noteKey,
  notes,
  setNote,
}: {
  label: string
  noteKey: string
  notes: SponsorNotes
  setNote: SetNote
}) {
  const id = useId()
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <Textarea
        id={id}
        rows={3}
        value={notes[noteKey]?.text ?? ''}
        onChange={(event) => setNote(noteKey, event.target.value)}
      />
    </div>
  )
}
