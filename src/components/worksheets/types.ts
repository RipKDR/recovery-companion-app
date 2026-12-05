export type WorksheetFieldType = 'text' | 'textarea' | 'number' | 'select'

export interface WorksheetField {
  id: string
  label: string
  type: WorksheetFieldType | string
  options?: string[]
  required?: boolean
  help?: string
}

export interface WorksheetTemplateData {
  id: string
  title: string
  description: string
  fields: WorksheetField[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isWorksheetField(value: unknown): value is WorksheetField {
  return (
    isRecord(value) && typeof value.id === 'string' && typeof value.label === 'string' && typeof value.type === 'string'
  )
}

/** Narrows content-loader JSON to the worksheet template shape this page renders. */
export function isWorksheetTemplate(value: unknown): value is WorksheetTemplateData {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    Array.isArray(value.fields) &&
    value.fields.every(isWorksheetField)
  )
}
