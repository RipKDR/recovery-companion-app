import { useCallback, useEffect, useMemo, useState } from 'react'
import { Calendar, CircleCheck, FileText, MessageSquare, Phone, Shield, Wrench } from 'lucide-react'
import { useLocation } from 'wouter'
import SafetyPlanBuilder from '@/components/safety-plan/SafetyPlanBuilder'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { useRecoveryStore } from '@/store'
import SafetyPlanViewer from '@/components/safety-plan/SafetyPlanViewer'
import { toSceneView, type SceneAction, type SceneActionType } from './scene-data'

const TOOL_ROUTES: Record<string, string> = {
  breathing: '/emergency?tool=breathing',
  grounding: '/emergency?tool=grounding',
  meditation: '/resources?tool=meditation',
  journal: '/journal?quick=true',
  affirmations: '/resources?tool=affirmations',
}

function ActionIcon({ type }: { type: SceneActionType }) {
  switch (type) {
    case 'call':
      return <Phone className="h-5 w-5" />
    case 'text':
      return <MessageSquare className="h-5 w-5" />
    case 'tool':
      return <Wrench className="h-5 w-5" />
    case 'meeting':
      return <Calendar className="h-5 w-5" />
    case 'safety-plan':
      return <Shield className="h-5 w-5" />
    default:
      return <FileText className="h-5 w-5" />
  }
}

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'An unexpected error occurred.')

interface ScenePlayerProps {
  sceneId: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Plays a recovery scene: triggers, message from sober you, actions to tick off and an outcome survey. */
export function ScenePlayer({ sceneId, open, onOpenChange }: ScenePlayerProps) {
  const [usageId, setUsageId] = useState<string | null>(null)
  const [completedActions, setCompletedActions] = useState<Set<string>>(new Set())
  const [outcome, setOutcome] = useState<string>()
  const [notes, setNotes] = useState('')
  const [isFeedbackVisible, setIsFeedbackVisible] = useState(false)
  const [isSafetyPlanOpen, setIsSafetyPlanOpen] = useState(false)
  const [isSafetyPlanBuilderOpen, setIsSafetyPlanBuilderOpen] = useState(false)
  const { toast } = useToast()
  const [, navigate] = useLocation()
  const storedScene = useRecoveryStore((state) => state.recoveryScenes?.[sceneId])
  const activateScene = useRecoveryStore((state) => state.activateScene)
  const completeSceneAction = useRecoveryStore((state) => state.completeSceneAction)
  const recordSceneOutcome = useRecoveryStore((state) => state.recordSceneOutcome)
  const getContacts = useRecoveryStore((state) => state.getContacts)
  const getSafetyPlan = useRecoveryStore((state) => state.getSafetyPlan)
  const activateSafetyPlan = useRecoveryStore((state) => state.activateSafetyPlan)
  const scene = useMemo(() => (storedScene ? toSceneView(storedScene) : null), [storedScene])
  const contacts = getContacts()

  const resetUsage = () => {
    setCompletedActions(new Set())
    setOutcome(undefined)
    setNotes('')
    setIsFeedbackVisible(false)
  }

  useEffect(() => {
    if (open && scene && !usageId) {
      try {
        setUsageId(activateScene(sceneId, 'manual'))
        resetUsage()
      } catch (error) {
        console.error('Failed to activate scene:', error)
        toast({ title: 'Failed to activate scene', description: errorMessage(error), variant: 'destructive' })
        onOpenChange(false)
      }
    }
    if (!open) {
      setUsageId(null)
      resetUsage()
    }
    // Activation runs once per open, as in the original, so only open and sceneId are dependencies.
  }, [open, sceneId])

  const runAction = useCallback(
    (action: SceneAction) => {
      if (completedActions.has(action.id)) return
      try {
        const contact = action.contactId ? contacts.find((person) => person.id === action.contactId) : undefined
        const missingPhone = () =>
          toast({
            title: 'Contact missing phone number',
            description: `${contact?.name || 'This contact'} does not have a phone number configured.`,
            variant: 'destructive',
          })
        switch (action.type) {
          case 'call':
            if (action.contactId) {
              if (!contact?.phone) return missingPhone()
              window.location.href = `tel:${contact.phone}`
            } else if (action.data.startsWith('tel:')) {
              window.location.href = action.data
            } else {
              toast({
                title: 'Call action not configured',
                description: 'Please configure a contact or phone number for this action.',
                variant: 'destructive',
              })
              return
            }
            break
          case 'text':
            if (action.contactId) {
              if (!contact?.phone) return missingPhone()
              window.location.href = `sms:${contact.phone}`
            } else {
              toast({
                title: 'Text action not configured',
                description: 'Please configure a contact for this action.',
                variant: 'destructive',
              })
              return
            }
            break
          case 'tool':
            navigate(TOOL_ROUTES[action.data] || '/emergency')
            onOpenChange(false)
            break
          case 'meeting':
            navigate('/meetings')
            onOpenChange(false)
            break
          case 'reminder':
          case 'custom':
            toast({ title: action.label, description: action.data || 'Reminder' })
            break
          case 'safety-plan':
            if (getSafetyPlan()) {
              activateSafetyPlan('scene')
              setIsSafetyPlanOpen(true)
            } else {
              setIsSafetyPlanBuilderOpen(true)
            }
            break
        }
        if (usageId) {
          completeSceneAction(usageId, action.id)
          setCompletedActions((previous) => new Set([...previous, action.id]))
          toast({ title: 'Action completed', description: `Completed: ${action.label}` })
        }
      } catch (error) {
        toast({ title: 'Failed to execute action', description: errorMessage(error), variant: 'destructive' })
      }
    },
    [completedActions, contacts, getSafetyPlan, activateSafetyPlan, usageId, completeSceneAction, toast, navigate, onOpenChange],
  )

  const saveFeedback = useCallback(() => {
    if (!usageId || !outcome) return
    try {
      recordSceneOutcome(usageId, outcome, notes || undefined)
      setIsFeedbackVisible(false)
      toast({ title: 'Feedback saved', description: 'Thank you for sharing how this scene helped you.' })
      setTimeout(() => onOpenChange(false), 1000)
    } catch (error) {
      toast({ title: 'Failed to save feedback', description: errorMessage(error), variant: 'destructive' })
    }
  }, [usageId, outcome, notes, recordSceneOutcome, toast, onOpenChange])

  const sortedActions = useMemo(() => [...(scene?.actions ?? [])].sort((a, b) => a.order - b.order), [scene])

  if (!scene) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Scene Not Found</DialogTitle>
            <DialogDescription>The recovery scene you're looking for doesn't exist or has been deleted.</DialogDescription>
          </DialogHeader>
          <Button onClick={() => onOpenChange(false)} className="w-full">
            Close
          </Button>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl">{scene.label}</DialogTitle>
          <DialogDescription>Your recovery playbook for this moment</DialogDescription>
        </DialogHeader>
        <div className="space-y-6">
          {(scene.triggers.length > 0 || scene.earlyWarningSigns.length > 0) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Recognize This?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {scene.triggers.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2">Triggers:</p>
                    <div className="flex flex-wrap gap-2">
                      {scene.triggers.map((trigger, index) => (
                        <Badge key={index} variant="default">
                          {trigger}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {scene.earlyWarningSigns.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-2">Early Warning Signs:</p>
                    <div className="flex flex-wrap gap-2">
                      {scene.earlyWarningSigns.map((sign, index) => (
                        <Badge key={index} variant="secondary">
                          {sign}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card className="bg-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="text-lg">Message from Sober You</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-base leading-relaxed">{scene.messageFromSoberMe}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Your Actions</CardTitle>
              <CardDescription>Complete these actions to navigate this moment safely</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {sortedActions.map((action) => {
                const isDone = completedActions.has(action.id)
                return (
                  <Button
                    key={action.id}
                    variant={isDone ? 'secondary' : 'default'}
                    size="lg"
                    className="w-full justify-start h-auto py-4 px-4"
                    onClick={() => runAction(action)}
                    disabled={isDone}
                    aria-label={`${action.label}${isDone ? ' (completed)' : ''}`}
                  >
                    <div className="flex items-center gap-3 flex-1">
                      {isDone ? (
                        <CircleCheck className="h-5 w-5 text-green-600" aria-hidden="true" />
                      ) : (
                        <ActionIcon type={action.type} />
                      )}
                      <span className="flex-1 text-left">{action.label}</span>
                    </div>
                  </Button>
                )
              })}
            </CardContent>
          </Card>

          {completedActions.size > 0 && !isFeedbackVisible && (
            <div className="flex justify-center">
              <Button onClick={() => setIsFeedbackVisible(true)} variant="outline">
                How did this help?
              </Button>
            </div>
          )}

          {isFeedbackVisible && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">How did this scene help?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <RadioGroup value={outcome} onValueChange={setOutcome}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="helped" id="helped" />
                    <Label htmlFor="helped" className="cursor-pointer">
                      It helped
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="partial" id="partial" />
                    <Label htmlFor="partial" className="cursor-pointer">
                      Partially helpful
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="didnt-help" id="didnt-help" />
                    <Label htmlFor="didnt-help" className="cursor-pointer">
                      Didn't help
                    </Label>
                  </div>
                </RadioGroup>
                <div>
                  <Label htmlFor="notes">Notes (Optional)</Label>
                  <Textarea
                    id="notes"
                    placeholder="What worked? What didn't? How can this scene be improved?"
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    rows={3}
                    className="mt-1"
                  />
                </div>
                <Button onClick={saveFeedback} className="w-full" disabled={!outcome}>
                  Save Feedback
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>

      <Dialog open={isSafetyPlanOpen} onOpenChange={setIsSafetyPlanOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
          <SafetyPlanViewer onClose={() => setIsSafetyPlanOpen(false)} />
        </DialogContent>
      </Dialog>
      <Dialog open={isSafetyPlanBuilderOpen} onOpenChange={setIsSafetyPlanBuilderOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
          <SafetyPlanBuilder
            onComplete={() => {
              setIsSafetyPlanBuilderOpen(false)
              setIsSafetyPlanOpen(true)
            }}
            onCancel={() => setIsSafetyPlanBuilderOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}
