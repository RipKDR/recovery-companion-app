import { useState } from 'react'
import { Disc, Mic, MicOff, Square, TriangleAlert } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import {
  isAudioRecordingSupported,
  isSpeechRecognitionSupported,
  startAudioRecording,
  startSpeechRecognition,
} from '@/lib/voice'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { moodColor, moodEmoji } from './mood'
import { ToggleChip } from './ToggleChip'

const PRESET_TAGS = ['gratitude', 'meeting', 'struggle', 'victory', 'reflection', 'prayer']

const TRIGGER_TYPES = [
  { value: 'people', label: 'People' },
  { value: 'places', label: 'Places' },
  { value: 'things', label: 'Things' },
  { value: 'emotions', label: 'Emotions' },
  { value: 'stress', label: 'Stress' },
  { value: 'success', label: 'Success' },
  { value: 'other', label: 'Other' },
]

const splitTags = (text: string) => text.split(',').map((tag) => tag.trim())

interface NewEntryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** "New Journal Entry" form. The draft survives closing the dialog and is cleared on save, as in the original. */
export function NewEntryDialog({ open, onOpenChange }: NewEntryDialogProps) {
  const addJournalEntry = useRecoveryStore((s) => s.addJournalEntry)
  const voiceRecordingEnabled = useRecoveryStore((s) => s.settings.enableVoiceRecording)
  const trackAnalyticsEvent = useRecoveryStore((s) => s.trackAnalyticsEvent)

  const [content, setContent] = useState('')
  const [mood, setMood] = useState(5)
  const [tagsText, setTagsText] = useState('')
  const [isTrigger, setIsTrigger] = useState(false)
  const [triggerType, setTriggerType] = useState('')
  const [triggerIntensity, setTriggerIntensity] = useState(5)
  const [copingActions, setCopingActions] = useState('')
  const [listening, setListening] = useState(false)
  const [recording, setRecording] = useState(false)
  const [audioData, setAudioData] = useState<string>()
  const [audioDuration, setAudioDuration] = useState<number>()
  const [stopListening, setStopListening] = useState<(() => void) | null>(null)
  const [stopRecording, setStopRecording] = useState<(() => void) | null>(null)

  const toggleVoice = () => {
    if (listening) {
      stopListening?.()
      setListening(false)
      setStopListening(null)
      return
    }
    const stop = startSpeechRecognition(
      (result) => {
        if (!result.isFinal) return
        setContent((previous) => (previous ? `${previous} ${result.transcript}` : result.transcript))
        trackAnalyticsEvent('journal_entry_voice_used')
      },
      (message) => {
        console.error('Speech recognition error:', message)
        setListening(false)
      },
      () => setListening(false),
    )
    setStopListening(() => stop)
    setListening(true)
  }

  const toggleRecording = async () => {
    if (recording) {
      stopRecording?.()
      setRecording(false)
      setStopRecording(null)
      return
    }
    const stop = await startAudioRecording(
      (result) => {
        setAudioData(result.audioData)
        setAudioDuration(result.duration)
        setRecording(false)
        trackAnalyticsEvent('journal_entry_audio_recorded', { duration: Math.floor(result.duration) })
      },
      (message) => {
        console.error('Audio recording error:', message)
        setRecording(false)
      },
      300,
    )
    setStopRecording(() => stop)
    setRecording(true)
  }

  const togglePresetTag = (tag: string) => {
    const tags = splitTags(tagsText).filter(Boolean)
    setTagsText(tags.includes(tag) ? tags.filter((t) => t !== tag).join(', ') : [...tags, tag].join(', '))
  }

  const save = () => {
    if (!content.trim()) return
    haptics.success()
    addJournalEntry({
      date: new Date().toISOString(),
      content: content.trim(),
      mood,
      tags: splitTags(tagsText).filter(Boolean),
      isTrigger,
      triggerType: isTrigger ? triggerType : undefined,
      triggerIntensity: isTrigger ? triggerIntensity : undefined,
      // ponytail: the original stores the textarea text as a plain string; store/types.ts types this field as
      // string[], so the text is wrapped. Store the string as-is once the type is corrected.
      copingActions: isTrigger && copingActions ? [copingActions] : undefined,
      audioData,
      audioDuration,
    })
    // "hasSponsor" carries isTrigger: the original's key name, kept so analytics history stays comparable.
    trackAnalyticsEvent('journal_entry_created', { hasSponsor: isTrigger, hasAudio: !!audioData })
    setContent('')
    setMood(5)
    setTagsText('')
    setIsTrigger(false)
    setTriggerType('')
    setTriggerIntensity(5)
    setCopingActions('')
    setAudioData(undefined)
    setAudioDuration(undefined)
    onOpenChange(false)
  }

  const selectedTags = splitTags(tagsText)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>New Journal Entry</DialogTitle>
          <DialogDescription>Write about your day, your feelings, or anything on your mind.</DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4 overflow-y-auto flex-1">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={isTrigger ? 'default' : 'outline'}
              onClick={() => setIsTrigger(!isTrigger)}
              className="gap-2"
              data-testid="button-trigger-toggle"
            >
              <TriangleAlert className="h-4 w-4" />
              {isTrigger ? 'Trigger Entry' : 'Regular Entry'}
            </Button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="content">Entry</Label>
              <div className="flex gap-2">
                {isSpeechRecognitionSupported() && (
                  <Button
                    type="button"
                    size="sm"
                    variant={listening ? 'default' : 'outline'}
                    onClick={toggleVoice}
                    className="gap-2"
                  >
                    {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    {listening ? 'Stop' : 'Voice'}
                  </Button>
                )}
                {voiceRecordingEnabled && isAudioRecordingSupported() && (
                  <Button
                    type="button"
                    size="sm"
                    variant={recording ? 'destructive' : 'outline'}
                    onClick={toggleRecording}
                    className="gap-2"
                  >
                    {recording ? <Square className="h-4 w-4" /> : <Disc className="h-4 w-4" />}
                    {recording ? 'Stop Rec' : 'Record'}
                  </Button>
                )}
              </div>
            </div>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={isTrigger ? 'Describe the trigger situation...' : "What's on your mind today?"}
              className="min-h-32"
              data-testid="input-content"
            />
            {audioData && (
              <div className="text-sm text-muted-foreground">Audio recording attached ({audioDuration?.toFixed(0)}s)</div>
            )}
          </div>

          {isTrigger && (
            <>
              <div className="space-y-2">
                <Label htmlFor="trigger-type">Trigger Type</Label>
                <Select value={triggerType} onValueChange={setTriggerType}>
                  <SelectTrigger id="trigger-type" data-testid="select-trigger-type">
                    <SelectValue placeholder="Select trigger type" />
                  </SelectTrigger>
                  <SelectContent>
                    {TRIGGER_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="trigger-intensity">Intensity ({triggerIntensity}/10)</Label>
                <Slider
                  id="trigger-intensity"
                  value={[triggerIntensity]}
                  onValueChange={(value) => setTriggerIntensity(value[0])}
                  min={1}
                  max={10}
                  step={1}
                  data-testid="slider-trigger-intensity"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="coping-actions">Coping Actions Taken</Label>
                <Textarea
                  id="coping-actions"
                  value={copingActions}
                  onChange={(e) => setCopingActions(e.target.value)}
                  placeholder="What did you do to cope? (e.g., called sponsor, went to meeting, exercised)"
                  className="min-h-20"
                  data-testid="input-coping-actions"
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="mood">Mood</Label>
              <span className={cn('text-2xl font-semibold', moodColor(mood))}>
                {mood}/10 {moodEmoji(mood)}
              </span>
            </div>
            <Slider
              id="mood"
              value={[mood]}
              onValueChange={(value) => setMood(value[0])}
              min={0}
              max={10}
              step={1}
              data-testid="slider-mood"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {PRESET_TAGS.map((tag) => (
                <ToggleChip
                  key={tag}
                  selected={selectedTags.includes(tag)}
                  className="cursor-pointer hover-elevate"
                  onToggle={() => togglePresetTag(tag)}
                  data-testid={`badge-tag-${tag}`}
                >
                  {tag}
                </ToggleChip>
              ))}
            </div>
            <Input
              id="tags"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Add custom tags (comma-separated)"
              data-testid="input-tags"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-cancel">
            Cancel
          </Button>
          <Button onClick={save} disabled={!content.trim()} data-testid="button-save">
            Save Entry
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
