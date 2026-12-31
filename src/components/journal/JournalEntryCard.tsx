import { TriangleAlert } from 'lucide-react'
import type { JournalEntry } from '@/store/types'
import { cn } from '@/lib/utils'
import { AudioPlayer } from './AudioPlayer'
import { EntryContextMenu } from './EntryContextMenu'
import { SwipeableCard } from './SwipeableCard'
import { formatEntryStamp, formatEntryTime, hasMood, moodWord } from './mood'

const PREVIEW_LENGTH = 220

interface JournalEntryCardProps {
  entry: JournalEntry
  onClick: () => void
  onDelete?: () => void
  onEdit?: () => void
  onShare?: () => void
  /**
   * The date column. "day" shows the day of the month over its weekday; "month" shows it over the month, for lists
   * that are not grouped by month; "none" leaves the column blank under an earlier entry from the same day.
   */
  dateColumn?: 'day' | 'month' | 'none'
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/**
 * One journal entry as a page in the book: the day in a narrow column on the left, the words in the book face on the
 * right, then what else was noted. A trigger entry says "Trigger" in words beside an icon, so it never depends on
 * colour. Swipe left or press Delete to remove it; the page offers an undo.
 */
export function JournalEntryCard({ entry, onClick, onDelete, onEdit, onShare, dateColumn = 'day' }: JournalEntryCardProps) {
  const written = new Date(entry.date)
  const stamp = formatEntryStamp(entry.date)
  const preview =
    entry.content.length > PREVIEW_LENGTH ? `${entry.content.slice(0, PREVIEW_LENGTH).trimEnd()}…` : entry.content
  const trigger = entry.isTrigger
    ? [entry.triggerType ? capitalise(entry.triggerType) : null, entry.triggerIntensity ? `${entry.triggerIntensity}/10` : null]
        .filter(Boolean)
        .join(', ')
    : ''

  const bare = !onDelete && !onEdit && !onShare

  // The row bleeds 12px past the text column so its hover wash sits outside the words. When it swipes, the swipe
  // wrapper takes that bleed instead: it clips, and would otherwise cut the bleed off.
  const row = (
    <div
      className={cn(
        'group relative grid cursor-pointer grid-cols-[min(2.75rem,14vw)_minmax(0,1fr)] gap-x-[min(0.75rem,3.75vw)] rounded-2xl px-3 py-4 transition-colors duration-150',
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
      aria-keyshortcuts={onDelete ? 'Delete' : undefined}
      data-testid="journal-entry-card"
      data-entry-id={entry.id}
    >
      {/* Said before the words rather than instead of them, so the entry itself is read out too. */}
      <span className="sr-only">Entry from {stamp}. Open to edit.</span>
      <div aria-hidden="true" className="pt-0.5 text-center">
        {dateColumn !== 'none' && (
          <>
            <span className="block font-serif text-[min(1.625rem,10vw)] font-medium leading-none tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">
              {written.getDate()}
            </span>
            <span className="mt-1 block text-[min(0.75rem,6vw)] font-medium text-muted-foreground">
              {written.toLocaleDateString('en-AU', dateColumn === 'month' ? { month: 'short' } : { weekday: 'short' })}
            </span>
          </>
        )}
      </div>

      <div className="min-w-0 [overflow-wrap:anywhere]">
        <div className="flex min-h-5 flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem] text-muted-foreground">
          <time dateTime={entry.date}>{formatEntryTime(entry.date)}</time>
          {hasMood(entry.mood) && (
            <span className="inline-flex items-center gap-1.5">
              <MoodTicks mood={entry.mood} />
              <span>
                {moodWord(entry.mood)}, {entry.mood}/10
              </span>
            </span>
          )}
        </div>

        {entry.isTrigger && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-2xl border border-foreground/25 px-2.5 py-1 text-[0.8125rem] font-semibold leading-snug text-foreground">
            <TriangleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0">Trigger{trigger ? `: ${trigger}` : ''}</span>
          </p>
        )}

        <p className="mt-2 line-clamp-4 whitespace-pre-line font-serif text-[1.0625rem] leading-[1.55] text-foreground [font-optical-sizing:auto]">
          {preview}
        </p>

        {entry.audioData && (
          <div className="mt-3" onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
            <AudioPlayer audioData={entry.audioData} duration={entry.audioDuration} />
          </div>
        )}

        {entry.tags.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
            {entry.tags.map((tag) => (
              <li key={tag} className="max-w-full rounded-2xl bg-foreground/[0.06] px-2.5 py-0.5 text-[0.8125rem] font-medium text-muted-foreground">
                #{tag}
              </li>
            ))}
          </ul>
        )}
      </div>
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

/** Five short ticks, filled to the mood. Decoration beside the mood written in words. */
function MoodTicks({ mood }: { mood: number }) {
  const filled = Math.round(mood / 2)
  return (
    <span aria-hidden="true" className="inline-flex items-end gap-[2px]">
      {[0, 1, 2, 3, 4].map((tick) => (
        <span
          key={tick}
          className={cn('block w-[3px] rounded-full', tick < filled ? 'bg-foreground/75' : 'bg-foreground/15')}
          style={{ height: `${6 + tick * 2}px` }}
        />
      ))}
    </span>
  )
}
