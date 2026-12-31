import type { ComponentProps, ReactNode, Ref } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'wouter'
import { cn } from '@/lib/utils'

interface SectionProps {
  /** Id for the heading, so the section is labelled by it. */
  id: string
  label: string
  /** Right of the label: a count, a date. */
  meta?: ReactNode
  children: ReactNode
  className?: string
  testId?: string
  /**
   * Rows on one card under a small label, with a hairline between them, as in a settings list. Without it the section
   * is a hairline and a plain heading, with no card.
   */
  card?: boolean
  /** Lets a control elsewhere on the screen move focus to this heading. Not used with card. */
  headingRef?: Ref<HTMLHeadingElement>
}

/** A part of a screen: a hairline and a plain heading then content, or a small label then a card of rows. */
export function Section({ id, label, meta, children, className, testId, card = false, headingRef }: SectionProps) {
  if (card) {
    return (
      <section aria-labelledby={id} className={className} data-testid={testId}>
        <div className="over-scene mb-2.5 flex flex-wrap items-baseline justify-between gap-x-4 px-1">
          <h2 id={id} tabIndex={-1} className="scroll-mt-5 text-sm font-semibold tracking-[-0.01em] text-foreground">
            {label}
          </h2>
          {meta !== undefined && <div className="text-[0.8125rem] text-muted-foreground">{meta}</div>}
        </div>
        <div className="plate px-[min(1rem,5vw)] py-1 [&>*+*]:border-t [&>*+*]:border-border/60">{children}</div>
      </section>
    )
  }
  return (
    <section aria-labelledby={id} className={cn('border-t border-border/70 pt-5', className)} data-testid={testId}>
      <div className="over-scene mb-1.5 flex min-h-6 flex-wrap items-baseline justify-between gap-x-4">
        <h2
          id={id}
          ref={headingRef}
          tabIndex={headingRef ? -1 : undefined}
          className="scroll-mt-6 text-[1.0625rem] font-semibold tracking-[-0.01em] text-foreground"
        >
          {label}
        </h2>
        {meta !== undefined && <div className="text-[0.8125rem] text-muted-foreground">{meta}</div>}
      </div>
      {children}
    </section>
  )
}

/**
 * The leading mark of a row: a 40px disc in a 48px slot, the same slot a meeting's start time uses, so row text lines
 * up down the whole of Home. Both stop growing at a share of the screen, so large text keeps room for its words.
 * "strong" fills it, for the one row in a section that matters most.
 */
export function RowGlyph({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return (
    <span className="flex w-[min(3rem,15vw)] items-center">
      <span
        className={cn(
          'flex size-[min(2.5rem,12.5vw)] items-center justify-center rounded-full',
          strong ? 'bg-foreground text-background' : 'bg-primary/[0.09] text-primary',
        )}
      >
        {children}
      </span>
    </span>
  )
}

interface RowContentProps {
  leading?: ReactNode
  title: ReactNode
  detail?: ReactNode
  /** Replaces the chevron, e.g. a time or a status. */
  trailing?: ReactNode
}

/** Its gaps, padding and chevron stop growing at a share of the screen, so large text keeps room for whole words. */
const ROW =
  'row-action group -mx-[min(0.75rem,3.75vw)] flex min-h-14 w-[calc(100%+min(1.5rem,7.5vw))] items-center gap-[min(0.875rem,4.4vw)] rounded-2xl px-[min(0.75rem,3.75vw)] py-2.5 text-left transition-colors duration-150 hover:bg-primary/[0.05] active:bg-primary/10 focus-visible:outline-2 focus-visible:outline-offset-[-2px]'

function RowContent({ leading, title, detail, trailing }: RowContentProps) {
  return (
    <>
      {leading !== undefined && <span className="flex shrink-0 items-center justify-center">{leading}</span>}
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <span className="block text-[0.9375rem] font-semibold leading-snug tracking-[-0.01em] text-foreground">{title}</span>
        {detail !== undefined && <span className="mt-0.5 block text-pretty text-sm leading-snug text-muted-foreground">{detail}</span>}
      </span>
      {trailing ?? (
        <ChevronRight
          aria-hidden="true"
          className="size-[min(1rem,5vw)] shrink-0 text-muted-foreground transition-transform duration-150 motion-safe:group-hover:translate-x-0.5 group-focus-visible:text-foreground"
        />
      )}
    </>
  )
}

interface RowLinkProps extends RowContentProps {
  href: string
  testId?: string
}

/** A row that goes to another screen. */
export function RowLink({ href, testId, ...content }: RowLinkProps) {
  return (
    <Link href={href} className={ROW} data-testid={testId}>
      <RowContent {...content} />
    </Link>
  )
}

interface RowAnchorProps extends RowContentProps {
  href: string
  ariaLabel?: string
  testId?: string
  /** A web page: opens in a new tab, without handing it this page. */
  external?: boolean
}

/** A row that leaves the app: a phone call, a message, a web page. */
export function RowAnchor({ href, ariaLabel, testId, external = false, ...content }: RowAnchorProps) {
  return (
    <a
      href={href}
      aria-label={ariaLabel}
      className={ROW}
      data-testid={testId}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
    >
      <RowContent {...content} />
    </a>
  )
}

interface RowButtonProps extends RowContentProps, Omit<ComponentProps<'button'>, 'title' | 'children'> {
  testId?: string
}

/**
 * A row that opens something on this screen, such as a sheet. Passes other props and the ref through, so it can be a
 * Radix trigger (asChild) and get focus back when the sheet closes.
 */
export function RowButton({ leading, title, detail, trailing, testId, className, type = 'button', ...button }: RowButtonProps) {
  return (
    <button type={type} {...button} className={cn(ROW, className)} data-testid={testId}>
      <RowContent leading={leading} title={title} detail={detail} trailing={trailing} />
    </button>
  )
}

/**
 * Rows held together on one card, with a hairline between them, inset to where the row text starts. For a list of
 * places to go, where the rows belong together more than they belong to the page.
 */
export function RowGroup({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <ul
      aria-label={label}
      className={cn('plate rows', className)}
    >
      {children}
    </ul>
  )
}
