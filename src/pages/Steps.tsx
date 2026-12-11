import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'wouter'
import { ArrowLeft, ArrowRight, BookOpen, ChevronLeft, ChevronRight, Download, Sparkles } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { StepSelector } from '@/components/steps/StepSelector'
import { StepDetailSkeleton } from '@/components/steps/StepDetailSkeleton'
import { isStepData, STEP_SHORT_TITLES, type StepData, type StepSummary } from '@/components/steps/types'
import { loadAllSteps, loadStepContent } from '@/lib/content-loader'
import { exportStepAnswers } from '@/lib/export'
import { haptics } from '@/lib/haptics'

export default function Steps() {
  const [, navigate] = useLocation()
  const [selectedStep, setSelectedStep] = useState<number | null>(null)
  const [stepContent, setStepContent] = useState<StepData | null>(null)
  const [loading, setLoading] = useState(false)
  const [questionCounts, setQuestionCounts] = useState<Map<number, number>>(new Map())
  const [questionIndex, setQuestionIndex] = useState(0)
  const saveStepAnswer = useRecoveryStore((s) => s.saveStepAnswer)
  const getStepAnswers = useRecoveryStore((s) => s.getStepAnswers)
  const stepAnswers = useRecoveryStore((s) => s.stepAnswers)
  const hasSponsorLink = useRecoveryStore((s) => Boolean(s.sponsorLink))

  useEffect(() => {
    loadAllSteps().then((steps) => {
      const counts = new Map<number, number>()
      steps.forEach((content, stepNumber) => {
        counts.set(stepNumber, isStepData(content) ? content.questions.length : 0)
      })
      setQuestionCounts(counts)
    })
  }, [])

  useEffect(() => {
    if (selectedStep === null) {
      setStepContent(null)
      setQuestionIndex(0)
      return
    }
    setLoading(true)
    loadStepContent(selectedStep)
      .then((raw) => {
        const content = isStepData(raw) ? raw : null
        setStepContent(content)
        setLoading(false)
        if (content) {
          // Resume at the first unanswered question.
          const answers = getStepAnswers(selectedStep)
          const firstUnanswered = content.questions.findIndex((question) => {
            const answer = answers.find((a) => a.questionId === question.id)
            return !answer || !answer.answer.trim()
          })
          setQuestionIndex(firstUnanswered >= 0 ? firstUnanswered : 0)
        }
      })
      .catch(() => {
        setLoading(false)
      })
  }, [selectedStep, getStepAnswers])

  const steps = useMemo<StepSummary[]>(
    () =>
      Array.from({ length: 12 }, (_, index) => {
        const number = index + 1
        const answers = getStepAnswers(number)
        const total = questionCounts.get(number) || 0
        const answered = answers.filter((a) => a.answer.trim()).length
        return {
          number,
          title: STEP_SHORT_TITLES[number] || `Step ${number}`,
          completed: total > 0 && answered === total,
          progress: total > 0 ? Math.round((answered / total) * 100) : 0,
        }
      }),
    // stepAnswers is a dependency so progress refreshes when answers change.
    [getStepAnswers, questionCounts, stepAnswers],
  )

  const handleAnswerChange = (questionId: string, answer: string) => {
    if (!selectedStep) return
    saveStepAnswer({ questionId, stepNumber: selectedStep, answer, updatedAtISO: new Date().toISOString() })
    haptics.light()
  }

  const handleExport = () => {
    if (selectedStep) exportStepAnswers(selectedStep, getStepAnswers(selectedStep))
  }

  const handlePrevious = () => {
    if (questionIndex > 0) setQuestionIndex(questionIndex - 1)
  }

  const handleNext = () => {
    if (stepContent && questionIndex < stepContent.questions.length - 1) setQuestionIndex(questionIndex + 1)
  }

  const currentStepNumber = steps.find((step) => !step.completed)?.number || 1
  const currentStep = steps.find((step) => step.number === currentStepNumber)

  if (selectedStep === null) {
    return (
      <div className="max-w-3xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-6">
        <header className="space-y-4 mb-8">
          <div className="flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Step Work</h1>
              <p className="text-sm text-muted-foreground mt-1.5">
                Work through the 12 steps at your own pace with your sponsor.
              </p>
              {hasSponsorLink && <p className="text-xs text-muted-foreground mt-1">Shared with your sponsor</p>}
            </div>
          </div>
        </header>
        {currentStep && (
          <Card className="mb-6 bg-card-gradient-strong glow-card border-primary/30">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  CURRENTLY WORKING ON
                </span>
                <Badge variant="current" className="text-xs">
                  In Progress
                </Badge>
              </div>
              <div className="mb-4">
                <h2 className="text-2xl font-bold text-foreground mb-2">Step {currentStepNumber}</h2>
                <p className="text-sm text-muted-foreground line-clamp-2">{currentStep.title}</p>
              </div>
              <Button variant="default" className="w-full" onClick={() => setSelectedStep(currentStepNumber)}>
                Continue Working
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        )}
        <StepSelector steps={steps} onSelect={setSelectedStep} currentStep={currentStepNumber} />
      </div>
    )
  }

  const answers = getStepAnswers(selectedStep)
  const answeredCount = answers.filter((a) => a.answer.trim()).length
  const totalQuestions = stepContent?.questions.length || 0
  const percentComplete = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0
  const question = stepContent?.questions[questionIndex]
  const savedAnswer = question ? answers.find((a) => a.questionId === question.id) : undefined

  return (
    <div className="max-w-3xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-6">
      <header className="flex items-center gap-4 mb-8">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setSelectedStep(null)}
          data-testid="button-back"
          aria-label="Back to step list"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{stepContent?.title || `Step ${selectedStep}`}</h1>
          {stepContent?.subtitle && <p className="text-sm text-muted-foreground mt-1.5">{stepContent.subtitle}</p>}
        </div>
      </header>

      {loading && <StepDetailSkeleton />}

      {!loading && !stepContent && (
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-base">Step content not available. Please import step questions in Settings.</p>
        </div>
      )}

      {!loading && stepContent && question && (
        <div className="space-y-8">
          {stepContent.overviewLabels && stepContent.overviewLabels.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Key Themes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  {stepContent.overviewLabels.map((label) => (
                    <span key={label} className="px-4 py-2 bg-primary/10 text-primary rounded-full text-sm font-medium">
                      {label}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="space-y-6">
            <div className="flex items-center justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-base font-medium">
                    Question {questionIndex + 1} of {totalQuestions}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {answeredCount} answered • {percentComplete}% complete
                  </p>
                </div>
                <Progress value={percentComplete} className="h-3" />
              </div>
            </div>

            <Card
              key={question.id}
              data-testid={`question-${question.id}`}
              role="article"
              aria-labelledby={`question-title-${question.id}`}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    {question.section && (
                      <p className="text-xs font-semibold text-primary uppercase tracking-wide mb-2" aria-label="Section">
                        {question.section}
                      </p>
                    )}
                    <CardTitle className="text-lg leading-relaxed" id={`question-title-${question.id}`}>
                      {question.prompt}
                    </CardTitle>
                  </div>
                </div>
                {question.help && (
                  <p className="text-sm text-muted-foreground mt-2" id={`question-help-${question.id}`}>
                    {question.help}
                  </p>
                )}
                <div className="mt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      sessionStorage.setItem(
                        'copilot_initial_message',
                        `I'm working on Step ${selectedStep}, Question ${questionIndex + 1}: "${question.prompt}". Can you help me think through this?`,
                      )
                      navigate('/ai-sponsor')
                    }}
                    className="gap-2"
                  >
                    <Sparkles className="h-3 w-3" />
                    Ask Copilot
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label htmlFor={`answer-${question.id}`} className="sr-only">
                    Your answer to: {question.prompt}
                  </label>
                  <Textarea
                    id={`answer-${question.id}`}
                    placeholder="Write your answer..."
                    value={savedAnswer?.answer || ''}
                    onChange={(event) => handleAnswerChange(question.id, event.target.value)}
                    className="min-h-56 text-base"
                    data-testid={`answer-${question.id}`}
                    aria-describedby={question.help ? `question-help-${question.id}` : undefined}
                    aria-label={`Answer for question ${questionIndex + 1} of ${totalQuestions}`}
                    autoFocus
                  />
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-2">
                  <span>Auto-saves as you type</span>
                  {savedAnswer?.answer && <span className="text-green-600">✓ Saved</span>}
                </p>
                <div className="flex items-center justify-between gap-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={handlePrevious}
                    disabled={questionIndex === 0}
                    data-testid="button-previous"
                    className="gap-2"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    variant="default"
                    onClick={handleNext}
                    disabled={questionIndex === totalQuestions - 1}
                    data-testid="button-next"
                    className="gap-2"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {questionIndex === totalQuestions - 1 && (
            <Button variant="outline" className="w-full gap-2" onClick={handleExport} data-testid="button-export">
              <Download className="h-4 w-4" />
              Export Step {selectedStep} Answers
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
