import { Fragment, useId, useState } from 'react'
import * as AccordionPrimitive from '@radix-ui/react-accordion'
import { format, formatDistanceToNow } from 'date-fns'
import { ChevronDown } from 'lucide-react'
import { Accordion, AccordionContent } from '@/components/ui/accordion'
import { NoteField } from './NoteField'
import type { SnapshotAnswer, SnapshotV1, SponsorNotes } from '@/lib/sponsor-link/format'
import {
  LABEL,
  QUIET,
  TEXT_LINK,
  answeredCount,
  questionRounds,
  stepNoteKey,
  unknownKeys,
  type AnswerMap,
  type SetNote,
  type SponsorStep,
} from './shared'

function ago(iso: string): string {
  return formatDistanceToNow(new Date(iso), { addSuffix: true })
}

function RoundAnswer({
  answerKey,
  label,
  answer,
  notes,
  setNote,
}: {
  answerKey: string
  label: string | undefined
  answer: SnapshotAnswer
  notes: SponsorNotes
  setNote: SetNote
}) {
  const [noteOpen, setNoteOpen] = useState(false)
  const hasNote = Boolean(notes[answerKey])
  return (
    <div className="mt-3 first:mt-0">
      {label && <p className="text-[0.8125rem] font-medium text-muted-foreground">{label}</p>}
      <p className="mt-1 whitespace-pre-wrap text-[0.9375rem] leading-relaxed text-foreground">{answer.answer}</p>
      <p className="mt-1 text-[0.8125rem] text-muted-foreground">Written {ago(answer.updatedAtISO)}</p>
      {hasNote || noteOpen ? (
        <div className="mt-3">
          <NoteField
            label="Your note"
            noteKey={answerKey}
            notes={notes}
            setNote={setNote}
            autoFocus={noteOpen && !hasNote}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setNoteOpen(true)}
          className={TEXT_LINK}
          data-testid={`button-sponsor-add-note-${answerKey}`}
        >
          Add a note
        </button>
      )}
    </div>
  )
}

function QuestionBlock({
  prompt,
  rounds,
  notes,
  setNote,
}: {
  prompt: string
  rounds: readonly { key: string; round: number; answer: SnapshotAnswer }[]
  notes: SponsorNotes
  setNote: SetNote
}) {
  const latestRound = rounds.at(-1)?.round ?? 1
  return (
    <li className="border-b border-border/60 py-4 last:border-b-0">
      {rounds.length > 0 ? (
        [...rounds]
          .reverse()
          .map(({ key, round, answer }) => (
            <div key={key} className="mt-4 first:mt-0">
              <p className="text-[0.9375rem] font-semibold leading-snug text-foreground [overflow-wrap:anywhere]">{answer.questionText ?? prompt}</p>
              <RoundAnswer
                answerKey={key}
                label={round < latestRound ? `Earlier · Round ${round}` : round > 1 ? `Round ${round}` : undefined}
                answer={answer}
                notes={notes}
                setNote={setNote}
              />
            </div>
          ))
      ) : (
        <>
          <p className="text-[0.9375rem] font-semibold leading-snug text-foreground">{prompt}</p>
          <p className="mt-1.5 text-sm text-muted-foreground">Not answered yet</p>
        </>
      )}
    </li>
  )
}

function StepBody({
  step,
  answers,
  notes,
  setNote,
}: {
  step: SponsorStep
  answers: AnswerMap
  notes: SponsorNotes
  setNote: SetNote
}) {
  const others = unknownKeys(step, answers.keys())
  return (
    <div className="space-y-2 pb-2">
      <NoteField
        label={`Notes on Step ${step.number} as a whole`}
        noteKey={stepNoteKey(step.number)}
        notes={notes}
        setNote={setNote}
      />
      <ul>
        {step.questions.map((question, index) => {
          const heading =
            question.section && question.section !== step.questions[index - 1]?.section ? question.section : undefined
          const rounds = questionRounds(answers, step.number, question.id)
          return (
            <Fragment key={question.id}>
              {heading && (
                <li className="list-none pt-5">
                  <h3 className={LABEL}>{heading}</h3>
                </li>
              )}
              <QuestionBlock
                prompt={question.prompt}
                rounds={rounds}
                notes={notes}
                setNote={setNote}
              />
            </Fragment>
          )
        })}
      </ul>
      {others.length > 0 && (
        <section className="pt-4">
          <h3 className={LABEL}>Other answers</h3>
          <p className="mt-1 text-sm text-muted-foreground">These don't match any question this page knows.</p>
          <ul>
            {others.map((key) => {
              const answer = answers.get(key)
              if (!answer) return null
              return (
                <QuestionBlock
                  key={key}
                  prompt={key}
                  rounds={[{ key, round: answer.round ?? 1, answer }]}
                  notes={notes}
                  setNote={setNote}
                />
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

/** Where the sponsee is in the steps, then each step's answers, with room for the sponsor's notes on any of them. */
export function StepWork({
  snapshot,
  steps,
  answers,
  notes,
  setNote,
  refreshing,
  onRefresh,
  onOpenNotes,
}: {
  snapshot: SnapshotV1
  steps: SponsorStep[]
  answers: AnswerMap
  notes: SponsorNotes
  setNote: SetNote
  refreshing: boolean
  onRefresh: () => void
  onOpenNotes: () => void
}) {
  const progressId = useId()
  const total = steps.reduce((sum, step) => sum + step.questions.length, 0)
  const answered = steps.reduce((sum, step) => sum + answeredCount(step, answers), 0)
  const isComplete = (step: SponsorStep) =>
    step.questions.length > 0 && answeredCount(step, answers) === step.questions.length
  const current = steps.find((step) => !isComplete(step)) ?? steps.at(-1)
  const stepOne = steps.find((step) => step.number === 1)
  const percent = total ? Math.round((answered / total) * 100) : 0

  return (
    <div className="space-y-8">
      {stepOne && isComplete(stepOne) && (
        <div className="border-l-2 border-foreground/30 pl-4" data-testid="sponsor-step-one-done">
          <p className="text-[0.9375rem] font-medium text-foreground">
            Step 1 is complete. Look over your notes before you meet.
          </p>
          <button type="button" onClick={onOpenNotes} className={TEXT_LINK} data-testid="button-sponsor-open-notes">
            Open my notes
          </button>
        </div>
      )}

      <section aria-labelledby={progressId} data-testid="sponsor-progress">
        <h2 id={progressId} className={LABEL}>
          Where they are
        </h2>
        {current && (
          <p className="mt-2 text-xl font-semibold tracking-[-0.01em] text-foreground">
            Step {current.number}
            <span className="block text-base font-normal tracking-normal text-muted-foreground">{current.title}</span>
          </p>
        )}
        <div
          className="mt-4 h-1 overflow-hidden rounded-full bg-foreground/[0.1]"
          role="progressbar"
          aria-label="Questions answered"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={answered}
        >
          <div
            className="h-full rounded-full bg-foreground transition-[width] duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p
          className="mt-2 text-[0.8125rem] text-muted-foreground"
          data-testid="text-sponsor-answered"
        >
          {answered} of {total} answered
        </p>
        <dl className="mt-4 space-y-1.5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Last wrote</dt>
            <dd className="text-right text-foreground">
              {snapshot.lastActivityISO ? ago(snapshot.lastActivityISO) : 'Nothing yet'}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Sent from their phone</dt>
            <dd className="text-right text-foreground">{format(new Date(snapshot.publishedAtISO), 'd MMM, h:mm a')}</dd>
          </div>
        </dl>
        <button
          type="button"
          disabled={refreshing}
          onClick={onRefresh}
          className={`${QUIET} mt-5`}
          data-testid="button-sponsor-refresh"
        >
          {refreshing ? 'Checking…' : 'Check for new answers'}
        </button>
      </section>

      <section aria-label="The steps">
        <p className={LABEL}>The steps</p>
        {snapshot.answers.length === 0 && (
          <p className="mt-2 text-[0.9375rem] text-foreground">
            Nothing written yet. Answers appear here as they write them.
          </p>
        )}
        <Accordion type="single" collapsible className="mt-1">
          {steps.map((step) => {
            const done = answeredCount(step, answers)
            return (
              <AccordionPrimitive.Item
                key={step.number}
                value={String(step.number)}
                className="border-b border-border/80"
              >
                <AccordionPrimitive.Header className="flex">
                  <AccordionPrimitive.Trigger
                    className="group flex min-h-16 flex-1 items-center gap-3 rounded-lg py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    data-testid={`button-sponsor-step-${step.number}`}
                  >
                    <span className="w-7 shrink-0 font-mono text-[0.8125rem] text-muted-foreground">{step.number}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.9375rem] font-semibold leading-snug text-foreground">
                        Step {step.number}
                      </span>
                      <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{step.title}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="shrink-0 text-[0.8125rem] text-muted-foreground"
                    >
                      {done}/{step.questions.length}
                    </span>
                    <span className="sr-only">
                      , {done} of {step.questions.length} answered
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
                    />
                  </AccordionPrimitive.Trigger>
                </AccordionPrimitive.Header>
                <AccordionContent className="pb-4 pt-1 text-base">
                  <StepBody step={step} answers={answers} notes={notes} setNote={setNote} />
                </AccordionContent>
              </AccordionPrimitive.Item>
            )
          })}
        </Accordion>
      </section>
    </div>
  )
}
