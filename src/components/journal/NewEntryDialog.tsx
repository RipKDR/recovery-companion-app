import { useEffect, useId, useRef, useState } from 'react'
import { Disc, Mic, MicOff, Square } from 'lucide-react'
import { finishJournalEntry, useRecoveryStore } from '@/store'
import type { JournalDraft } from '@/store/state'
import { WritingStatus } from '@/components/WritingStatus'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import {
  isAudioRecordingSupported,
  isSpeechRecognitionSupported,
  startAudioRecording,
  startSpeechRecognition,
} from '@/lib/voice'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Slider } from '@/components/ui/slider'
import { Choice, Question, Submit } from '@/components/home/check-in-kit'
import { formatLongDay, moodWord } from './mood'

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

const PILL =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-[0.8125rem] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

interface NewEntryDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The day the journal page was opened on, for the heading. */
  today: Date
  /** Today's question from the journal page, shown in the empty page. */
  prompt?: string
}

/**
 * The new-entry sheet. The draft survives closing the sheet (a swipe down is easy to do by accident) and is cleared
 * only on save.
 */
export function NewEntryDialog({ open, onOpenChange, today, prompt = 'What actually happened today?' }: NewEntryDialogProps) {
  const draft = useRecoveryStore((s) => s.journalDrafts.new)
  const [submitting, setSubmitting] = useState(false)
  const [submitFailed, setSubmitFailed] = useState(false)
  const update = (patch: Partial<JournalDraft>) => {
    const state = useRecoveryStore.getState()
    state.setJournalDraft('new', { ...(state.journalDrafts.new ?? { content: '', tagsText: '' }), ...patch })
  }
  const voiceRecordingEnabled = useRecoveryStore((s) => s.settings.enableVoiceRecording)
  const trackAnalyticsEvent = useRecoveryStore((s) => s.trackAnalyticsEvent)

  const {
    content = '', mood = 5, tagsText = '', isTrigger = false, triggerType = '',
    triggerIntensity = 5, copingActions = '', audioData, audioDuration,
  } = draft ?? {}
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'recording' | 'listening' | 'finishing'>('idle')
  const [micError, setMicError] = useState('')
  const capture = useRef<AbortController | null>(null)
  const listening = phase === 'listening'
  const recording = phase === 'recording'

  useEffect(() => {
    if (!open) return
    const stop = () => capture.current?.abort()
    const hidden = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', hidden)
    window.addEventListener('pagehide', stop)
    return () => {
      document.removeEventListener('visibilitychange', hidden)
      window.removeEventListener('pagehide', stop)
      stop()
    }
  }, [open])

  const contentId = useId()
  const copingId = useId()
  const tagsId = useId()
  const triggerTypeLabelId = useId()

  const finish = (session: AbortController) => {
    if (capture.current !== session) return
    capture.current = null
    setPhase('idle')
  }

  const toggleVoice = () => {
    if (capture.current) {
      capture.current.abort()
      return
    }
    const session = new AbortController()
    capture.current = session
    setMicError('')
    setPhase('listening')
    const fail = () => {
      setMicError('On-device dictation is unavailable. Check microphone access and your offline language pack, or type instead.')
      finish(session)
    }
    try {
      const stop = startSpeechRecognition(
        (result) => {
          if (!result.isFinal || capture.current !== session || session.signal.aborted) return
          const previous = useRecoveryStore.getState().journalDrafts.new?.content
          update({ content: previous ? `${previous} ${result.transcript}` : result.transcript })
          trackAnalyticsEvent('journal_entry_voice_used')
        },
        fail,
        () => finish(session),
      )
      session.signal.addEventListener('abort', () => { stop(); finish(session) }, { once: true })
    } catch {
      fail()
    }
  }

  const toggleRecording = async () => {
    if (capture.current) {
      const session = capture.current
      session.abort()
      if (phase === 'waiting') finish(session)
      else setPhase('finishing')
      return
    }
    const session = new AbortController()
    const profileId = useRecoveryStore.getState().profile?.id
    capture.current = session
    setMicError('')
    setPhase('waiting')
    try {
      const result = await startAudioRecording(session.signal, () => setPhase('recording'))
      if (!result || capture.current !== session || useRecoveryStore.getState().profile?.id !== profileId) return
      update({ audioData: result.audioData, audioDuration: result.duration })
      trackAnalyticsEvent('journal_entry_audio_recorded', { duration: Math.floor(result.duration) })
    } catch {
      if (capture.current === session) setMicError('No recording attached. Check microphone access or type instead. Your text is still here.')
    } finally {
      finish(session)
    }
  }

  const togglePresetTag = (tag: string) => {
    const tags = splitTags(tagsText).filter(Boolean)
    update({ tagsText: tags.includes(tag) ? tags.filter((t) => t !== tag).join(', ') : [...tags, tag].join(', ') })
  }

  const save = async () => {
    if (!content.trim() || submitting || capture.current) return
    setSubmitting(true)
    setSubmitFailed(false)
    const ok = await finishJournalEntry({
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
    setSubmitting(false)
    if (!ok) {
      setSubmitFailed(true)
      return
    }
    haptics.success()
    // "hasSponsor" carries isTrigger: the original's key name, kept so analytics history stays comparable.
    trackAnalyticsEvent('journal_entry_created', { hasSponsor: isTrigger, hasAudio: !!audioData })
    onOpenChange(false)
  }

  const selectedTags = splitTags(tagsText)
  const canDictate = voiceRecordingEnabled && isSpeechRecognitionSupported()
  const canRecord = voiceRecordingEnabled && isAudioRecordingSupported()

  return (
    <Drawer open={open} onOpenChange={(next) => { if (!submitting) onOpenChange(next) }}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background">
        <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <p className="flex items-center gap-2 text-[0.8125rem] font-medium text-muted-foreground">
            <span>{formatLongDay(today)}</span>
            {isTrigger && (
              <span className="rounded-full border border-foreground/25 px-2 py-0.5 text-[0.6875rem] font-semibold text-foreground">
                Trigger
              </span>
            )}
          </p>
          <DrawerTitle className="mt-1.5 font-serif text-[2rem] font-medium leading-tight tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">
            Write it down
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            What happened, how it felt, what you did about it.
          </DrawerDescription>

          <fieldset disabled={submitting} className="mt-6 min-w-0 space-y-7">
            <div className="space-y-3">
              <label htmlFor={contentId} className="sr-only">
                Entry
              </label>
              <textarea
                id={contentId}
                value={content}
                onChange={(e) => update({ content: e.target.value })}
                placeholder={isTrigger ? 'What was the situation?' : prompt}
                rows={5}
                className="block min-h-40 w-full resize-none rounded-2xl border border-border/80 bg-foreground/[0.035] bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_1.6875rem,hsl(var(--border)/0.7)_1.6875rem,hsl(var(--border)/0.7)_1.75rem)] bg-[length:100%_1.75rem] bg-local px-4 pb-3 pt-[0.4rem] font-serif text-[1.125rem] leading-[1.75rem] text-foreground [field-sizing:content] [font-optical-sizing:auto] placeholder:text-muted-foreground focus-visible:border-foreground/40 focus-visible:outline-none"
                data-testid="input-content"
              />
              {draft && <WritingStatus draft />}
              {micError && <p className="text-sm" role="alert">{micError}</p>}
              {(canDictate || canRecord || audioData) && (
                <div className="flex flex-wrap items-center gap-2">
                  {canDictate && (
                    <button
                      type="button"
                      disabled={phase !== 'idle' && !listening}
                      onClick={toggleVoice}
                      aria-pressed={listening}
                      className={cn(PILL, listening ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]')}
                    >
                      {listening ? <MicOff className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
                      {listening ? 'Stop dictating' : 'Dictate on device'}
                    </button>
                  )}
                  {canRecord && !audioData && (
                    <button
                      type="button"
                      disabled={listening || phase === 'finishing'}
                      data-testid="record-note"
                      onClick={() => void toggleRecording()}
                      aria-pressed={recording}
                      className={cn(PILL, recording ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]')}
                    >
                      {recording ? <Square className="h-4 w-4" aria-hidden="true" /> : <Disc className="h-4 w-4" aria-hidden="true" />}
                      {phase === 'waiting' ? 'Cancel microphone' : phase === 'finishing' ? 'Attaching…' : recording ? 'Stop recording' : 'Record'}
                    </button>
                  )}
                  {audioData && (
                    <span className="text-[0.8125rem] text-muted-foreground" role="status">
                      Recording attached, {audioDuration?.toFixed(0)} seconds
                    </span>
                  )}
                </div>
              )}
            </div>

            <div>
              <Choice shape="chip" pressed={isTrigger} onPress={() => update({ isTrigger: !isTrigger })} testId="button-trigger-toggle">
                This was a trigger
              </Choice>
            </div>

            {isTrigger && (
              <>
                <div className="space-y-3">
                  <Question id={triggerTypeLabelId}>What set it off?</Question>
                  <div className="flex flex-wrap gap-2" role="group" aria-labelledby={triggerTypeLabelId} data-testid="select-trigger-type">
                    {TRIGGER_TYPES.map((type) => (
                      <Choice
                        key={type.value}
                        shape="chip"
                        pressed={triggerType === type.value}
                        onPress={() => update({ triggerType: triggerType === type.value ? '' : type.value })}
                        testId={`trigger-type-${type.value}`}
                      >
                        {type.label}
                      </Choice>
                    ))}
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <Question>How strong was it?</Question>
                    <span className="text-[0.875rem] font-semibold tabular-nums text-foreground" aria-hidden="true">
                      {triggerIntensity}/10
                    </span>
                  </div>
                  <Slider
                    value={[triggerIntensity]}
                    onValueChange={(value) => update({ triggerIntensity: value[0] })}
                    min={1}
                    max={10}
                    step={1}
                    thumbLabel="How strong was it?"
                    valueText={`${triggerIntensity} out of 10`}
                    data-testid="slider-trigger-intensity"
                  />
                </div>
                <div className="space-y-3">
                  <Question htmlFor={copingId}>What did you do about it?</Question>
                  <textarea
                    id={copingId}
                    value={copingActions}
                    onChange={(e) => update({ copingActions: e.target.value })}
                    placeholder="Rang my sponsor, went to a meeting, went for a walk"
                    rows={2}
                    className="block min-h-20 w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base text-foreground [field-sizing:content] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
                    data-testid="input-coping-actions"
                  />
                </div>
              </>
            )}

            <div className="space-y-4">
              <div className="flex items-baseline justify-between gap-3">
                <Question>Mood</Question>
                <span className="text-[0.875rem] font-semibold tabular-nums text-foreground" aria-hidden="true">
                  {moodWord(mood)}, {mood}/10
                </span>
              </div>
              <Slider
                value={[mood]}
                onValueChange={(value) => update({ mood: value[0] })}
                min={0}
                max={10}
                step={1}
                thumbLabel="Mood"
                valueText={`${moodWord(mood)}, ${mood} out of 10`}
                data-testid="slider-mood"
              />
            </div>

            <div className="space-y-3">
              <Question htmlFor={tagsId}>Tags</Question>
              <div className="flex flex-wrap gap-2">
                {PRESET_TAGS.map((tag) => (
                  <Choice
                    key={tag}
                    shape="chip"
                    pressed={selectedTags.includes(tag)}
                    onPress={() => togglePresetTag(tag)}
                    testId={`badge-tag-${tag}`}
                  >
                    {tag}
                  </Choice>
                ))}
              </div>
              <input
                id={tagsId}
                value={tagsText}
                onChange={(e) => update({ tagsText: e.target.value })}
                placeholder="Your own tags, separated by commas"
                autoCapitalize="off"
                className="h-11 w-full rounded-full bg-foreground/[0.06] px-4 text-[0.9375rem] text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="input-tags"
              />
            </div>

            <div className="space-y-2 pt-1">
              {submitFailed && <p role="alert">Entry not saved. Your draft is still here. Try Save entry again.</p>}
              {phase !== 'idle' && <p role="status">{phase === 'finishing' ? 'Attaching your recording…' : 'Stop the microphone before saving.'}</p>}
              <Submit onPress={save} disabled={!content.trim() || submitting || phase !== 'idle'} testId="button-save">
                {submitting ? 'Saving…' : 'Save entry'}
              </Submit>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="flex min-h-11 w-full items-center justify-center rounded-full text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                data-testid="button-cancel"
              >
                Close draft
              </button>
            </div>
          </fieldset>
        </div>
      </DrawerContent>
    </Drawer>
  )
}