import { useId, useState } from 'react'
import { Ellipsis, Pause, Play } from 'lucide-react'
import { ConfirmSheet } from '@/components/ui/confirm-sheet'
import { Slider } from '@/components/ui/slider'
import { haptics } from '@/lib/haptics'
import { downloadBlob } from '@/lib/export'
import { deleteMedia } from '@/lib/media'
import { formatDuration } from '@/lib/voice'
import { markVoiceRemoved } from '@/lib/voice-link/collect'
import { saveOrRevert, useRecoveryStore, type VoiceNote } from '@/store'
import { LazyHead, LazyPerson } from '@/components/avatar/lazy'
import { initialsOf } from '@/components/avatar/friends'
import { keepLook, useFriends } from '@/components/avatar/useFriends'
import { useReduceMotion } from '@/lib/motion'
import { keytagLabel, type KeytagSpec } from '@/components/home/keytags'
import { useBackCloses } from './useBackCloses'
import type { Recording, VoicePlayer } from './useVoices'

function recordingName(blob: Blob): string {
  const subtype = blob.type.split('/')[1]?.split(';')[0]?.toLowerCase() ?? ''
  const extension = ({ mp4: 'm4a', mpeg: 'mp3', 'x-caf': 'caf' } as Record<string, string>)[subtype] ?? subtype
  return `voice-note.${/^[a-z0-9]+$/.test(extension) ? extension : 'audio'}`
}

function when(iso: string) {
  const date = new Date(iso)
  return date.toLocaleDateString('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
  })
}

interface VoiceListProps {
  /** Newest first. */
  notes: VoiceNote[]
  player: VoicePlayer
  recordings: ReadonlyMap<string, Recording>
  /** Where a note can be moved to. */
  tags: KeytagSpec[]
  /** The note whose person is already on show above the list, so its row does not show them twice. */
  stageId?: string | null
  /** Said aloud after a move or removal. The row is gone by then, so the parent also takes focus. */
  onGone: (message: string) => void
}

/** The voices on one keytag: who, when, how long, and a way to hear any part again. */
export function VoiceList({ notes, player, recordings, tags, stageId, onGone }: VoiceListProps) {
  const { friendOf } = useFriends()
  const reduce = useReduceMotion()
  const [options, setOptions] = useState<string | null>(null)
  // Kept after the sheet closes, so its words don't change while it slides away.
  const [removing, setRemoving] = useState<VoiceNote | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState('')
  const [saveProblem, setSaveProblem] = useState('')
  const [removed, setRemoved] = useState(false)
  const baseId = useId()
  useBackCloses(confirming, () => setConfirming(false))

  const move = (note: VoiceNote, tag: KeytagSpec) => {
    haptics.light()
    if (player.activeId === note.id) player.stop()
    setOptions(null)
    useRecoveryStore.getState().updateVoiceNote(note.id, { tagId: tag.id })
    onGone(`Moved to your ${keytagLabel(tag)} keytag.`)
  }

  const remove = async () => {
    if (!removing) return
    if (player.activeId === removing.id) player.stop()
    const saved = await saveOrRevert(() => {
      const friend = friendOf(removing)
      if (friend && friend.looks.length > 1) keepLook(friend, friend.look)
      useRecoveryStore.getState().removeVoiceNote(removing.id)
    })
    if (!saved) {
      setError('This phone couldn’t save that. Try again.')
      return
    }
    // A removed remote voice has its own tombstone: it must never be fetched back.
    markVoiceRemoved(removing)
    // The record goes first: a recording with no record is harmless, a record with no recording is not.
    await deleteMedia(removing.mediaId).catch(() => {})
    setRemoved(true)
    setConfirming(false)
  }

  return (
    <>
      <ul className="divide-y divide-border/70">
        {notes.map((note) => {
          const recording = recordings.get(note.mediaId)
          const active = player.activeId === note.id
          const playing = active && player.playing
          const at = active ? player.time : 0
          const missing = recording === 'missing'
          const friend = friendOf(note)
          const look = friend?.look
          const Icon = playing ? Pause : Play
          const panel = `${baseId}-${note.id}`
          return (
            <li key={note.id} className="py-3" data-testid={`voice-${note.id}`}>
              {/* Wraps at large text sizes rather than squeezing the name into a sliver. */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => player.toggle(note)}
                  disabled={missing}
                  aria-label={`${playing ? 'Pause' : 'Play'} ${note.from}’s voice from ${when(note.receivedAtISO)}`}
                  className={`relative flex shrink-0 items-center justify-center rounded-full transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${friend ? 'face-disc size-14 disabled:opacity-50' : 'size-11 bg-foreground text-background disabled:bg-foreground/20'}`}
                  data-testid={`play-${note.id}`}
                >
                  {friend ? (
                    <>
                      {look ? <LazyHead look={look} view="66 -26 300 300" className="size-full rounded-full" /> : <span className="font-serif text-xl font-medium text-foreground" aria-hidden="true">{initialsOf(friend.name)}</span>}
                      <span className="absolute -bottom-0.5 -right-1 grid size-6 place-items-center rounded-full bg-foreground text-background ring-2 ring-background">
                        <Icon className="size-3" fill="currentColor" aria-hidden="true" />
                      </span>
                    </>
                  ) : (
                    <Icon className={`h-4 w-4 ${playing ? '' : 'ml-0.5'}`} fill="currentColor" aria-hidden="true" />
                  )}
                </button>
                <div className="min-w-0 flex-1 basis-32 [overflow-wrap:anywhere]">
                  <p className="text-base font-semibold leading-snug text-foreground">{note.from}</p>
                  <p className="text-sm text-muted-foreground">
                    {when(note.receivedAtISO)} · {formatDuration(note.duration)}
                    {!note.heardAtISO && !missing && <span className="font-semibold text-foreground"> · Not heard yet</span>}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOptions(options === note.id ? null : note.id)}
                  aria-expanded={options === note.id}
                  aria-controls={panel}
                  aria-label={`Move or remove ${note.from}’s voice`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground aria-expanded:bg-foreground/[0.08] aria-expanded:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  data-testid={`options-${note.id}`}
                >
                  <Ellipsis className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {missing && (
                <p className="mt-2 text-sm text-foreground" data-testid={`missing-${note.id}`}>
                  This recording is missing from this phone.
                </p>
              )}
              {look && active && !missing && stageId !== note.id && (
                <div className="person-wall mt-3 h-44 overflow-hidden rounded-2xl">
                  <LazyPerson look={look} view="-6 -26 440 400" moves={!reduce} playing={playing} loudness={player.loudness} className="h-full w-full" />
                </div>
              )}
              {/* Only for the one in hand, so swiping past the others can't start or stop anything. */}
              {!missing && active && (
                <Slider
                  value={[Math.min(at, note.duration)]}
                  min={0}
                  max={note.duration}
                  step={0.1}
                  // Vertical drags still scroll the sheet and close it.
                  onPointerDown={(event) => event.stopPropagation()}
                  onValueChange={([next]) => next !== undefined && player.seek(note, next)}
                  thumbLabel={`Position in ${note.from}’s voice`}
                  valueText={`${formatDuration(at)} of ${formatDuration(note.duration)}`}
                  // Up and down still scrolls; only a sideways drag scrubs.
                  className="voice-scrubber mt-1 h-11 touch-pan-y"
                  trackClassName="h-1 bg-foreground/[0.16]"
                  rangeClassName="bg-foreground"
                />
              )}
              {player.failedId === note.id && (
                <div className="mt-2">
                  <p role="status" className="text-sm text-foreground">This phone couldn’t play this recording.</p>
                  {recording && recording !== 'missing' && (
                    <button
                      type="button"
                      aria-label={`Save ${note.from}’s voice as a file`}
                      onClick={() => {
                        setSaveProblem('')
                        void downloadBlob(recording.blob, recordingName(recording.blob)).catch(() => setSaveProblem('This phone couldn’t save the file.'))
                      }}
                      className="flex min-h-11 items-center text-sm font-semibold text-foreground underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      data-testid={`save-${note.id}`}
                    >
                      Save the recording
                    </button>
                  )}
                  {saveProblem && <p role="status" className="text-sm text-foreground">{saveProblem}</p>}
                </div>
              )}

              <div id={panel} hidden={options !== note.id}>
                {tags.some((tag) => tag.id !== note.tagId) && (
                  <div role="group" aria-label="Hang it on another keytag" className="mt-2">
                    <p aria-hidden="true" className="text-sm text-muted-foreground">Hang it on another keytag</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {tags.filter((tag) => tag.id !== note.tagId).map((tag) => (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => move(note, tag)}
                          className="flex min-h-11 items-center gap-2 rounded-full border border-border px-3.5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          data-testid={`move-${note.id}-${tag.id}`}
                        >
                          <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full border border-foreground/25" style={{ background: tag.colour }} />
                          {keytagLabel(tag)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setError('')
                    setRemoved(false)
                    setRemoving(note)
                    setConfirming(true)
                  }}
                  className="mt-2 flex min-h-11 items-center rounded-full text-[0.9375rem] font-semibold text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  data-testid={`remove-${note.id}`}
                >
                  Remove this voice
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title={`Remove ${removing?.from ?? ''}’s voice?`}
        description="The recording is deleted from this phone. It can’t be brought back."
        confirmLabel="Remove"
        cancelLabel="Keep it"
        onConfirm={() => void remove()}
        error={error}
        onCloseAutoFocus={(event) => {
          if (!removed) return
          event.preventDefault()
          onGone('Removed.')
        }}
        testId="voice-remove-sheet"
        confirmTestId="button-confirm-remove-voice"
      />
    </>
  )
}
