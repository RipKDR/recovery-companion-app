import { useEffect, useRef, useState } from 'react'
import { CircleCheckBig, Heart, MessageSquare, Phone, Shield } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { readActions, readContacts, readCrisisResources } from './plan-fields'

interface SafetyPlanViewerProps {
  onClose?: () => void
}

/** Shows the saved safety plan; mounting it logs one manual activation. */
export default function SafetyPlanViewer({ onClose }: SafetyPlanViewerProps) {
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [outcome, setOutcome] = useState<string>()
  const [notes, setNotes] = useState('')
  const { toast } = useToast()
  const plan = useRecoveryStore((s) => s.safetyPlan)
  const activateSafetyPlan = useRecoveryStore((s) => s.activateSafetyPlan)
  const completeSafetyPlanAction = useRecoveryStore((s) => s.completeSafetyPlanAction)
  const contactSafetyPlanPerson = useRecoveryStore((s) => s.contactSafetyPlanPerson)
  const recordSafetyPlanOutcome = useRecoveryStore((s) => s.recordSafetyPlanOutcome)
  const [usageId, setUsageId] = useState<string | null>(null)
  const [completedActions, setCompletedActions] = useState<Set<string>>(new Set())
  // Fix: the original re-ran activation as the plan object changed and logged ~50 usages per open.
  const activated = useRef(false)

  useEffect(() => {
    if (!plan || activated.current) return
    activated.current = true
    try {
      setUsageId(activateSafetyPlan('manual'))
    } catch (error) {
      console.error('Failed to activate safety plan:', error)
    }
  }, [plan, activateSafetyPlan])

  if (!plan) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">No safety plan found.</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const contacts = readContacts(plan)
  const actions = readActions(plan)
  const crisisResources = readCrisisResources(plan)
  const reasons = plan.reasonsNotToUse ?? []

  const recordContact = (phone: string) => {
    if (!usageId) return
    const contact = contacts.find((c) => c.phone === phone)
    if (contact) contactSafetyPlanPerson(contact.id)
  }
  const call = (phone: string) => {
    window.location.href = `tel:${phone}`
    recordContact(phone)
  }
  const text = (phone: string) => {
    window.location.href = `sms:${phone}`
    recordContact(phone)
  }
  const completeAction = (actionId: string) => {
    if (!usageId) return
    completeSafetyPlanAction(actionId)
    setCompletedActions(new Set([...completedActions, actionId]))
  }
  const requestClose = () => {
    if (usageId && !completedActions.size) {
      toast({
        title: 'Safety Plan Available',
        description: 'Your safety plan is always available. Consider completing an action before closing.',
        variant: 'default',
      })
    }
    setFeedbackOpen(true)
  }
  const submitFeedback = () => {
    if (usageId && outcome) {
      recordSafetyPlanOutcome(usageId, outcome, notes)
      toast({ title: 'Thank you', description: 'Your feedback helps improve your safety plan.' })
    }
    setFeedbackOpen(false)
    onClose?.()
  }

  return (
    <>
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-2xl mx-auto space-y-6">
          <Card className="border-primary/50 bg-primary/5" role="region" aria-labelledby="sober-message-heading">
            <CardContent className="p-6">
              <div className="flex items-start gap-3">
                <Heart className="h-6 w-6 text-primary shrink-0 mt-1" aria-hidden="true" />
                <div className="flex-1">
                  <h2 id="sober-message-heading" className="text-lg font-semibold mb-2">
                    Message from Sober You
                  </h2>
                  <p className="text-base leading-relaxed whitespace-pre-wrap" role="article">
                    {plan.messageFromSoberMe}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {reasons.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Reasons Not to Use</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {reasons.map((reason, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <CircleCheckBig className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                      <span className="text-base">{reason}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card role="region" aria-labelledby="contacts-heading">
            <CardHeader>
              <CardTitle id="contacts-heading" className="text-lg">
                People to Contact
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {contacts.map((contact) => (
                <div key={contact.id} className="flex items-center justify-between p-4 border rounded-lg bg-card">
                  <div className="flex-1">
                    <h3 className="font-medium text-base">{contact.name}</h3>
                    <p className="text-sm text-muted-foreground capitalize">{contact.relationship.replace('-', ' ')}</p>
                    {contact.phone && <p className="text-sm text-muted-foreground mt-1">{contact.phone}</p>}
                  </div>
                  <div className="flex gap-2">
                    {contact.phone && (
                      <>
                        <Button
                          size="lg"
                          onClick={() => contact.phone && call(contact.phone)}
                          className="min-h-[44px] min-w-[44px] p-0"
                          aria-label={`Call ${contact.name} at ${contact.phone}`}
                          title={`Call ${contact.name}`}
                        >
                          <Phone className="h-5 w-5" aria-hidden="true" />
                        </Button>
                        <Button
                          size="lg"
                          variant="outline"
                          onClick={() => contact.phone && text(contact.phone)}
                          className="min-h-[44px] min-w-[44px] p-0"
                          aria-label={`Text ${contact.name} at ${contact.phone}`}
                          title={`Text ${contact.name}`}
                        >
                          <MessageSquare className="h-5 w-5" aria-hidden="true" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {actions.length > 0 && (
            <Card role="region" aria-labelledby="actions-heading">
              <CardHeader>
                <CardTitle id="actions-heading" className="text-lg">
                  Actions Before Using
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {actions.map((action) => {
                  const done = completedActions.has(action.id)
                  return (
                    <div
                      key={action.id}
                      className={`p-4 border rounded-lg transition-colors ${done ? 'bg-primary/10 border-primary/50' : 'bg-card'}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-base">{action.label}</h3>
                          <p className="text-sm text-muted-foreground capitalize mt-1">{action.type.replace('-', ' ')}</p>
                        </div>
                        {done ? (
                          <div className="flex items-center gap-2 text-primary" role="status" aria-label={`${action.label} completed`}>
                            <CircleCheckBig className="h-5 w-5" aria-hidden="true" />
                            <span className="text-sm font-medium">Completed</span>
                          </div>
                        ) : (
                          <Button
                            size="lg"
                            onClick={() => completeAction(action.id)}
                            className="min-h-[44px]"
                            aria-label={`Mark ${action.label} as complete`}
                          >
                            Mark Complete
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          )}

          {crisisResources.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">Crisis Resources</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {crisisResources.map((resource) => (
                  <div key={resource.id} className="p-4 border rounded-lg bg-card">
                    <h3 className="font-medium text-base">{resource.name}</h3>
                    {resource.description && <p className="text-sm text-muted-foreground mt-1">{resource.description}</p>}
                    <div className="flex gap-4 mt-3">
                      {resource.phone && (
                        <Button size="lg" onClick={() => resource.phone && call(resource.phone)} className="min-h-[44px]">
                          <Phone className="h-4 w-4 mr-2" />
                          Call {resource.phone}
                        </Button>
                      )}
                      {resource.text && (
                        <Button
                          size="lg"
                          variant="outline"
                          onClick={() => resource.text && text(resource.text)}
                          className="min-h-[44px]"
                        >
                          <MessageSquare className="h-4 w-4 mr-2" />
                          Text {resource.text}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <div className="flex justify-center pt-4">
            <Button variant="outline" size="lg" onClick={requestClose} className="min-h-[44px] px-8">
              Close Safety Plan
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Did this help?</DialogTitle>
            <DialogDescription>Your feedback helps improve your safety plan for next time.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="safety-plan-outcome">Outcome</Label>
              <Select value={outcome} onValueChange={setOutcome}>
                <SelectTrigger id="safety-plan-outcome">
                  <SelectValue placeholder="Select outcome" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="helped">It helped</SelectItem>
                  <SelectItem value="partial">It helped somewhat</SelectItem>
                  <SelectItem value="didnt-help">It didn't help</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="outcome-notes">Notes (optional)</Label>
              <Textarea
                id="outcome-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="What worked? What didn't?"
                className="min-h-[100px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFeedbackOpen(false)}>
              Skip
            </Button>
            <Button onClick={submitFeedback} disabled={!outcome}>
              Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
