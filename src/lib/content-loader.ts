// Step and worksheet JSON lives in public/content. Shapes are owned by the pages that render them.
export type StepContent = Record<string, unknown>
export type WorksheetTemplate = Record<string, unknown>

const stepCache = new Map<number, StepContent>()
const worksheetCache = new Map<string, WorksheetTemplate>()

export async function loadStepContent(stepNumber: number): Promise<StepContent | null> {
  const cached = stepCache.get(stepNumber)
  if (cached) return cached
  try {
    const response = await fetch(`/content/steps/${stepNumber}.json`)
    if (!response.ok) {
      console.warn(`Step ${stepNumber} content not found`)
      return null
    }
    const content: StepContent = await response.json()
    stepCache.set(stepNumber, content)
    return content
  } catch (error) {
    console.error(`Failed to load step ${stepNumber} content:`, error)
    return null
  }
}

export async function loadAllSteps(): Promise<Map<number, StepContent>> {
  await Promise.all(Array.from({ length: 12 }, (_, index) => loadStepContent(index + 1)))
  return stepCache
}

export async function loadWorksheetTemplate(templateId: string): Promise<WorksheetTemplate | null> {
  const cached = worksheetCache.get(templateId)
  if (cached) return cached
  try {
    const response = await fetch(`/content/worksheets/${templateId}.json`)
    if (!response.ok) {
      console.warn(`Worksheet template ${templateId} not found`)
      return null
    }
    const template: WorksheetTemplate = await response.json()
    worksheetCache.set(templateId, template)
    return template
  } catch (error) {
    console.error(`Failed to load worksheet template ${templateId}:`, error)
    return null
  }
}

export function getAvailableWorksheets(): string[] {
  return ['demo-triggers', 'demo-halt']
}
