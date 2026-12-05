import { Calendar, TriangleAlert } from 'lucide-react'
import type { JournalEntry } from '@/store/types'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { ShareBadge } from '@/components/share-badge'
import { AudioPlayer } from './AudioPlayer'
import { EntryContextMenu } from './EntryContextMenu'
import { SwipeableCard } from './SwipeableCard'
import { MoodIcon, formatEntryDate, moodLabel } from './mood'

const PREVIEW_LENGTH = 150

interface JournalEntryCardProps {
  entry: JournalEntry
  onClick: () => void
  onDelete?: () => void
  onEdit?: () => void
  onShare?: () => void
}

export function JournalEntryCard({ entry, onClick, onDelete, onEdit, onShare }: JournalEntryCardProps) {
  const displayDate = formatEntryDate(entry.date)
  const preview = entry.content.length > PREVIEW_LENGTH ? entry.content.substring(0, PREVIEW_LENGTH) + '...' : entry.content

  const card = (
    <Card
      className="cursor-pointer hover-elevate active-elevate-2 transition-all"
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onClick()
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Journal entry from ${displayDate}`}
      data-testid="journal-entry-card"
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" aria-hidden="true" />
            <time dateTime={entry.date}>{displayDate}</time>
          </div>
          <div className="flex items-center gap-2">
            <ShareBadge itemType="journal-entry" itemId={entry.id} size="sm" />
            {entry.mood ? (
              <span aria-label={`Mood: ${moodLabel(entry.mood)}`}>
                <MoodIcon mood={entry.mood} />
              </span>
            ) : null}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-foreground line-clamp-3">{preview}</p>
        {entry.audioData && (
          <div onClick={(event) => event.stopPropagation()}>
            <AudioPlayer audioData={entry.audioData} duration={entry.audioDuration} />
          </div>
        )}
        {entry.isTrigger && (
          <div className="flex items-center gap-2 text-sm" role="alert" aria-label="Trigger entry">
            <Badge variant="destructive" className="gap-1">
              <TriangleAlert className="h-3 w-3" aria-hidden="true" />
              Trigger: {entry.triggerType}
            </Badge>
            {entry.triggerIntensity ? (
              <Badge variant="outline" aria-label={`Trigger intensity: ${entry.triggerIntensity} out of 10`}>
                Intensity: {entry.triggerIntensity}/10
              </Badge>
            ) : null}
          </div>
        )}
        {entry.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {entry.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )

  if (!onDelete && !onEdit && !onShare) return card

  return (
    <SwipeableCard onDelete={onDelete} disabled={!onDelete}>
      <EntryContextMenu onEdit={onEdit} onDelete={onDelete} onShare={onShare}>
        {card}
      </EntryContextMenu>
    </SwipeableCard>
  )
}
