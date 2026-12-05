import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Sparkles, X } from 'lucide-react'
import { useLocation } from 'wouter'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useRecoveryStore } from '@/store'
import { TextPromptDialog } from './TextPromptDialog'
import { isSceneActionType, type SceneAction, type SceneDraft, type SceneView } from './scene-data'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const ACTION_TYPE_OPTIONS = [
  { value: 'call', label: 'Call Contact' },
  { value: 'text', label: 'Text Contact' },
  { value: 'tool', label: 'Use Tool' },
  { value: 'reminder', label: 'Reminder' },
  { value: 'custom', label: 'Custom Action' },
  { value: 'meeting', label: 'Find Meeting' },
  { value: 'safety-plan', label: 'Open Safety Plan' },
]
const TOOLS = ['breathing', 'grounding', 'meditation', 'journal', 'affirmations']
const TOTAL_STEPS = 6

const PROMPTS = {
  trigger: {
    title: 'Add Trigger',
    description: 'Enter a trigger (e.g., loneliness, stress, boredom):',
  },
  warning: {
    title: 'Add Warning Sign',
    description: 'Enter an early warning sign (e.g., tight chest, racing thoughts):',
  },
}

function emptyDraft(): SceneDraft {
  return {
    label: '',
    description: '',
    triggers: [],
    earlyWarningSigns: [],
    actions: [],
    messageFromSoberMe: '',
    active: true,
    timeTriggers: undefined,
  }
}

function labelPlaceholder(type: string) {
  if (type === 'safety-plan') return 'e.g., Open Safety Plan'
  if (type === 'call') return 'e.g., Call Sarah'
  if (type === 'tool') return 'e.g., Do breathing exercise'
  return 'e.g., Action label'
}

function validate(draft: SceneDraft): string[] {
  const errors: string[] = []
  if (draft.label.trim().length < 3) errors.push('Scene name must be at least 3 characters')
  if (draft.triggers.length === 0) errors.push('Add at least one trigger')
  if (draft.earlyWarningSigns.length === 0) errors.push('Add at least one early warning sign')
  if (draft.actions.length === 0) errors.push('Add at least one action')
  if (draft.messageFromSoberMe.trim().length < 10) errors.push('Message from sober you must be at least 10 characters')
  draft.actions.forEach((action, index) => {
    if (!action.label.trim()) errors.push(`Action ${index + 1} must have a label`)
    if ((action.type === 'call' || action.type === 'text') && !action.contactId && !action.data)
      errors.push(`Action ${index + 1}: Select a contact or provide phone number`)
    if (action.type === 'tool' && !action.data) errors.push(`Action ${index + 1}: Select a tool`)
  })
  return errors
}

interface SceneEditorProps {
  scene?: SceneView
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Six-step wizard that creates (or edits) a recovery scene. */
export function SceneEditor({ scene, open, onOpenChange }: SceneEditorProps) {
  const [, navigate] = useLocation()
  const [step, setStep] = useState(1)
  const [draft, setDraft] = useState<SceneDraft>(emptyDraft)
  const [promptKind, setPromptKind] = useState<keyof typeof PROMPTS | null>(null)
  const createRecoveryScene = useRecoveryStore((state) => state.createRecoveryScene)
  const updateRecoveryScene = useRecoveryStore((state) => state.updateRecoveryScene)
  const getContacts = useRecoveryStore((state) => state.getContacts)
  const contacts = getContacts()
  const isEditing = Boolean(scene)

  useEffect(() => {
    if (!open) return
    setDraft(
      scene
        ? {
            label: scene.label,
            description: scene.description || '',
            triggers: [...scene.triggers],
            earlyWarningSigns: [...scene.earlyWarningSigns],
            actions: [...scene.actions],
            messageFromSoberMe: scene.messageFromSoberMe,
            active: scene.active,
            timeTriggers: scene.timeTriggers,
          }
        : emptyDraft(),
    )
    setStep(1)
  }, [scene, open])

  const update = (changes: Partial<SceneDraft>) => setDraft({ ...draft, ...changes })

  const addPromptValue = (value: string) => {
    if (promptKind === 'trigger') update({ triggers: [...draft.triggers, value] })
    if (promptKind === 'warning') update({ earlyWarningSigns: [...draft.earlyWarningSigns, value] })
  }

  const addAction = () => {
    const action: SceneAction = {
      id: `action_${Date.now()}`,
      type: 'custom',
      label: '',
      data: '',
      order: draft.actions.length + 1,
    }
    update({ actions: [...draft.actions, action] })
  }

  const updateAction = (index: number, changes: Partial<SceneAction>) => {
    const actions = [...draft.actions]
    const updated = { ...actions[index], ...changes }
    if (changes.type === 'safety-plan' && !updated.label.trim()) updated.label = 'Open Safety Plan'
    actions[index] = updated
    update({ actions })
  }

  const save = () => {
    const errors = validate(draft)
    if (errors.length > 0) {
      alert(`Please fix the following:\n\n${errors.join('\n')}`)
      return
    }
    try {
      if (isEditing && scene) {
        updateRecoveryScene(scene.id, draft)
      } else {
        const created: SceneDraft = {
          label: draft.label.trim(),
          description: draft.description?.trim(),
          triggers: draft.triggers,
          earlyWarningSigns: draft.earlyWarningSigns,
          actions: draft.actions,
          messageFromSoberMe: draft.messageFromSoberMe.trim(),
          active: draft.active ?? true,
          timeTriggers: draft.timeTriggers,
        }
        createRecoveryScene(created)
      }
      onOpenChange(false)
    } catch (error) {
      console.error('Failed to save scene:', error)
      alert(`Failed to save scene: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  const isStepValid = () => {
    switch (step) {
      case 1:
        return Boolean(draft.label)
      case 2:
        return draft.triggers.length > 0
      case 3:
        return draft.earlyWarningSigns.length > 0
      case 4:
        return draft.actions.length > 0
      case 5:
        return Boolean(draft.messageFromSoberMe)
      default:
        return true
    }
  }

  const askCopilot = () => {
    const message = draft.label
      ? `I'm creating a recovery scene called "${draft.label}". ${draft.description ? `Description: ${draft.description}. ` : ''}Can you help me identify triggers, early warning signs, and actions for this scene?`
      : 'I need help creating a recovery scene. Can you suggest triggers, early warning signs, and actions?'
    sessionStorage.setItem('copilot_initial_message', message)
    navigate('/ai-sponsor')
  }

  const chipList = (items: string[], variant: 'default' | 'secondary', onRemove: (index: number) => void) => (
    <div className="flex flex-wrap gap-2 mb-2">
      {items.map((item, index) => (
        <Badge key={index} variant={variant} className="text-sm py-1 px-2">
          {item}
          <button onClick={() => onRemove(index)} className="ml-2 hover:opacity-70" aria-label={`Remove ${item}`}>
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
    </div>
  )

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="label">Scene Name *</Label>
              <Input
                id="label"
                placeholder="e.g., Home alone after 10pm"
                value={draft.label}
                onChange={(event) => update({ label: event.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                placeholder="Describe when this scene typically occurs..."
                value={draft.description || ''}
                onChange={(event) => update({ description: event.target.value })}
                className="mt-1"
                rows={3}
              />
            </div>
            <div>
              <Button type="button" variant="outline" size="sm" onClick={askCopilot} className="gap-2">
                <Sparkles className="h-3 w-3" />
                Help me create this scene
              </Button>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="active"
                checked={draft.active}
                onCheckedChange={(checked) => update({ active: checked === true })}
              />
              <Label htmlFor="active" className="cursor-pointer">
                Active (scene will be available for use)
              </Label>
            </div>
          </div>
        )
      case 2:
        return (
          <div className="space-y-4">
            <div>
              <Label>Triggers *</Label>
              <p className="text-sm text-muted-foreground mb-2">
                What situations, feelings, or thoughts tend to lead to this scene?
              </p>
              {chipList(draft.triggers, 'default', (index) =>
                update({ triggers: draft.triggers.filter((_, itemIndex) => itemIndex !== index) }),
              )}
              <Button type="button" variant="outline" onClick={() => setPromptKind('trigger')} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Trigger
              </Button>
            </div>
          </div>
        )
      case 3:
        return (
          <div className="space-y-4">
            <div>
              <Label>Early Warning Signs *</Label>
              <p className="text-sm text-muted-foreground mb-2">
                What body cues or thoughts signal that this scene is starting?
              </p>
              {chipList(draft.earlyWarningSigns, 'secondary', (index) =>
                update({ earlyWarningSigns: draft.earlyWarningSigns.filter((_, itemIndex) => itemIndex !== index) }),
              )}
              <Button type="button" variant="outline" onClick={() => setPromptKind('warning')} size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Warning Sign
              </Button>
            </div>
          </div>
        )
      case 4:
        return (
          <div className="space-y-4">
            <div>
              <Label>Actions *</Label>
              <p className="text-sm text-muted-foreground mb-2">
                What actions should be taken when this scene is activated? (Add up to 3)
              </p>
              {draft.actions.map((action, index) => (
                <div key={index} className="border rounded-lg p-4 space-y-3 mb-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Action {index + 1}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => update({ actions: draft.actions.filter((_, itemIndex) => itemIndex !== index) })}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  <div>
                    <Label>Type</Label>
                    <Select
                      value={action.type}
                      onValueChange={(value) => isSceneActionType(value) && updateAction(index, { type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ACTION_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Label</Label>
                    <Input
                      value={action.label}
                      onChange={(event) => updateAction(index, { label: event.target.value })}
                      placeholder={labelPlaceholder(action.type)}
                    />
                  </div>
                  {action.type === 'call' || action.type === 'text' ? (
                    <div>
                      <Label>Contact</Label>
                      <Select
                        value={action.contactId || ''}
                        onValueChange={(value) => updateAction(index, { contactId: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select contact" />
                        </SelectTrigger>
                        <SelectContent>
                          {contacts.map((contact) => (
                            <SelectItem key={contact.id} value={contact.id}>
                              {contact.name} {contact.phone && `(${contact.phone})`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : action.type === 'tool' ? (
                    <div>
                      <Label>Tool</Label>
                      <Select value={action.data} onValueChange={(value) => updateAction(index, { data: value })}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select tool" />
                        </SelectTrigger>
                        <SelectContent>
                          {TOOLS.map((tool) => (
                            <SelectItem key={tool} value={tool}>
                              {tool.charAt(0).toUpperCase() + tool.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : action.type === 'safety-plan' ? (
                    <div className="text-sm text-muted-foreground p-2 bg-muted/30 rounded-md">
                      This action will open your Safety Plan when the scene is activated. No additional configuration
                      needed.
                    </div>
                  ) : (
                    <div>
                      <Label>Data / Details</Label>
                      <Input
                        value={action.data}
                        onChange={(event) => updateAction(index, { data: event.target.value })}
                        placeholder={
                          action.type === 'reminder'
                            ? 'Reminder text...'
                            : action.type === 'custom'
                              ? 'Action details...'
                              : 'Additional data...'
                        }
                      />
                    </div>
                  )}
                </div>
              ))}
              {draft.actions.length < 3 && (
                <Button type="button" variant="outline" onClick={addAction} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Action
                </Button>
              )}
            </div>
          </div>
        )
      case 5:
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="message">Message from Sober You *</Label>
              <p className="text-sm text-muted-foreground mb-2">
                Write a message that your sober self would want your struggling self to hear right now.
              </p>
              <Textarea
                id="message"
                placeholder="Remember: This feeling is temporary. You are strong. Call someone if needed..."
                value={draft.messageFromSoberMe}
                onChange={(event) => update({ messageFromSoberMe: event.target.value })}
                className="mt-1"
                rows={6}
              />
            </div>
          </div>
        )
      case 6: {
        const days = draft.timeTriggers?.dayOfWeek || []
        const range = draft.timeTriggers?.timeRange
        return (
          <div className="space-y-4">
            <div>
              <Label>Time Triggers (Optional)</Label>
              <p className="text-sm text-muted-foreground mb-2">When does this scene typically occur?</p>
              <div className="space-y-3">
                <div>
                  <Label>Days of Week</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {DAYS.map((day, index) => {
                      const isSelected = days.includes(index)
                      return (
                        <Button
                          key={index}
                          type="button"
                          variant={isSelected ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => {
                            const next = isSelected ? days.filter((value) => value !== index) : [...days, index]
                            update({
                              timeTriggers: { ...draft.timeTriggers, dayOfWeek: next.length > 0 ? next : undefined },
                            })
                          }}
                        >
                          {day.slice(0, 3)}
                        </Button>
                      )
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Start Time</Label>
                    <Input
                      type="time"
                      value={range?.start || ''}
                      onChange={(event) =>
                        update({
                          timeTriggers: {
                            ...draft.timeTriggers,
                            timeRange: { start: event.target.value, end: range?.end || '23:59' },
                          },
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label>End Time</Label>
                    <Input
                      type="time"
                      value={range?.end || ''}
                      onChange={(event) =>
                        update({
                          timeTriggers: {
                            ...draft.timeTriggers,
                            timeRange: { start: range?.start || '00:00', end: event.target.value },
                          },
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      }
      default:
        return null
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Recovery Scene' : 'Create Recovery Scene'}</DialogTitle>
          <DialogDescription>
            Step {step} of {TOTAL_STEPS}: Create a situation-specific playbook for high-risk moments
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Progress value={(step / TOTAL_STEPS) * 100} className="h-2" />
          {renderStep()}
          <div className="flex justify-between pt-4">
            <Button type="button" variant="outline" onClick={() => setStep(Math.max(1, step - 1))} disabled={step === 1}>
              <ChevronLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            {step < TOTAL_STEPS ? (
              <Button type="button" onClick={() => setStep(Math.min(TOTAL_STEPS, step + 1))} disabled={!isStepValid()}>
                Next
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button type="button" onClick={save}>
                {isEditing ? 'Save Changes' : 'Create Scene'}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
      <TextPromptDialog
        open={promptKind !== null}
        onOpenChange={(isOpen) => !isOpen && setPromptKind(null)}
        title={promptKind ? PROMPTS[promptKind].title : ''}
        description={promptKind ? PROMPTS[promptKind].description : ''}
        onSubmit={addPromptValue}
      />
    </Dialog>
  )
}
