import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Check, X } from 'lucide-react'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

interface InlineEditProps {
  value: string
  onSave: (value: string) => void
  placeholder?: string
  multiline?: boolean
  /** Class of the field itself (textarea or input), shown in both states. */
  fieldClassName?: string
}

const INPUT_CLASS = 'w-full px-3 py-2 rounded-md border border-input bg-background text-sm'

/**
 * Click-to-edit field. Enter (single line) or Ctrl/Cmd+Enter (multiline) or blur saves when changed;
 * Escape cancels.
 */
export function InlineEdit({ value, onSave, placeholder = 'Click to edit', multiline = false, fieldClassName }: InlineEditProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => setDraft(value), [value])
  useEffect(() => {
    if (!editing) return
    textareaRef.current?.focus()
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [editing])

  const start = () => {
    setEditing(true)
    haptics.light()
  }
  const save = () => {
    if (draft.trim() !== value) {
      onSave(draft.trim())
      haptics.success()
    }
    setEditing(false)
  }
  const cancel = () => {
    setDraft(value)
    setEditing(false)
    haptics.light()
  }
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && !multiline) {
      event.preventDefault()
      save()
    } else if (event.key === 'Escape') {
      cancel()
    } else if (event.key === 'Enter' && multiline && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      save()
    }
  }

  const editingClass = editing ? 'border-primary focus:ring-2 focus:ring-ring' : undefined
  const fieldProps = {
    // Always editable (draft equals value when idle) so the first tap opens the mobile keyboard.
    value: draft,
    placeholder,
    onChange: (event: { target: { value: string } }) => setDraft(event.target.value),
    onKeyDown: editing ? handleKeyDown : undefined,
    onBlur: editing ? save : undefined,
    onFocus: editing ? undefined : start,
  }
  const field = multiline ? (
    <Textarea ref={textareaRef} {...fieldProps} className={cn(fieldClassName, editingClass)} />
  ) : (
    <input ref={inputRef} type="text" {...fieldProps} className={cn(INPUT_CLASS, fieldClassName, editingClass)} />
  )

  if (!editing) {
    return (
      <div
        onClick={start}
        className={cn('cursor-text hover:bg-muted/50 rounded-md px-2 py-1 transition-colors', !value && 'text-muted-foreground italic')}
      >
        {field}
      </div>
    )
  }

  return (
    <div className="relative">
      {field}
      <div className="absolute top-2 right-2 flex gap-1 bg-background/80 backdrop-blur-sm rounded-md p-1">
        <Button size="icon" variant="ghost" onClick={save} className="h-6 w-6" aria-label="Save">
          <Check className="h-3 w-3" />
        </Button>
        <Button size="icon" variant="ghost" onClick={cancel} className="h-6 w-6" aria-label="Cancel edit">
          <X className="h-3 w-3" />
        </Button>
      </div>
    </div>
  )
}
