import { useEffect, useMemo, useState } from 'react'
import { format } from 'date-fns'
import { ClipboardList, FileText } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { Question } from '@/components/home/check-in-kit'
import { PAGE_TITLE } from '@/components/ui/page-title'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { FieldProblem, FormSheet } from '@/components/ui/form-sheet'
import { RowButton, RowGlyph, Section } from '@/components/ui/section'
import { FlipList } from '@/components/ui/flip-list'
import { WorksheetFieldInput } from '@/components/worksheets/WorksheetFieldInput'
import { isWorksheetTemplate, type WorksheetField, type WorksheetTemplateData } from '@/components/worksheets/types'
import { getAvailableWorksheets, loadWorksheetTemplate } from '@/lib/content-loader'
import type { WorksheetResponse } from '@/store/types'

const GLYPH = 'h-[1.125rem] w-[1.125rem]'

interface LoadedWorksheet {
  id: string
  template: WorksheetTemplateData | null
}

type Answers = Record<string, string>

function answerText(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number') return String(value)
  return ''
}

function missingText(field: WorksheetField): string {
  return field.type === 'select' ? 'Choose one.' : 'This one needs an answer.'
}

function hasAnswers(answers: Answers | undefined): boolean {
  return Object.values(answers ?? {}).some((value) => value.trim() !== '')
}

export default function Worksheets() {
  const [worksheets, setWorksheets] = useState<LoadedWorksheet[] | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  // Answers in progress, per worksheet. Closing the sheet keeps them; only saving clears them.
  const [drafts, setDrafts] = useState<Record<string, Answers>>({})
  const [attempted, setAttempted] = useState(false)
  const [reading, setReading] = useState<WorksheetResponse | null>(null)
  const [readingOpen, setReadingOpen] = useState(false)
  const worksheetResponses = useRecoveryStore((s) => s.worksheetResponses)
  const saveWorksheetResponse = useRecoveryStore((s) => s.saveWorksheetResponse)
  const [status, setStatus] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all(
      getAvailableWorksheets().map(async (id) => {
        const raw = await loadWorksheetTemplate(id)
        return { id, template: isWorksheetTemplate(raw) ? raw : null }
      }),
    ).then((loaded) => {
      if (!cancelled) setWorksheets(loaded)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const templates = useMemo(() => {
    const byId = new Map<string, WorksheetTemplateData>()
    for (const worksheet of worksheets ?? []) if (worksheet.template) byId.set(worksheet.template.id, worksheet.template)
    return byId
  }, [worksheets])

  // Responses are saved with the template's own id ("halt"), not the file id ("demo-halt").
  const saved = useMemo(
    () => Object.values(worksheetResponses).sort((a, b) => b.createdAtISO.localeCompare(a.createdAtISO)),
    [worksheetResponses],
  )
  const savedCount = (template: WorksheetTemplateData) => saved.filter((response) => response.templateId === template.id).length

  const active = activeId ? templates.get(activeId) ?? null : null
  const answers = activeId ? drafts[activeId] ?? {} : {}
  const missing = active ? active.fields.filter((field) => field.required && !(answers[field.id] ?? '').trim()) : []

  const openWorksheet = (template: WorksheetTemplateData) => {
    setActiveId(template.id)
    setAttempted(false)
    setStatus('')
    setSheetOpen(true)
  }

  const setAnswer = (fieldId: string, value: string) => {
    if (!activeId) return
    setDrafts((previous) => ({ ...previous, [activeId]: { ...previous[activeId], [fieldId]: value } }))
  }

  const save = () => {
    if (!active) return
    if (missing.length > 0) {
      setAttempted(true)
      document.getElementById(missing[0].id)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    saveWorksheetResponse({ templateId: active.id, responses: answers })
    setDrafts((previous) => {
      const next = { ...previous }
      delete next[active.id]
      return next
    })
    setStatus(`Saved ${active.title}. It’s under “Your responses”.`)
    setSheetOpen(false)
  }

  const openResponse = (response: WorksheetResponse) => {
    setReading(response)
    setReadingOpen(true)
  }

  const readingTemplate = reading ? templates.get(reading.templateId) : undefined

  return (
    <>
      <div className="mx-auto max-w-2xl px-[min(1.5rem,6vw)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-[calc(2rem+env(safe-area-inset-top))] [overflow-wrap:anywhere]">
        <header>
          <h1 className={PAGE_TITLE} data-testid="text-worksheets-title">
            Worksheets
          </h1>
          <p className="mt-2 text-pretty text-base text-muted-foreground">Short exercises for a hard moment, or a quiet one.</p>
        </header>

        <p className="mt-3 text-sm font-medium text-primary empty:mt-0" role="status" data-testid="text-worksheets-status">
          {status}
        </p>

        <div className="mt-6 space-y-6">
          <Section id="worksheets-list" label="Start one" testId="worksheets-list">
            {worksheets === null ? (
              <ul className="plate rows" aria-busy="true" aria-label="Loading worksheets">
                {[0, 1].map((index) => (
                  <li key={index} className="flex min-h-14 items-center gap-3.5 py-2.5">
                    <span className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-foreground/[0.06]" />
                    <span className="flex-1 space-y-2">
                      <span className="block h-3.5 w-1/3 animate-pulse rounded bg-foreground/[0.06]" />
                      <span className="block h-3 w-2/3 animate-pulse rounded bg-foreground/[0.06]" />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="plate rows">
                {worksheets.map((worksheet) => {
                  const template = worksheet.template
                  if (!template) {
                    return (
                      <li key={worksheet.id} data-testid={`worksheet-${worksheet.id}`}>
                        <RowButton
                          disabled
                          className="opacity-50"
                          leading={
                            <RowGlyph>
                              <FileText className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                            </RowGlyph>
                          }
                          title="Not on this phone"
                          detail="This worksheet didn't load. Try again later."
                          trailing={<span />}
                        />
                      </li>
                    )
                  }
                  const count = savedCount(template)
                  const draft = hasAnswers(drafts[template.id])
                  return (
                    <li key={worksheet.id} data-testid={`worksheet-${worksheet.id}`}>
                      <RowButton
                        onClick={() => openWorksheet(template)}
                        aria-haspopup="dialog"
                        leading={
                          <RowGlyph strong={draft}>
                            <FileText className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                          </RowGlyph>
                        }
                        title={template.title}
                        detail={
                          <>
                            {draft ? 'Started. Pick up where you left off' : template.description}
                            <span className="mt-1.5 block text-[0.8125rem] font-medium">
                              {template.fields.length} {template.fields.length === 1 ? 'question' : 'questions'}{count > 0 && ` · ${count} saved`}
                            </span>
                          </>
                        }
                        testId={`button-start-${worksheet.id}`}
                      />
                    </li>
                  )
                })}
              </ul>
            )}
          </Section>

          {/* The one just saved arrives at the top once the sheet is out of the way. */}
          <FlipList hidden={saved.length === 0} signature={saved.map((response) => response.id).join()} delay={200}>
          {saved.length > 0 && (
            <div data-flip="saved">
            <Section id="worksheets-saved" label="Your responses" meta={saved.length} testId="worksheets-saved">
              <ul className="plate rows">
                {saved.map((response) => {
                  const template = templates.get(response.templateId)
                  return (
                    <li key={response.id} data-flip={response.id}>
                      <RowButton
                        onClick={() => openResponse(response)}
                        aria-haspopup="dialog"
                        leading={
                          <RowGlyph>
                            <ClipboardList className={GLYPH} strokeWidth={1.75} aria-hidden="true" />
                          </RowGlyph>
                        }
                        title={template?.title ?? 'Worksheet'}
                        detail={format(new Date(response.createdAtISO), 'd MMM yyyy, h:mm aaa')}
                        testId={`response-${response.id}`}
                      />
                    </li>
                  )
                })}
              </ul>
            </Section>
            </div>
          )}
          </FlipList>
        </div>
      </div>

      <FormSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        eyebrow="Worksheet"
        title={active?.title ?? ''}
        description={active?.description ?? ''}
        submitLabel="Save"
        onSubmit={save}
        submitTestId="button-save-worksheet"
        cancelTestId="button-cancel-worksheet"
      >
        {active?.fields.map((field) => {
          const labelId = `${field.id}-label`
          const problemId = `${field.id}-problem`
          const helpId = `${field.id}-help`
          const showProblem = attempted && missing.includes(field)
          return (
            <div key={field.id} className="min-w-0 space-y-2.5 [overflow-wrap:anywhere]">
              {field.type === 'select' ? (
                <Question id={labelId}>
                  {field.label}
                  {!field.required && <span className="ml-1.5 font-normal text-muted-foreground">optional</span>}
                </Question>
              ) : (
                <Question htmlFor={field.id} id={labelId}>
                  {field.label}
                  {!field.required && <span className="ml-1.5 font-normal text-muted-foreground">optional</span>}
                </Question>
              )}
              {field.help && (
                <p id={helpId} className="-mt-1 text-sm text-muted-foreground">
                  {field.help}
                </p>
              )}
              <div
                id={field.type === 'select' ? field.id : undefined}
                className="[&_button]:max-w-full [&_button]:py-2 [&_button[aria-pressed=true]]:bg-primary [&_button[aria-pressed=true]]:font-semibold [&_button[aria-pressed=true]]:text-primary-foreground [&_button:focus-visible]:ring-offset-2 [&_button:focus-visible]:ring-offset-background"
              >
                <WorksheetFieldInput
                  field={field}
                  labelId={labelId}
                  value={answers[field.id] ?? ''}
                  onChange={(value) => setAnswer(field.id, value)}
                  invalid={showProblem}
                  describedBy={[field.help ? helpId : '', showProblem ? problemId : ''].filter(Boolean).join(' ') || undefined}
                />
              </div>
              {showProblem && <FieldProblem id={problemId}>{missingText(field)}</FieldProblem>}
            </div>
          )
        })}
      </FormSheet>

      <Drawer open={readingOpen} onOpenChange={setReadingOpen}>
        <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background">
          <div className="min-h-0 overflow-y-auto overscroll-contain px-[min(1.5rem,6vw)] pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5 [overflow-wrap:anywhere]" data-testid="response-sheet">
            <p className="text-[0.8125rem] font-semibold text-muted-foreground">
              {reading ? format(new Date(reading.createdAtISO), 'EEEE d MMMM yyyy, h:mm aaa') : ''}
            </p>
            <DrawerTitle className="mt-1 text-balance font-serif text-[min(1.875rem,10vw)] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto] text-foreground">
              {readingTemplate?.title ?? 'Worksheet'}
            </DrawerTitle>
            <DrawerDescription className="sr-only">Your saved answers</DrawerDescription>
            <dl className="mt-5 divide-y divide-border/70">
              {reading &&
                (readingTemplate
                  ? readingTemplate.fields.map((field) => ({ id: field.id, label: field.label }))
                  : Object.keys(reading.responses).map((id) => ({ id, label: id }))
                ).map(({ id, label }) => {
                  const text = answerText(reading.responses[id])
                  return (
                    <div key={id} className="py-3">
                      <dt className="text-sm font-semibold text-muted-foreground">{label}</dt>
                      <dd className={text ? 'mt-1 whitespace-pre-wrap font-serif text-xl leading-snug text-foreground [font-optical-sizing:auto]' : 'mt-1 text-base text-muted-foreground'}>
                        {text || 'Left blank'}
                      </dd>
                    </div>
                  )
                })}
            </dl>
            <button
              type="button"
              onClick={() => setReadingOpen(false)}
              className="mt-8 flex min-h-12 w-full items-center justify-center rounded-full bg-foreground/[0.07] text-[0.9375rem] font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              data-testid="button-close-response"
            >
              Close
            </button>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  )
}
