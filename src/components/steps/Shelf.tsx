import { memo } from 'react'
import { Plus } from 'lucide-react'
import { PAGE_TITLE } from '@/components/ui/page-title'
import { cn } from '@/lib/utils'
import type { StepBook } from '@/store/types'
import { BookObject } from './BookObject'
import { startedOn, upTo, writtenCount } from './catalogue'
import { usePicture } from './picture'
import { stepProgress } from './use-step-progress'

interface ShelfProps {
  books: StepBook[]
  openBookId: string
  /** While a book is being read the shelf keeps its place, out of sight and not redrawn. */
  hidden: boolean
  shared: boolean
  /** A book that has just been started, to drop into its place. */
  dropping: string | null
  onOpen: (bookId: string, from: HTMLElement, step?: number) => void
  onDress: (bookId: string) => void
  onStartNew?: () => void
}

/** One book you can take down: the object itself is the button. */
const Pick = memo(function Pick({
  book,
  size,
  drop,
  onOpen,
}: {
  book: StepBook
  size: 'rc-big' | 'rc-small'
  drop?: boolean
  onOpen: ShelfProps['onOpen']
}) {
  const picture = usePicture(book.cover.pictureId)
  return (
    <button
      type="button"
      onClick={(event) => onOpen(book.id, event.currentTarget)}
      className={cn('rc-pick', size, drop && 'rc-drop')}
      // Begins with the words on the cover, so asking for what is printed there by voice finds it.
      aria-label={`${[book.cover.title, book.cover.line].filter(Boolean).join(' ')}. Open this book. ${upTo(book)}. ${startedOn(book)}.`}
      data-book={book.id}
      data-testid={size === 'rc-big' ? 'book-open' : `book-${book.id}`}
    >
      <BookObject cover={book.cover} picture={picture} />
    </button>
  )
})

/**
 * Every book, the one being written largest and first, the earlier ones newest first along the shelf. One book stands
 * on its own plank; a dozen make rows.
 */
export const Shelf = memo(
  function Shelf({ books, openBookId, hidden, shared, dropping, onOpen, onDress, onStartNew }: ShelfProps) {
    const current = books.find((book) => book.id === openBookId)
    const earlier = books.filter((book) => book.id !== openBookId).reverse()
    if (!current) return null
    const step = stepProgress(current.answers, current.signoffs).current.number
    const begun = writtenCount(current) > 0

    return (
      <div
        className="mx-auto min-h-dvh max-w-2xl px-[min(1.5rem,6vw)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 [overflow-wrap:anywhere]"
        hidden={hidden}
        data-testid="shelf"
      >
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h1
            id="shelf-heading"
            tabIndex={-1}
            className={cn(PAGE_TITLE, 'focus:outline-none')}
          >
            Step work
          </h1>
          {shared && <p className="text-[0.8125rem] text-muted-foreground">Shared with your sponsor</p>}
        </header>

        <section aria-label="The book you’re writing in" className={onStartNew ? 'mt-3' : 'mt-[clamp(1.25rem,calc(30dvh-10rem),5rem)]'}>
          <Pick key={current.id} book={current} size="rc-big" drop={dropping === current.id} onOpen={onOpen} />
          <div className="rc-ledge" aria-hidden="true" />
          <div className="mt-4 text-center">
            <p className="text-balance font-serif text-[min(1.625rem,8vw)] font-medium leading-snug text-foreground" data-testid="book-up-to">
              {onStartNew ? upTo(current) : 'Your first book'}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{onStartNew ? startedOn(current) : 'One question at a time.'}</p>
          </div>
          <div className="mx-auto mt-5 flex max-w-md flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={(event) => {
                const book = event.currentTarget.closest('section')?.querySelector<HTMLElement>('[data-book]')
                if (book) onOpen(current.id, book, step)
              }}
              className="flex min-h-12 flex-1 basis-32 items-center justify-center rounded-full bg-foreground px-3 text-[0.9375rem] font-semibold text-background transition-[background-color,transform] duration-150 hover:bg-foreground/90 active:scale-[0.98]"
              data-testid="shelf-continue"
            >
              {begun ? `Carry on with step ${step}` : `Start step ${step}`}
            </button>
            <button
              type="button"
              onClick={() => onDress(current.id)}
              className="min-h-12 max-w-full rounded-full border border-card-border bg-card px-[min(1rem,4vw)] text-[0.9375rem] font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-muted active:scale-[0.98]"
              data-testid="button-dress"
            >
              Change cover
            </button>
          </div>
        </section>

        {earlier.length > 0 && (
          <section aria-labelledby="earlier-books" className="mt-7" data-testid="earlier-books">
            <h2 id="earlier-books" className="border-t border-border/70 pt-5 text-[1.0625rem] font-semibold text-foreground">
              On the shelf
            </h2>
            {/* One row that runs off the side, so it shows there is more and no book is left half under the bottom bar. */}
            <ul className="-mx-[min(1.5rem,6vw)] mt-1 flex snap-x scroll-px-4 overflow-x-auto overscroll-x-contain px-4 pb-1">
              {earlier.map((book) => (
                <li key={book.id} className="flex w-[7.25rem] shrink-0 snap-start flex-col">
                  <Pick book={book} size="rc-small" onOpen={onOpen} />
                  <div className="rc-ledge" aria-hidden="true" />
                  <p className="mx-2 mt-4 line-clamp-2 text-[0.9375rem] font-semibold leading-snug text-foreground [overflow-wrap:anywhere]">
                    {book.cover.title}
                  </p>
                  <p className="mx-2 mt-1 text-[0.8125rem] leading-snug text-muted-foreground">{upTo(book)}</p>
                  <p className="mx-2 text-[0.8125rem] leading-snug text-muted-foreground">{startedOn(book)}</p>
                  <button
                    type="button"
                    onClick={() => onDress(book.id)}
                    className="-ml-1 mt-auto flex min-h-11 items-center self-start rounded-full px-3 text-sm font-semibold text-foreground underline decoration-foreground/30 underline-offset-4"
                    aria-label={`Cover of ${book.cover.title}`}
                    data-testid={`button-cover-${book.id}`}
                  >
                    Cover
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {onStartNew && (
          <button
            type="button"
            onClick={onStartNew}
            className="mt-5 flex min-h-16 w-full items-center gap-4 rounded-2xl border border-dashed border-muted-foreground bg-card px-4 py-3 text-left transition-[background-color,transform] duration-150 hover:bg-muted active:scale-[0.99]"
            data-testid="button-start-book"
          >
            <Plus className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <span className="block text-[0.9375rem] font-semibold text-foreground">Start a new book</span>
              <span className="mt-0.5 block text-sm text-muted-foreground">Go through the steps again. This one stays as it is.</span>
            </span>
          </button>
        )}
      </div>
    )
  },
  (before, after) => before.hidden && after.hidden,
)
