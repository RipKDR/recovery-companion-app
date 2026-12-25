import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { ImagePlus, PenLine } from 'lucide-react'
import { FIELD } from '@/components/ui/field-styles'
import { FieldProblem, FormSheet } from '@/components/ui/form-sheet'
import { Question } from '@/components/home/check-in-kit'
import { cn } from '@/lib/utils'
import { DEFAULT_COVER } from '@/store/step-books'
import type { BookCover } from '@/store/types'
import { BookObject, CoverFace } from './BookObject'
import { COVER_COLOURS, PATTERNS, coverPaint, isCustomColour, patternId } from './catalogue'
import { DrawingPad } from './DrawingPad'
import { Pattern } from './Pattern'
import { MAX_PHOTO_BYTES, kindOf, preparePhoto, usePicture, type Picture, type PictureChange } from './picture'

interface CoverSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: BookCover
  eyebrow: string
  title: string
  description: ReactNode
  submitLabel: string
  /** False when it did not save; the sheet stays, with what they chose. */
  onSubmit: (cover: BookCover, picture: PictureChange) => Promise<boolean>
  /** Offers to take an older book off the shelf. */
  onRemove?: () => void
  /** A short first page, before the cover: what is about to happen, and a way past choosing. */
  ask?: { note: ReactNode; description: ReactNode; onSkip: () => Promise<boolean> }
}

const SECOND =
  'flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-foreground/[0.07] px-5 text-[0.9375rem] font-semibold text-foreground transition-colors hover:bg-foreground/[0.1] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring'
const PROBLEM = "That didn't save. Check free space and try again."

/** "Make it yours": the words, cloth, stamp and picture on the front, shown on the book as they change. */
export function CoverSheet({ open, onOpenChange, initial, eyebrow, title, description, submitLabel, onSubmit, onRemove, ask }: CoverSheetProps) {
  const [words, setWords] = useState({ title: initial.title, line: initial.line ?? '' })
  const [colour, setColour] = useState(initial.colour)
  const [pattern, setPattern] = useState(patternId(initial.pattern))
  const [change, setChange] = useState<PictureChange>({ kind: 'keep' })
  const [dressing, setDressing] = useState(!ask)
  const [drawing, setDrawing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const working = useRef(false)
  const titleId = useId()
  const lineId = useId()
  const problemId = useId()

  const kept = usePicture(initial.pictureId)
  const fresh = useMemo<Picture | null>(
    () => (change.kind === 'new' ? { url: URL.createObjectURL(change.blob), kind: kindOf(change.blob) } : null),
    [change],
  )
  useEffect(() => () => {
    if (fresh) URL.revokeObjectURL(fresh.url)
  }, [fresh])
  const picture = change.kind === 'keep' ? kept : fresh

  // The drawing to carry on with is the one that was there when the pad opened, not each new stroke of it.
  const [drawingBase, setDrawingBase] = useState<string>()

  const cover: BookCover = {
    title: words.title.trim() || DEFAULT_COVER.title,
    ...(words.line.trim() ? { line: words.line.trim() } : {}),
    colour,
    ...(pattern === 'none' ? {} : { pattern }),
    ...(initial.pictureId ? { pictureId: initial.pictureId } : {}),
  }
  const paint = coverPaint(colour)

  const save = async (action: () => Promise<boolean>) => {
    // A second tap while the first is still writing must not make a second book.
    if (working.current) return
    working.current = true
    setBusy(true)
    setProblem('')
    const saved = await action().catch(() => false)
    setBusy(false)
    // Saved, the sheet is on its way out: it stays shut to taps while it slides, or a slow second tap saves again.
    if (saved) return
    working.current = false
    setProblem(PROBLEM)
  }

  const choosePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // So choosing the same file again is noticed.
    event.target.value = ''
    if (!file) return
    setProblem('')
    if (file.size > MAX_PHOTO_BYTES) return setProblem('That picture is over 25 MB. Choose a smaller one.')
    try {
      setChange({ kind: 'new', blob: await preparePhoto(file) })
    } catch {
      setProblem("That file didn't open as a picture.")
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={(next) => !working.current && onOpenChange(next)}
      eyebrow={eyebrow}
      title={title}
      description={dressing ? description : ask?.description}
      submitLabel={busy ? 'Saving…' : dressing ? submitLabel : 'Choose its cover'}
      onSubmit={() => (dressing ? void save(() => onSubmit(cover, change)) : setDressing(true))}
      submitDisabled={busy}
      submitTestId="button-save-cover"
      cancelTestId="button-cancel-cover"
    >
      {!dressing && ask ? (
        <>
          {ask.note}
          <button type="button" className={cn(SECOND, 'w-full')} onClick={() => void save(ask.onSkip)} disabled={busy} data-testid="button-plain-cover">
            Start with a plain cover
          </button>
          {problem && <FieldProblem id={problemId}>{problem}</FieldProblem>}
        </>
      ) : (
        <div className="space-y-7 [&_input]:scroll-mt-48" data-testid="cover-editor">
          {drawing ? (
            <>
              <DrawingPad
                under={<CoverFace cover={{ ...cover, title: '' }} picture={null} label={false} />}
                over={
                  <span className="rc-label">
                    <span className="rc-title">{cover.title}</span>
                    {cover.line && <span className="rc-subtitle">{cover.line}</span>}
                  </span>
                }
                baseUrl={drawingBase}
                onChange={(blob) => setChange(blob ? { kind: 'new', blob } : { kind: 'none' })}
              />
              <button type="button" className={cn(SECOND, 'w-full')} onClick={() => setDrawing(false)} data-testid="button-done-drawing">
                Done drawing
              </button>
            </>
          ) : (
            // Stays in view while they choose, so every tap shows on the book. Not on a screen too short to spare the room.
            <div
              className="z-10 -mx-6 -mb-3 flex justify-center bg-background py-3 [--w:min(28vw,7.5rem)] [@media(min-height:560px)]:sticky [@media(min-height:560px)]:-top-5"
              data-testid="cover-preview"
            >
              <BookObject cover={cover} picture={picture} />
            </div>
          )}

          <div className="space-y-2.5">
            <Question htmlFor={titleId}>Title</Question>
            <input
              id={titleId}
              className={FIELD}
              value={words.title}
              maxLength={60}
              onChange={(event) => setWords((now) => ({ ...now, title: event.target.value }))}
              data-testid="input-cover-title"
            />
          </div>
          <div className="space-y-2.5">
            <Question htmlFor={lineId}>A second line, if you like</Question>
            <input
              id={lineId}
              className={FIELD}
              value={words.line}
              maxLength={80}
              onChange={(event) => setWords((now) => ({ ...now, line: event.target.value }))}
              data-testid="input-cover-line"
            />
          </div>

          <fieldset>
            <legend className="mb-2.5 text-[0.9375rem] font-semibold text-foreground">Cloth and leather</legend>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1">
              {COVER_COLOURS.map((item) => (
                <label key={item.id} className="relative flex h-11 cursor-pointer items-center justify-center" title={item.name}>
                  <input
                    type="radio"
                    name="cover-colour"
                    className="peer sr-only"
                    checked={colour === item.id}
                    onChange={() => setColour(item.id)}
                    aria-label={item.name}
                    data-testid={`cover-colour-${item.id}`}
                  />
                  <span
                    className="block size-9 rounded-full border border-foreground/30 peer-checked:outline-2 peer-checked:outline-offset-2 peer-checked:outline-foreground peer-checked:outline peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-4 peer-focus-visible:ring-offset-background"
                    style={{ backgroundColor: item.hex }}
                  />
                </label>
              ))}
            </div>
            <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-foreground" data-vaul-no-drag="">
              <input
                type="color"
                value={isCustomColour(colour) ? colour : paint.hex}
                onChange={(event) => setColour(event.target.value)}
                className="h-11 w-14 cursor-pointer rounded-lg border border-border bg-transparent p-1"
                data-testid="input-cover-colour"
              />
              Any colour you like
            </label>
          </fieldset>

          <fieldset>
            <legend className="mb-2.5 text-[0.9375rem] font-semibold text-foreground">Stamp</legend>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))] gap-x-2 gap-y-3">
              {PATTERNS.map((item) => (
                <label key={item.id} className="relative flex min-w-0 cursor-pointer flex-col items-center gap-1.5 text-center">
                  <input
                    type="radio"
                    name="cover-pattern"
                    className="peer sr-only"
                    checked={pattern === item.id}
                    onChange={() => setPattern(item.id)}
                    data-testid={`cover-pattern-${item.id}`}
                  />
                  <span
                    className="relative block h-[4.5rem] w-[3.25rem] overflow-hidden rounded-[3px] peer-checked:outline peer-checked:outline-2 peer-checked:outline-offset-2 peer-checked:outline-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-4 peer-focus-visible:ring-offset-background"
                    style={{ backgroundColor: paint.hex }}
                    aria-hidden="true"
                  >
                    <Pattern id={item.id} ink={paint.light ? 'rgba(46,34,20,.55)' : 'rgba(255,240,212,.55)'} />
                  </span>
                  <span className="text-xs leading-tight text-muted-foreground [overflow-wrap:anywhere]">{item.name}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <p className="text-[0.9375rem] font-semibold text-foreground">A picture</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Your own photo or drawing. It stays on this phone, and where a photo was taken is left out.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className={cn(SECOND, 'flex-1 basis-36')}>
                <ImagePlus className="size-4 shrink-0" aria-hidden="true" />
                Add a photo
                <input type="file" accept="image/*" className="sr-only" onChange={(event) => void choosePhoto(event)} data-testid="input-cover-photo" />
              </label>
              <button
                type="button"
                className={cn(SECOND, 'flex-1 basis-36')}
                onClick={() => {
                  setDrawingBase(picture?.kind === 'drawing' ? picture.url : undefined)
                  setDrawing(true)
                }}
                disabled={drawing}
                data-testid="button-draw"
              >
                <PenLine className="size-4 shrink-0" aria-hidden="true" />
                Draw on it
              </button>
            </div>
            {(picture || change.kind === 'new') && !drawing && (
              <button
                type="button"
                className="mt-1 flex min-h-11 items-center text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4"
                onClick={() => setChange({ kind: 'none' })}
                data-testid="button-remove-picture"
              >
                Take the picture off
              </button>
            )}
          </div>

          {problem && <FieldProblem id={problemId}>{problem}</FieldProblem>}

          {onRemove && (
            <div className="border-t border-border/70 pt-3">
              <button
                type="button"
                onClick={onRemove}
                className="delete-contrast flex min-h-11 items-center text-sm font-semibold"
                data-testid="button-remove-book"
              >
                Remove this book
              </button>
            </div>
          )}
        </div>
      )}
    </FormSheet>
  )
}
