import { useEffect, useId, useRef, useState } from 'react'
import { MessageCircle, X } from 'lucide-react'
import { useLocation } from 'wouter'
import type { JournalEntry } from '@/store/types'
import { cn } from '@/lib/utils'
import { formatEntryStamp } from './mood'

export interface JournalEntryChanges {
  content: string
  tags: string[]
}

interface JournalEntryEditorProps {
  entry: JournalEntry
  onSave: (changes: JournalEntryChanges) => void
  onCancel: () => void
  className?: string
}

const parseTags = (text: string) =>
  text
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)

/**
 * Opens in place of a row when it is tapped: the whole entry, already editable, so reading it in full and changing it
 * are one step. Nothing takes focus on open, so tapping just to read does not pull up the keyboard. Escape closes only
 * while nothing has changed; with changes, only "Cancel" throws them away.
 */
export function JournalEntryEditor({ entry, onSave, onCancel, className }: JournalEntryEditorProps) {
  const [, navigate] = useLocation()
  const [content, setContent] = useState(entry.content)
  const [tagsText, setTagsText] = useState(entry.tags.join(', '))
  const contentId = useId()
  const tagsId = useId()
  const rootRef = useRef<HTMLDivElement>(null)

  // The row that opened this is gone, so focus would fall to the page. Hold it here instead: on the editor itself, not
  // the textarea, so a keyboard user keeps their place and a phone does not raise its keyboard.
  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true })
  }, [])

  const dirty = content !== entry.content || tagsText !== entry.tags.join(', ')
  const canSave = content.trim().length > 0

  const save = () => {
    if (!canSave) return
    onSave({ content: content.trim(), tags: parseTags(tagsText) })
  }

  const talkItThrough = () => {
    sessionStorage.setItem(
      'copilot_initial_message',
      `Can you help me process this journal entry? I wrote: "${content.substring(0, 200)}${content.length > 200 ? '...' : ''}". Can you help me identify themes or connections to my step work?`,
    )
    navigate('/ai-sponsor')
  }

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="group"
      aria-label={`Editing entry from ${formatEntryStamp(entry.date)}`}
      className={cn('-mx-3 rounded-2xl bg-foreground/[0.035] px-3 pb-4 pt-3 focus:outline-none', className)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !dirty) {
          event.preventDefault()
          onCancel()
        }
        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
          event.preventDefault()
          save()
        }
      }}
      data-testid="journal-entry-editor"
    >
      <div className="flex min-h-9 items-center justify-between gap-3">
        <time dateTime={entry.date} className="font-mono text-[0.6875rem] tracking-[0.06em] text-muted-foreground">
          {formatEntryStamp(entry.date)}
        </time>
        <button
          type="button"
          onClick={onCancel}
          className="-mr-1 flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={dirty ? 'Close and discard changes' : 'Close'}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <label htmlFor={contentId} className="sr-only">
        Entry
      </label>
      <textarea
        id={contentId}
        value={content}
        onChange={(event) => setContent(event.target.value)}
        rows={4}
        placeholder="What happened?"
        className="mt-2 block min-h-32 w-full resize-none border-0 border-t border-border bg-transparent px-0 pt-3 text-[1rem] leading-[1.7] text-foreground [field-sizing:content] placeholder:text-muted-foreground/70 focus:border-foreground/60 focus:outline-none"
        data-testid="input-entry-content"
      />

      <label
        htmlFor={tagsId}
        className="mt-4 block font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
      >
        Tags
      </label>
      <input
        id={tagsId}
        value={tagsText}
        onChange={(event) => setTagsText(event.target.value)}
        placeholder="gratitude, meeting"
        autoCapitalize="off"
        className="mt-2 h-11 w-full rounded-full bg-foreground/[0.05] px-4 text-[0.9375rem] text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        data-testid="input-entry-tags"
      />

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={save}
          disabled={!canSave}
          className="flex min-h-11 items-center rounded-full bg-foreground px-5 text-[0.875rem] font-semibold text-background transition-[transform,opacity] duration-150 active:scale-[0.97] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          data-testid="button-save-entry"
        >
          Save
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex min-h-11 items-center rounded-full bg-foreground/[0.07] px-5 text-[0.875rem] font-semibold text-foreground transition-colors hover:bg-foreground/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid="button-cancel-edit"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={talkItThrough}
          className="ml-auto flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[0.8125rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid="button-entry-talk-it-through"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Talk it through
        </button>
      </div>
    </div>
  )
}
