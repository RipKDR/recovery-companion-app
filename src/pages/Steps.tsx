import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BookOpener, type Box } from '@/components/steps/BookOpener'
import { BookReader } from '@/components/steps/BookReader'
import { answerCount, unusedColour, writtenCount } from '@/components/steps/catalogue'
import { CoverSheet } from '@/components/steps/CoverSheet'
import { removeBook, saveCover, startBook, type PictureChange } from '@/components/steps/picture'
import { Shelf } from '@/components/steps/Shelf'
import { hasSignoff } from '@/components/steps/signoff'
import { ConfirmSheet } from '@/components/ui/confirm-sheet'
import { useReduceMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { loadStepContent } from '@/lib/content-loader'
import { useRecoveryStore } from '@/store'
import { allBooks, DEFAULT_COVER, FIRST_BOOK } from '@/store/step-books'
import type { BookCover, StepBook } from '@/store/types'

/** What is being read. Kept in the history entry too, so Back closes the book and a reload comes back to it. */
interface Reading {
  bookId: string
  /** Null is the contents page. */
  step: number | null
}

function readHistory(): Reading | null {
  const state: unknown = window.history.state
  if (typeof state !== 'object' || state === null || !('rcBook' in state) || typeof state.rcBook !== 'string') return null
  return { bookId: state.rcBook, step: 'rcStep' in state && typeof state.rcStep === 'number' ? state.rcStep : null }
}

const historyFor = ({ bookId, step }: Reading, shelfScroll: number) => ({ rcBook: bookId, rcStep: step, rcShelfScroll: shelfScroll })

function readShelfScroll(): number {
  const state: unknown = window.history.state
  if (typeof state !== 'object' || state === null || !('rcShelfScroll' in state)) return 0
  return typeof state.rcShelfScroll === 'number' && Number.isFinite(state.rcShelfScroll) ? Math.max(0, state.rcShelfScroll) : 0
}

/** The sheet over the shelf or the book. Kept after closing so it can slide away with its words still in it. */
type Sheet = { kind: 'dress' | 'remove'; book: StepBook } | { kind: 'new'; book: StepBook }

export default function Steps() {
  const stepAnswers = useRecoveryStore((s) => s.stepAnswers)
  const lastStepQuestion = useRecoveryStore((s) => s.lastStepQuestion)
  const stepBooks = useRecoveryStore((s) => s.stepBooks)
  const openBookId = useRecoveryStore((s) => s.openBookId)
  const sponsorLink = useRecoveryStore((s) => s.sponsorLink)
  const books = useMemo(
    () => allBooks({ stepAnswers, lastStepQuestion, stepBooks, openBookId }),
    [stepAnswers, lastStepQuestion, stepBooks, openBookId],
  )
  // Older links send every answer as it is written, so they get the label. Reviewed links send only confirmed choices.
  const sharesAll = Boolean(sponsorLink && !sponsorLink.stopRequested && !sponsorLink.reviewedOnly)
  const reduce = useReduceMotion()

  const [reading, setReading] = useState<Reading | null>(readHistory)
  /** Set while the book is moving. `pages` says which of the shelf and the pages is underneath. */
  const [moving, setMoving] = useState<{ from: Box; closing: boolean; pages: boolean } | null>(null)
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetRound, setSheetRound] = useState(0)
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState('')
  const [dropping, setDropping] = useState<string | null>(null)

  const book = reading ? books.find((item) => item.id === reading.bookId) : undefined
  const showPages = Boolean(book) && (moving ? moving.pages : true)
  const readerVisible = Boolean(book && reading)

  // The reader has its own thumb controls and Talk trigger, so the app's bar never covers its paper.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.toggle('rc-reading', readerVisible)
    return () => root.classList.remove('rc-reading')
  }, [readerVisible])

  const readingRef = useRef(reading)
  const reduceRef = useRef(reduce)
  const place = useRef<{ from: Box | null; scroll: number }>({ from: null, scroll: readShelfScroll() })
  const dropTimer = useRef<number | undefined>(undefined)
  useLayoutEffect(() => {
    readingRef.current = reading
    reduceRef.current = reduce
  })

  const shut = useCallback(() => {
    const { from } = place.current
    if (reduceRef.current || !from) {
      setMoving(null)
      setReading(null)
    } else {
      setMoving((now) => (now ? { ...now, closing: true } : { from, closing: true, pages: true }))
    }
  }, [])

  const open = useCallback((bookId: string, from: HTMLElement, step?: number) => {
    if (readingRef.current) return
    window.clearTimeout(dropTimer.current)
    setDropping(null)
    const box = from.querySelector('.rc-book')?.getBoundingClientRect() ?? null
    const next = { bookId, step: step ?? null }
    // Asked for now, so the questions are on the page by the time the cover swings.
    if (step) void loadStepContent(step)
    place.current = { from: box, scroll: window.scrollY }
    window.history.pushState(historyFor(next, place.current.scroll), '')
    readingRef.current = next
    setReading(next)
    setMoving(box && !reduceRef.current ? { from: box, closing: false, pages: false } : null)
  }, [])

  // Back closes the book rather than leaving Steps; Forward opens it again.
  useEffect(() => {
    const restoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'
    const onPop = () => {
      if (window.location.pathname !== '/steps') return
      const next = readHistory()
      if (next) {
        setMoving(null)
        setReading(next)
      } else if (readingRef.current) {
        shut()
      }
    }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      window.clearTimeout(dropTimer.current)
      window.history.scrollRestoration = restoration
    }
  }, [shut])

  const close = useCallback(() => {
    if (readHistory()) window.history.back()
    else shut()
  }, [shut])

  const setStep = useCallback((step: number | null) => {
    const now = readingRef.current
    if (!now) return
    const next = { ...now, step }
    window.history.replaceState(historyFor(next, place.current.scroll), '')
    readingRef.current = next
    setReading(next)
  }, [])

  const onSwap = useCallback((pages: boolean) => setMoving((now) => (now && now.pages !== pages ? { ...now, pages } : now)), [])
  const movingRef = useRef(moving)
  useLayoutEffect(() => {
    movingRef.current = moving
  })
  const onDone = useCallback(() => {
    if (movingRef.current?.closing) setReading(null)
    setMoving(null)
  }, [])

  // The pages start at the top; the shelf comes back where it was left, with the book just read in focus.
  const sawPages = useRef(showPages)
  useLayoutEffect(() => {
    if (sawPages.current === showPages) return
    sawPages.current = showPages
    const top = showPages ? 0 : place.current.scroll
    window.scrollTo(0, top)
    // A tall shelf can be clamped to the reader's shorter document until its unhidden layout has settled.
    const frame = requestAnimationFrame(() => window.scrollTo(0, top))
    // Native history restoration can land after React's layout and frame work on Android WebView.
    const timer = window.setTimeout(() => window.scrollTo(0, top), 100)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [showPages])
  // Starts from the history entry, so closing after a reload still hands focus to the right book.
  const lastRead = useRef(reading?.bookId ?? null)
  useEffect(() => {
    if (reading) {
      lastRead.current = reading.bookId
      return
    }
    const last = lastRead.current
    if (!last) return
    lastRead.current = null
    const target = document.querySelector<HTMLElement>(`[data-book="${last}"]`)
    ;(target ?? document.getElementById('shelf-heading'))?.focus({ preventScroll: true })
  }, [reading])

  const show = (next: Sheet) => {
    setSheet(next)
    setSheetRound((round) => round + 1)
    setRemoveError('')
    setSheetOpen(true)
  }
  const dress = useCallback(
    (bookId: string) => {
      const found = allBooks(useRecoveryStore.getState()).find((item) => item.id === bookId)
      if (found) show({ kind: 'dress', book: found })
    },
    [],
  )
  const startNew = useCallback(() => {
    const state = useRecoveryStore.getState()
    const current = allBooks(state).find((item) => item.id === state.openBookId)
    if (current) show({ kind: 'new', book: current })
  }, [])
  const firstBlank = books.length === 1 && openBookId === FIRST_BOOK
    && writtenCount(books[0]) === 0 && !Object.values(books[0].signoffs ?? {}).some(hasSignoff)

  /** The new book drops onto the shelf, then opens. */
  const begin = async (cover: BookCover, picture: PictureChange) => {
    const id = await startBook(cover, picture)
    if (!id) return false
    setSheetOpen(false)
    place.current = { from: null, scroll: 0 }
    if (readingRef.current) close()
    window.scrollTo(0, 0)
    setDropping(id)
    dropTimer.current = window.setTimeout(
      () => {
        const target = document.querySelector<HTMLElement>(`[data-book="${id}"]`)
        if (target) open(id, target)
      },
      reduceRef.current ? 120 : 720,
    )
    return true
  }

  const remove = async () => {
    if (sheet?.kind !== 'remove' || removing) return
    setRemoving(true)
    const removed = await removeBook(sheet.book.id)
    setRemoving(false)
    if (!removed) return setRemoveError("That didn't save, so the book is still here. Check free space and try again.")
    setSheetOpen(false)
    if (readingRef.current?.bookId === sheet.book.id) {
      // Its reader is gone too. Clear it before Back, whose listener must not start a closing animation with no book.
      readingRef.current = null
      setReading(null)
      setMoving(null)
      if (readHistory()) window.history.back()
    }
  }

  const lost = sheet?.kind === 'remove' ? writtenCount(sheet.book) : 0
  const sponsorNote = sharesAll ? (
    <p className="border-l-2 border-foreground pl-4 text-[0.9375rem] leading-snug text-foreground" data-testid="new-book-sponsor">
      Your sponsor link sends what you write. Once you write in the new book, your sponsor will see it instead of this one.
    </p>
  ) : null

  return (
    <>
      <div className={cn('bg-background/70', reduce && reading === null && 'rc-fade')}>
        <Shelf
          books={books}
          openBookId={openBookId}
          hidden={showPages}
          shared={sharesAll}
          dropping={reduce ? null : dropping}
          onOpen={open}
          onDress={dress}
          onStartNew={firstBlank ? undefined : startNew}
        />
      </div>

      {readerVisible && book && reading && (
        <div className={reduce ? 'rc-fade' : undefined} data-testid="book-reader">
          <BookReader
            book={book}
            sharedWithSponsor={sharesAll && book.id === openBookId}
            visible={showPages}
            step={reading.step}
            onStep={setStep}
            onClose={close}
            onDress={() => dress(book.id)}
            onStartNew={book.id === openBookId && !firstBlank ? startNew : undefined}
          />
        </div>
      )}

      {moving && book && (
        <BookOpener cover={book.cover} from={moving.from} closing={moving.closing} onSwap={onSwap} onDone={onDone} />
      )}

      {sheet?.kind === 'dress' && (
        <CoverSheet
          key={sheetRound}
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          initial={sheet.book.cover}
          eyebrow="Your book"
          title="Change cover"
          description="What goes on the front."
          submitLabel="Keep this cover"
          onSubmit={async (cover, picture) => {
            const saved = await saveCover(sheet.book.id, cover, picture)
            if (saved) setSheetOpen(false)
            return saved
          }}
          onRemove={
            sheet.book.id === openBookId
              ? undefined
              : () => {
                  setSheetOpen(false)
                  show({ kind: 'remove', book: sheet.book })
                }
          }
        />
      )}

      {sheet?.kind === 'new' && (
        <CoverSheet
          key={sheetRound}
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          initial={{ ...DEFAULT_COVER, colour: unusedColour(books) }}
          eyebrow="Step work"
          title="Start a new book"
          description="Dress the new book. You can change this any time."
          submitLabel="Start this book"
          onSubmit={begin}
          ask={{
            description: 'The book you’re writing in goes on the shelf exactly as it is. The new one starts blank.',
            note: sponsorNote ?? (
              sponsorLink?.reviewedOnly && !sponsorLink.stopRequested ? (
                <p className="text-sm text-muted-foreground">Nothing in the new book is shared until you choose it.</p>
              ) : null
            ),
            onSkip: () => begin({ ...DEFAULT_COVER, colour: unusedColour(books) }, { kind: 'none' }),
          }}
        />
      )}

      <ConfirmSheet
        open={sheetOpen && sheet?.kind === 'remove'}
        onOpenChange={setSheetOpen}
        title="Remove this book?"
        description={
          sheet?.kind === 'remove'
            ? lost > 0
              ? `“${sheet.book.cover.title}” and ${lost === 1 ? 'its 1 answer' : `all ${answerCount(lost)} in it`} will be removed from this phone. This can’t be undone.`
              : `“${sheet.book.cover.title}” has no answers. The book and its cover will be removed from this phone.`
            : ''
        }
        confirmLabel="Remove the book"
        cancelLabel="Keep it"
        onConfirm={() => void remove()}
        busy={removing}
        busyLabel="Removing…"
        error={removeError}
        onCloseAutoFocus={(event) => {
          // The button that opened this may be gone with its book.
          event.preventDefault()
          document.getElementById('shelf-heading')?.focus({ preventScroll: true })
        }}
        testId="sheet-remove-book"
        confirmTestId="button-confirm-remove-book"
        cancelTestId="button-keep-book"
      />
    </>
  )
}
