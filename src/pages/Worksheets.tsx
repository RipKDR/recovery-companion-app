import { useEffect, useState } from 'react'
import { FileText, Save } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { WorksheetFieldInput } from '@/components/worksheets/WorksheetFieldInput'
import { isWorksheetTemplate, type WorksheetTemplateData } from '@/components/worksheets/types'
import { getAvailableWorksheets, loadWorksheetTemplate } from '@/lib/content-loader'

interface LoadedWorksheet {
  id: string
  template: WorksheetTemplateData | null
}

export default function Worksheets() {
  const [worksheets, setWorksheets] = useState<LoadedWorksheet[]>([])
  const [activeTemplate, setActiveTemplate] = useState<WorksheetTemplateData | null>(null)
  const [responses, setResponses] = useState<Record<string, string>>({})
  const [dialogOpen, setDialogOpen] = useState(false)
  const worksheetResponses = useRecoveryStore((s) => s.worksheetResponses)
  const saveWorksheetResponse = useRecoveryStore((s) => s.saveWorksheetResponse)
  const { toast } = useToast()

  useEffect(() => {
    Promise.all(
      getAvailableWorksheets().map(async (id) => {
        const raw = await loadWorksheetTemplate(id)
        return { id, template: isWorksheetTemplate(raw) ? raw : null }
      }),
    ).then(setWorksheets)
  }, [])

  // Responses are saved with the template's own id ("halt"), not the file id ("demo-halt").
  // The original counted by file id, so its count stayed 0.
  const savedCount = (template: WorksheetTemplateData) =>
    Object.values(worksheetResponses).filter((response) => response.templateId === template.id).length

  const openWorksheet = (worksheetId: string) => {
    const worksheet = worksheets.find((w) => w.id === worksheetId)
    if (worksheet?.template) {
      setActiveTemplate(worksheet.template)
      setResponses({})
      setDialogOpen(true)
    }
  }

  const closeWorksheet = () => {
    setDialogOpen(false)
    setActiveTemplate(null)
    setResponses({})
  }

  const setFieldValue = (fieldId: string, value: string) => {
    setResponses((previous) => ({ ...previous, [fieldId]: value }))
  }

  const validate = () => {
    if (!activeTemplate) return false
    const missing = activeTemplate.fields
      .filter((field) => field.required)
      .filter((field) => {
        const value = responses[field.id]
        return value == null || value === ''
      })
    if (missing.length > 0) {
      toast({
        title: 'Missing required fields',
        description: `Please fill in: ${missing.map((field) => field.label).join(', ')}`,
        variant: 'destructive',
      })
      return false
    }
    return true
  }

  const handleSave = () => {
    if (!validate() || !activeTemplate) return
    saveWorksheetResponse({ templateId: activeTemplate.id, responses })
    toast({ title: 'Response saved', description: 'Your worksheet response has been recorded.' })
    closeWorksheet()
  }

  return (
    <>
      <div className="max-w-4xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-8">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold text-foreground mb-2" data-testid="text-worksheets-title">
            Worksheets
          </h1>
          <p className="text-base text-muted-foreground">Structured exercises to support your recovery</p>
        </header>
        <div className="space-y-6">
          {worksheets.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p>Loading worksheets...</p>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {worksheets.map((worksheet) => {
              if (!worksheet.template) {
                return (
                  <Card key={worksheet.id} className="opacity-50">
                    <CardHeader>
                      <CardTitle>Worksheet not available</CardTitle>
                      <CardDescription>Template file missing for {worksheet.id}</CardDescription>
                    </CardHeader>
                  </Card>
                )
              }
              const completed = savedCount(worksheet.template)
              return (
                <Card
                  key={worksheet.id}
                  className="cursor-pointer hover-elevate active-elevate-2 transition-all"
                  onClick={() => openWorksheet(worksheet.id)}
                  data-testid={`worksheet-${worksheet.id}`}
                >
                  <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <FileText className="h-5 w-5 text-primary" />
                        <CardTitle>{worksheet.template.title}</CardTitle>
                      </div>
                      <CardDescription>{worksheet.template.description}</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>Saved Responses</span>
                        <span>{completed}</span>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full mt-4"
                      onClick={(event) => {
                        event.stopPropagation()
                        openWorksheet(worksheet.id)
                      }}
                      data-testid={`button-start-${worksheet.id}`}
                    >
                      {completed === 0 ? 'Complete This Worksheet' : 'Add New Response'}
                    </Button>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {activeTemplate?.title}
            </DialogTitle>
            <DialogDescription>{activeTemplate?.description}</DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            {activeTemplate?.fields.map((field) => (
              <div key={field.id} className="space-y-2">
                <Label htmlFor={field.id} className="flex items-center gap-2">
                  {field.label}
                  {field.required && <span className="text-destructive">*</span>}
                </Label>
                {field.help && !field.required && <p className="text-sm text-muted-foreground">{field.help}</p>}
                <WorksheetFieldInput
                  field={field}
                  value={responses[field.id] || ''}
                  onChange={(value) => setFieldValue(field.id, value)}
                />
              </div>
            ))}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={closeWorksheet} data-testid="button-cancel-worksheet">
              Cancel
            </Button>
            <Button onClick={handleSave} className="gap-2" data-testid="button-save-worksheet">
              <Save className="h-4 w-4" />
              Save Response
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
