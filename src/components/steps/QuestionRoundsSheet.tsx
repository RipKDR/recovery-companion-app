import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import type { RoundEntry } from '@/store/step-answer-key'
import { formatWrittenDate } from './signoff'

interface QuestionRoundsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  stepNumber: number
  /** 1-based position of the question in the step. */
  questionNumber: number
  questionText: string
  /** Earlier answers to this question, newest first. */
  rounds: readonly RoundEntry[]
}

/** The answers a member wrote before this one, kept as they were. */
export function QuestionRoundsSheet({
  open,
  onOpenChange,
  stepNumber,
  questionNumber,
  questionText,
  rounds,
}: QuestionRoundsSheetProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[88dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="earlier-answers">
        <div className="px-6 pt-2">
          <DrawerClose className="float-right min-h-11 px-2 text-sm font-semibold">Close</DrawerClose>
          <DrawerDescription className="pt-3 text-[0.8125rem] font-semibold text-muted-foreground">
            Step {stepNumber} · Question {questionNumber}
          </DrawerDescription>
          <DrawerTitle className="mt-1 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">
            Earlier answers
          </DrawerTitle>
        </div>
        <div className="mt-3 space-y-5 overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {rounds.map(({ key, round, answer }) => (
            <section key={key} className="border-t border-border/80 pt-4 first:border-t-0 first:pt-0">
              <p className="text-[0.8125rem] font-semibold text-muted-foreground">
                Round {round}{formatWrittenDate(answer.updatedAtISO) && ` · ${formatWrittenDate(answer.updatedAtISO)}`}
              </p>
              <p className="mt-1 text-base text-muted-foreground [overflow-wrap:anywhere]">{answer.questionText ?? questionText}</p>
              <p className="mt-1 whitespace-pre-wrap break-words font-serif text-[1.0625rem] leading-relaxed text-foreground">
                {answer.answer.trim() ? answer.answer : 'Nothing written.'}
              </p>
            </section>
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
