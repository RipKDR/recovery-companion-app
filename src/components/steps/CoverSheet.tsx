import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type ReactNode } from 'react'
import { ImagePlus, PenLine } from 'lucide-react'
import { FIELD } from '@/components/ui/field-styles'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { FieldProblem } from '@/components/ui/form-sheet'
import { Question, Submit } from '@/components/home/check-in-kit'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { DEFAULT_COVER } from '@/store/step-books'
import type { BookCover } from '@/store/types'
import { BookObject, CoverFace } from './BookObject'
import { COVER_COLOURS, PATTERNS, coverPaint, isCustomColour, patternId } from './catalogue'
import { DrawingPad } from './DrawingPad'
import { Pattern } from './Pattern'
import { MAX_PHOTO_BYTES, kindOf, preparePhoto, usePicture, type Picture, type PictureChange } from './picture'
import { SHORT, useSeen } from './use-seen'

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
const TAB =
  'min-h-11 rounded-full px-1 text-[0.8125rem] font-semibold data-[state=active]:bg-foreground data-[state=active]:text-background data-[state=active]:shadow-none'

/** "Make it yours": a live book above four short sets of choices, with the save action always in reach. */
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
  const seen = useSeen()
  const short = seen.height < SHORT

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

  const submit = () => (dressing ? void save(() => onSubmit(cover, change)) : setDressing(true))

  return (
    // Sized from what can be seen, so the library's own keyboard handling is left off: it leaves the sheet stuck short.
    <Drawer open={open} onOpenChange={(next) => !working.current && onOpenChange(next)} repositionInputs={false}>
      <DrawerContent
        className="rc-cover-sheet overflow-hidden rounded-t-[1.75rem] border-border/80 bg-background"
        style={{ bottom: seen.below, height: dressing ? seen.height * 0.95 : undefined, maxHeight: seen.height * 0.95, '--seen': `${seen.height}px` } as CSSProperties}
      >
        <div className={cn('shrink-0 px-6 pt-3', dressing && short && 'sr-only')}>
          <p className="text-[0.8125rem] font-semibold text-muted-foreground">{eyebrow}</p>
          <DrawerTitle className="mt-1 font-serif text-[1.5rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">
            {title}
          </DrawerTitle>
          <DrawerDescription className={dressing ? 'sr-only' : 'mt-2 text-base text-muted-foreground'}>
            {dressing ? description : ask?.description}
          </DrawerDescription>
        </div>

        {!dressing && ask ? (
          <div className="min-h-0 space-y-5 overflow-y-auto px-6 py-5">
            {ask.note}
            <button type="button" className={cn(SECOND, 'w-full')} onClick={() => void save(ask.onSkip)} disabled={busy} data-testid="button-plain-cover">
              Start with a plain cover
            </button>
            {problem && <FieldProblem id={problemId}>{problem}</FieldProblem>}
          </div>
        ) : drawing ? (
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-3" data-vaul-no-drag="" data-testid="cover-editor">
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
            {problem && <FieldProblem id={problemId}>{problem}</FieldProblem>}
          </div>
        ) : (
        <Tabs defaultValue="words" className="rc-cover-tabbed flex min-h-0 flex-1 flex-col" data-short={short || undefined} data-testid="cover-editor">
          <div className="rc-cover-preview flex shrink-0 justify-center py-2" data-testid="cover-preview">
            <BookObject cover={cover} picture={picture} />
          </div>
          <TabsList className="rc-cover-tabs mx-6 grid h-[3.25rem] shrink-0 grid-cols-4 rounded-full bg-foreground/[0.06] p-1" aria-label="Cover choices">
            <TabsTrigger value="words" className={TAB} data-testid="tab-cover-words">Words</TabsTrigger>
            <TabsTrigger value="colour" className={TAB} data-testid="tab-cover-colour">Colour</TabsTrigger>
            <TabsTrigger value="stamp" className={TAB} data-testid="tab-cover-stamp">Stamp</TabsTrigger>
            <TabsTrigger value="picture" className={TAB} data-testid="tab-cover-picture">Picture</TabsTrigger>
          </TabsList>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-4" data-vaul-no-drag="">
            <TabsContent value="words" className="space-y-5">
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
            </TabsContent>

            <TabsContent value="colour">
              <fieldset>
                <legend className="mb-2.5 text-[0.9375rem] font-semibold text-foreground">Cloth and leather</legend>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-1">
                  {COVER_COLOURS.map((item) => (
                    <label key={item.id} className="relative flex h-[44px] cursor-pointer items-center justify-center" title={item.name}>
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
                        className="block size-9 rounded-full border-2 border-foreground/40 peer-checked:outline-2 peer-checked:outline-offset-2 peer-checked:outline-foreground peer-checked:outline peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-4 peer-focus-visible:ring-offset-background"
                        style={{ backgroundColor: item.hex }}
                      />
                    </label>
                  ))}
                </div>
                <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold text-foreground">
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
            </TabsContent>

            <TabsContent value="stamp">
              <fieldset>
                <legend className="mb-2.5 text-[0.9375rem] font-semibold text-foreground">Pressed into the cover</legend>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-x-2 gap-y-3">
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
                        className="relative block h-[72px] w-[52px] overflow-hidden rounded-[3px] peer-checked:outline peer-checked:outline-2 peer-checked:outline-offset-2 peer-checked:outline-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-4 peer-focus-visible:ring-offset-background"
                        style={{ backgroundColor: paint.hex }}
                        aria-hidden="true"
                      >
                        <Pattern id={item.id} ink={paint.light ? 'rgba(46,34,20,.62)' : 'rgba(255,240,212,.62)'} />
                      </span>
                      <span className="text-xs leading-tight text-foreground [overflow-wrap:anywhere]">{item.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </TabsContent>

            <TabsContent value="picture">
              <p className="text-[0.9375rem] font-semibold text-foreground">Your own photo or drawing</p>
              <p className="mt-1 text-sm text-muted-foreground">
                It stays on this phone, and where a photo was taken is left out.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <label className={cn(SECOND, 'flex-1 basis-36 whitespace-nowrap px-3')}>
                  <ImagePlus className="size-4 shrink-0" aria-hidden="true" />
                  Add a photo
                  <input type="file" accept="image/*" className="sr-only" onChange={(event) => void choosePhoto(event)} data-testid="input-cover-photo" />
                </label>
                <button
                  type="button"
                  className={cn(SECOND, 'flex-1 basis-36 whitespace-nowrap px-3')}
                  onClick={() => {
                    setDrawingBase(picture?.kind === 'drawing' ? picture.url : undefined)
                    setDrawing(true)
                  }}
                  data-testid="button-draw"
                >
                  <PenLine className="size-4 shrink-0" aria-hidden="true" />
                  Draw on it
                </button>
              </div>
              {(picture || change.kind === 'new') && (
                <button
                  type="button"
                  className="mt-1 flex min-h-11 items-center text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4"
                  onClick={() => setChange({ kind: 'none' })}
                  data-testid="button-remove-picture"
                >
                  Take the picture off
                </button>
              )}
            </TabsContent>
            {problem && <div className="pt-4"><FieldProblem id={problemId}>{problem}</FieldProblem></div>}
          </div>
        </Tabs>
        )}

        <div className="flex shrink-0 items-center gap-2 border-t border-border/70 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2">
          <button
            type="button"
            onClick={() => !working.current && onOpenChange(false)}
            className="flex min-h-12 shrink-0 items-center justify-center rounded-full px-3 text-[0.9375rem] font-medium text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            data-testid="button-cancel-cover"
          >
            Cancel
          </button>
          <div className="min-w-0 flex-1">
            {drawing ? (
              <Submit onPress={() => setDrawing(false)} testId="button-done-drawing">
                Done drawing
              </Submit>
            ) : (
              <Submit onPress={submit} disabled={busy} testId="button-save-cover">
                {busy ? 'Saving…' : dressing ? submitLabel : 'Choose its cover'}
              </Submit>
            )}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
