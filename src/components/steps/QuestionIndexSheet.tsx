import { useEffect, useRef } from 'react'
import { Check, Download } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { cn } from '@/lib/utils'
import type { StepQuestion } from './types'

interface QuestionIndexSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  stepNumber: number
  questions: StepQuestion[]
  /** One flag per question, true when it has an answer. */
  answered: readonly boolean[]
  index: number
  onJump: (index: number) => void
  onExport: () => void
}

interface Group {
  section: string | undefined
  items: { question: StepQuestion; index: number }[]
}

/** Consecutive questions that share a section, in order. A section that comes back later starts a new group. */
function groupBySection(questions: StepQuestion[]): Group[] {
  const groups: Group[] = []
  questions.forEach((question, index) => {
    const last = groups[groups.length - 1]
    if (last && last.section === question.section) last.items.push({ question, index })
    else groups.push({ section: question.section, items: [{ question, index }] })
  })
  return groups
}

/** Every question in the step, by section, to jump straight to one. Opens scrolled to the question on screen. */
export function QuestionIndexSheet({
  open,
  onOpenChange,
  stepNumber,
  questions,
  answered,
  index,
  onJump,
  onExport,
}: QuestionIndexSheetProps) {
  const currentRef = useRef<HTMLButtonElement>(null)
  const answeredCount = answered.filter(Boolean).length

  useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => currentRef.current?.scrollIntoView({ block: 'center' }))
    return () => cancelAnimationFrame(frame)
  }, [open])

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[88dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="question-index">
        <div className="px-6 pt-5">
          <p className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Step {stepNumber}
          </p>
          <DrawerTitle className="mt-1 text-2xl font-bold tracking-[-0.02em] text-foreground">Questions</DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            {answeredCount} of {questions.length} answered
          </DrawerDescription>
        </div>
        <div className="mt-3 overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {groupBySection(questions).map((group) => (
            <section key={`${group.section ?? 'questions'}-${group.items[0].index}`} className="border-t border-border/80 pt-3 first:border-t-0">
              {group.section && (
                <h3 className="mb-1 font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {group.section}
                </h3>
              )}
              <ol className="mb-3">
                {group.items.map(({ question, index: itemIndex }) => {
                  const isCurrent = itemIndex === index
                  return (
                    <li key={question.id}>
                      <button
                        ref={isCurrent ? currentRef : undefined}
                        type="button"
                        onClick={() => onJump(itemIndex)}
                        aria-current={isCurrent ? 'step' : undefined}
                        className={cn(
                          '-mx-3 flex min-h-14 w-[calc(100%+1.5rem)] items-start gap-3 rounded-2xl px-3 py-3 text-left transition-colors duration-150 hover:bg-foreground/[0.04] focus-visible:outline-2 focus-visible:outline-offset-[-2px]',
                          isCurrent && 'bg-foreground/[0.07]',
                        )}
                        data-testid={`question-jump-${question.id}`}
                      >
                        <span className="w-8 shrink-0 pt-0.5 font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                          {itemIndex + 1}
                        </span>
                        <span className="min-w-0 flex-1 text-[0.9375rem] leading-snug text-foreground line-clamp-2">
                          {question.prompt}
                        </span>
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center pt-0.5">
                          {answered[itemIndex] ? (
                            <>
                              <Check className="h-4 w-4 text-foreground" strokeWidth={2.5} aria-hidden="true" />
                              <span className="sr-only">Answered</span>
                            </>
                          ) : null}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}
          <button
            type="button"
            onClick={onExport}
            className="-mx-3 mt-1 flex min-h-12 w-[calc(100%+1.5rem)] items-center gap-3 rounded-2xl px-3 text-left text-sm font-semibold text-foreground transition-colors hover:bg-foreground/[0.04]"
            data-testid="sheet-export"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Save a copy of step {stepNumber} answers
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
