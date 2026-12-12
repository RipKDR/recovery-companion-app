import { TriangleAlert } from 'lucide-react'
import type { JournalEntry } from '@/store/types'
import { cn } from '@/lib/utils'
import { AudioPlayer } from './AudioPlayer'
import { EntryContextMenu } from './EntryContextMenu'
import { SwipeableCard } from './SwipeableCard'
import { formatEntryStamp, hasMood, moodWord } from './mood'

const PREVIEW_LENGTH = 220

interface JournalEntryCardProps {
  entry: JournalEntry
  onClick: () => void
  onDelete?: () => void
  onEdit?: () => void
  onShare?: () => void
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/**
 * One journal entry as a row: a mono stamp, the words, then what else was noted. A trigger entry carries a solid rule
 * down its left edge and says "Trigger" in words, so it never depends on colour. Swipe left or press Delete to remove
 * it; the page offers an undo.
 */
export function JournalEntryCard({ entry, onClick, onDelete, onEdit, onShare }: JournalEntryCardProps) {
  const stamp = formatEntryStamp(entry.date)
  const preview =
    entry.content.length > PREVIEW_LENGTH ? `${entry.content.slice(0, PREVIEW_LENGTH).trimEnd()}…` : entry.content
  const trigger = entry.isTrigger
    ? [entry.triggerType ? capitalise(entry.triggerType) : null, entry.triggerIntensity ? `${entry.triggerIntensity}/10` : null]
        .filter(Boolean)
        .join(', ')
    : ''

  const bare = !onDelete && !onEdit && !onShare

  // The row bleeds 12px past the text column so its hover wash and trigger rule sit outside the words. When it swipes,
  // the swipe wrapper takes that bleed instead: it clips, and would otherwise cut the bleed off.
  const row = (
    <div
      className={cn(
        'group relative cursor-pointer rounded-2xl px-3 py-4 transition-colors duration-150',
        bare && '-mx-3',
        'hover:bg-foreground/[0.03] active:bg-foreground/[0.06]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      )}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onClick()
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Entry from ${stamp}${entry.isTrigger ? ', marked as a trigger' : ''}. Open to edit.`}
      aria-keyshortcuts={onDelete ? 'Delete' : undefined}
      data-testid="journal-entry-card"
      data-entry-id={entry.id}
    >
      {entry.isTrigger && <span aria-hidden="true" className="absolute inset-y-4 left-0 w-[3px] rounded-full bg-foreground" />}
      <div className="flex items-baseline justify-between gap-3 font-mono text-[0.6875rem] tracking-[0.06em] text-muted-foreground">
        <time dateTime={entry.date}>{stamp}</time>
        {hasMood(entry.mood) && (
          <span className="shrink-0">
            {moodWord(entry.mood)} · {entry.mood}/10
          </span>
        )}
      </div>

      {entry.isTrigger && (
        <p className="mt-2 flex items-center gap-1.5 text-[0.8125rem] font-semibold text-foreground">
          <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" />
          Trigger{trigger ? `: ${trigger}` : ''}
        </p>
      )}

      <p className="mt-1.5 line-clamp-4 whitespace-pre-line text-[0.9375rem] leading-relaxed text-foreground">{preview}</p>

      {entry.audioData && (
        <div className="mt-3" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
          <AudioPlayer audioData={entry.audioData} duration={entry.audioDuration} />
        </div>
      )}

      {entry.tags.length > 0 && (
        <p className="mt-2.5 font-mono text-[0.6875rem] tracking-[0.04em] text-muted-foreground">
          {entry.tags.map((tag) => `#${tag}`).join('  ')}
        </p>
      )}
    </div>
  )

  if (bare) return row

  return (
    <SwipeableCard onDelete={onDelete} disabled={!onDelete} className="-mx-3 rounded-2xl">
      <EntryContextMenu onEdit={onEdit} onDelete={onDelete} onShare={onShare}>
        {row}
      </EntryContextMenu>
    </SwipeableCard>
  )
}
