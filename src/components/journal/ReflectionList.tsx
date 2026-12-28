import { useRef, useState } from 'react'
import { Eye, SquarePen, Trash2 } from 'lucide-react'
import type { Reflection } from '@/store/types'
import { RowButton, RowGlyph } from '@/components/ui/section'
import { FlipList } from '@/components/ui/flip-list'
import { formatEntryDate } from './mood'

/** Shown before "Show earlier ones", so the entries below are never far away. */
const SHOWN = 3

const ICON_BUTTON =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

interface ReflectionListProps {
  /** Newest first, already searched. */
  reflections: Reflection[]
  /** A search is on: every match shows. */
  searching: boolean
  covered: boolean
  onShow: () => void
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}

/** What spoke to the member at meetings, in their words, above the journal's own months. */
export function ReflectionList({ reflections, searching, covered, onShow, onEdit, onDelete }: ReflectionListProps) {
  const [showAll, setShowAll] = useState(false)
  // The row that shows more goes away as it does, so focus moves on to what it showed.
  const heading = useRef<HTMLHeadingElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const shown = searching || showAll ? reflections : reflections.slice(0, SHOWN)
  return (
    <section aria-labelledby="reflections-heading" className="mt-9" data-testid="reflections">
      <h2
        ref={heading}
        tabIndex={-1}
        id="reflections-heading"
        className="border-b border-border/80 pb-2 font-serif text-[1.5rem] font-medium leading-tight tracking-[-0.015em] text-foreground [font-optical-sizing:auto] focus:outline-none"
      >
        What spoke to you
      </h2>
      {covered ? (
        <div className="plate rows mt-3">
          <RowButton
            onClick={() => {
              onShow()
              heading.current?.focus({ preventScroll: true })
            }}
            leading={
              <RowGlyph>
                <Eye className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
              </RowGlyph>
            }
            title="Show"
            detail="Out of sight while discreet mode is on"
            testId="button-show-reflections"
          />
        </div>
      ) : (
        <>
          <div ref={list}>
            <FlipList as="ul" className="plate mt-3 divide-y divide-border/50 px-4" signature={shown.map((item) => item.id).join()} still={searching} delay={200}>
              {shown.map((reflection) => {
                const day = formatEntryDate(`${reflection.date}T12:00`)
                return (
                  <li key={reflection.id} tabIndex={-1} data-entry-id={reflection.id} data-flip={reflection.id} className="pb-1 pt-4 focus:outline-none" data-testid="reflection">
                    <p className="text-[0.8125rem] text-muted-foreground [overflow-wrap:anywhere]">
                      <time dateTime={reflection.date}>{day}</time>
                      {reflection.meetingName && ` · ${reflection.meetingName}`}
                    </p>
                    <p className="mt-2 whitespace-pre-line font-serif text-[1.1875rem] leading-[1.5] text-foreground [font-optical-sizing:auto] [overflow-wrap:anywhere]">
                      {reflection.spoke}
                    </p>
                    {reflection.share && (
                      <div className="mt-3 border-l-2 border-foreground/25 pl-4">
                        <p className="text-[0.8125rem] font-semibold text-muted-foreground">To share</p>
                        <p className="mt-0.5 whitespace-pre-line font-serif text-[1.0625rem] leading-[1.5] text-foreground [font-optical-sizing:auto] [overflow-wrap:anywhere]">
                          {reflection.share}
                        </p>
                      </div>
                    )}
                    <div className="mt-1 flex min-h-11 items-center">
                      {reflection.label && (
                        <span className="min-w-0 rounded-full bg-foreground/[0.06] px-2.5 py-0.5 text-[0.75rem] font-medium text-muted-foreground [overflow-wrap:anywhere]">
                          {reflection.label}
                        </span>
                      )}
                      <span className="-mr-3 ml-auto flex shrink-0">
                        <button
                          type="button"
                          onClick={() => onEdit(reflection.id)}
                          aria-label={`Edit what you wrote for ${day}`}
                          className={ICON_BUTTON}
                          data-testid="button-edit-reflection"
                        >
                          <SquarePen className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(reflection.id)}
                          aria-label={`Delete what you wrote for ${day}`}
                          className={ICON_BUTTON}
                          data-testid="button-delete-reflection"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </span>
                    </div>
                  </li>
                )
              })}
            </FlipList>
          </div>
          {shown.length < reflections.length && (
            <div className="plate rows mt-3">
              <RowButton
                onClick={() => {
                  setShowAll(true)
                  requestAnimationFrame(() => list.current?.querySelectorAll('li')[SHOWN]?.focus())
                }}
                title="Show earlier ones"
                testId="button-earlier-reflections"
              />
            </div>
          )}
        </>
      )}
    </section>
  )
}
