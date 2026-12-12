import { Fragment, useState } from 'react'
import { format, formatDistanceToNow } from 'date-fns'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { NoteField } from './NoteField'
import type { SnapshotV1, SponsorNotes } from '@/lib/sponsor-link/format'
import {
  answeredCount,
  itemKey,
  stepNoteKey,
  unknownKeys,
  type AnswerMap,
  type SetNote,
  type SponsorStep,
} from './shared'

function ago(iso: string): string {
  return formatDistanceToNow(new Date(iso), { addSuffix: true })
}

function QuestionBlock({
  prompt,
  answerKey,
  answers,
  notes,
  setNote,
}: {
  prompt: string
  answerKey: string
  answers: AnswerMap
  notes: SponsorNotes
  setNote: SetNote
}) {
  const answer = answers.get(answerKey)
  const [noteOpen, setNoteOpen] = useState(false)
  const hasNote = Boolean(notes[answerKey])
  return (
    <li className="space-y-2 border-b pb-4 last:border-b-0">
      <p className="text-sm font-medium">{prompt}</p>
      {answer ? (
        <>
          <p className="whitespace-pre-wrap text-sm">{answer.answer}</p>
          <p className="text-xs text-muted-foreground">Written {ago(answer.updatedAtISO)}</p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Not answered yet</p>
      )}
      {hasNote || noteOpen ? (
        <NoteField label="Your note" noteKey={answerKey} notes={notes} setNote={setNote} />
      ) : (
        <Button variant="outline" size="sm" className="min-h-[44px]" onClick={() => setNoteOpen(true)}>
          Add note
        </Button>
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
    <div className="space-y-4">
      <NoteField
        label={`Notes on Step ${step.number} as a whole`}
        noteKey={stepNoteKey(step.number)}
        notes={notes}
        setNote={setNote}
      />
      <ul className="space-y-4">
        {step.questions.map((question, index) => {
          const heading =
            question.section && question.section !== step.questions[index - 1]?.section ? question.section : undefined
          return (
            <Fragment key={question.id}>
              {heading && (
                <li className="list-none">
                  <h3 className="text-sm font-semibold text-muted-foreground">{heading}</h3>
                </li>
              )}
              <QuestionBlock
                prompt={question.prompt}
                answerKey={itemKey(step.number, question.id)}
                answers={answers}
                notes={notes}
                setNote={setNote}
              />
            </Fragment>
          )
        })}
      </ul>
      {others.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Other answers</h3>
          <p className="text-xs text-muted-foreground">These don't match any question this page knows.</p>
          <ul className="space-y-4">
            {others.map((key) => (
              <QuestionBlock key={key} prompt={key} answerKey={key} answers={answers} notes={notes} setNote={setNote} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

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
  const total = steps.reduce((sum, step) => sum + step.questions.length, 0)
  const answered = steps.reduce((sum, step) => sum + answeredCount(step, answers), 0)
  const isComplete = (step: SponsorStep) => step.questions.length > 0 && answeredCount(step, answers) === step.questions.length
  const current = steps.find((step) => !isComplete(step)) ?? steps.at(-1)
  const stepOne = steps.find((step) => step.number === 1)

  return (
    <div className="space-y-4">
      {stepOne && isComplete(stepOne) && (
        <Alert>
          <AlertDescription className="space-y-2">
            <p>Step 1 is complete. Review your notes before you meet.</p>
            <Button variant="outline" className="min-h-[44px]" onClick={onOpenNotes}>
              My notes
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <Card>
        <CardContent className="p-6 space-y-3">
          {current && (
            <p className="font-medium">
              Working on Step {current.number}
              <span className="block text-sm font-normal text-muted-foreground">{current.title}</span>
            </p>
          )}
          <p className="text-sm">
            {answered} of {total} answered
          </p>
          <Progress value={total ? (answered / total) * 100 : 0} aria-label="Questions answered" />
          <p className="text-sm">
            {snapshot.lastActivityISO ? `Last wrote: ${ago(snapshot.lastActivityISO)}` : 'Nothing written yet'}
          </p>
          <p className="text-xs text-muted-foreground">
            Last sent from their phone: {format(new Date(snapshot.publishedAtISO), 'd MMM, h:mm a')}
          </p>
          <Button variant="outline" className="min-h-[44px]" disabled={refreshing} onClick={onRefresh}>
            {refreshing ? 'Checking…' : 'Refresh'}
          </Button>
        </CardContent>
      </Card>
      {snapshot.answers.length === 0 && (
        <p className="text-sm">Nothing written yet. Answers will appear here as he writes them.</p>
      )}
      <Accordion type="single" collapsible>
        {steps.map((step) => (
          <AccordionItem key={step.number} value={String(step.number)}>
            <AccordionTrigger className="min-h-[44px] text-left">
              <span className="flex-1">
                Step {step.number}
                <span className="block text-xs font-normal text-muted-foreground">{step.title}</span>
              </span>
              <Badge variant="secondary" className="mr-2 shrink-0">
                {answeredCount(step, answers)} of {step.questions.length}
              </Badge>
            </AccordionTrigger>
            <AccordionContent>
              <StepBody step={step} answers={answers} notes={notes} setNote={setNote} />
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  )
}
