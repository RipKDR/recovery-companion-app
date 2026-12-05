import { useEffect, useState } from 'react'
import { Calendar, Sparkles, X } from 'lucide-react'
import { useLocation } from 'wouter'
import type { JournalEntry } from '@/store/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { InlineEdit } from './InlineEdit'
import { formatEntryDate } from './mood'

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

/** Inline editor that replaces an entry card when it is tapped. */
export function JournalEntryEditor({ entry, onSave, onCancel, className }: JournalEntryEditorProps) {
  const [, navigate] = useLocation()
  const [content, setContent] = useState(entry.content)
  const [tagsText, setTagsText] = useState(entry.tags.join(', '))

  useEffect(() => {
    setContent(entry.content)
    setTagsText(entry.tags.join(', '))
  }, [entry])

  const save = () => onSave({ content: content.trim(), tags: parseTags(tagsText) })

  const processWithCopilot = () => {
    sessionStorage.setItem(
      'copilot_initial_message',
      `Can you help me process this journal entry? I wrote: "${content.substring(0, 200)}${content.length > 200 ? '...' : ''}". Can you help me identify themes or connections to my step work?`,
    )
    navigate('/ai-sponsor')
  }

  // Fix: in the original a field's blur saved the entry with the pre-edit text (a stale closure) and closed the
  // editor, so edits were lost and "Save Changes" was never reached. Blur now only commits to this editor;
  // "Save Changes" persists.
  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span>{formatEntryDate(entry.date)}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={onCancel} className="h-7 w-7" aria-label="Close editor">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <InlineEdit
          value={content}
          onSave={setContent}
          placeholder="Write your thoughts..."
          multiline
          fieldClassName="min-h-32 resize-none"
        />
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground">Tags (comma-separated)</label>
          <InlineEdit value={tagsText} onSave={setTagsText} placeholder="gratitude, reflection, ..." />
        </div>
        {entry.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {entry.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}
        <div className="flex gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={processWithCopilot} className="gap-2">
            <Sparkles className="h-3 w-3" />
            Process with Copilot
          </Button>
          <Button onClick={save} size="sm" className="flex-1">
            Save Changes
          </Button>
          <Button onClick={onCancel} variant="outline" size="sm" className="flex-1">
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
