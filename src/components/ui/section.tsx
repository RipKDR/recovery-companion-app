import type { ComponentProps, ReactNode } from 'react'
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
}

/** A part of a screen: a hairline, a small mono label, then content. No card around it. */
export function Section({ id, label, meta, children, className, testId }: SectionProps) {
  return (
    <section aria-labelledby={id} className={cn('border-t border-border/80 pt-4', className)} data-testid={testId}>
      <div className="mb-1 flex min-h-6 items-baseline justify-between gap-4">
        <h2 id={id} className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </h2>
        {meta !== undefined && (
          <div className="font-mono text-[0.6875rem] tracking-[0.06em] text-muted-foreground">{meta}</div>
        )}
      </div>
      {children}
    </section>
  )
}

/**
 * The leading mark of a row: a 40px disc in a 48px slot, the same slot a meeting's start time uses, so row text lines
 * up down the whole of Home. "strong" fills it, for the one row in a section that matters most.
 */
export function RowGlyph({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return (
    <span className="flex w-12 items-center">
      <span
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-full',
          strong ? 'bg-foreground text-background' : 'bg-foreground/[0.06] text-foreground',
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

const ROW =
  'group -mx-3 flex min-h-14 w-[calc(100%+1.5rem)] items-center gap-3.5 rounded-2xl px-3 py-2.5 text-left transition-colors duration-150 hover:bg-foreground/[0.04] active:bg-foreground/[0.07] focus-visible:outline-2 focus-visible:outline-offset-[-2px]'

function RowContent({ leading, title, detail, trailing }: RowContentProps) {
  return (
    <>
      {leading !== undefined && <span className="flex shrink-0 items-center justify-center">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9375rem] font-semibold leading-snug text-foreground">{title}</span>
        {detail !== undefined && <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{detail}</span>}
      </span>
      {trailing ?? (
        <ChevronRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5"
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
