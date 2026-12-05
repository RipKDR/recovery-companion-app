import { useMemo, useState, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { ChevronLeft, ChevronRight, Heart, Lightbulb, MessageSquare, Plus, Shield, Users, X } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { getCrisisResources, regionFromTimezone } from './crisis-resources'

const TOTAL_STEPS = 5
const MAX_ITEMS = 3

// type aliases (not interfaces) so they fit the store's index-signature field types
type DraftContact = {
  id: string
  name: string
  phone: string
  relationship: string
  order: number
}

type DraftAction = {
  id: string
  label: string
  type: string
  order: number
}

export interface SafetyPlanBuilderProps {
  onComplete?: () => void
  onCancel?: () => void
}

interface StepFrameProps {
  icon: LucideIcon
  title: string
  description: string
  step: number
  progress: number
  children: ReactNode
  footer: ReactNode
}

function StepFrame({ icon: Icon, title, description, step, progress, children, footer }: StepFrameProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <Icon className="h-6 w-6 text-primary" />
            <CardTitle className="text-xl font-semibold">{title}</CardTitle>
          </div>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {children}
          <Progress value={progress} className="h-2" />
          <p className="text-center text-sm text-muted-foreground">
            Step {step} of {TOTAL_STEPS}
          </p>
          <div className="flex gap-3 pt-4">{footer}</div>
        </CardContent>
      </Card>
    </div>
  )
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick} className="h-8 w-8 p-0">
      <X className="h-4 w-4" />
    </Button>
  )
}

function AddButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <Button variant="outline" onClick={onClick} className="w-full h-11">
      <Plus className="h-4 w-4 mr-2" />
      {label}
    </Button>
  )
}

/** Five-step wizard: contacts, reasons, actions, message from sober you, crisis resources. */
export default function SafetyPlanBuilder({ onComplete, onCancel }: SafetyPlanBuilderProps) {
  const [step, setStep] = useState(1)
  const { toast } = useToast()
  const [contacts, setContacts] = useState<DraftContact[]>([])
  const [reasons, setReasons] = useState<string[]>([''])
  const [actions, setActions] = useState<DraftAction[]>([])
  const [message, setMessage] = useState('')
  const [selectedResourceIds, setSelectedResourceIds] = useState<string[]>([])
  const timezone = useRecoveryStore((s) => s.profile?.timezone)
  const createSafetyPlan = useRecoveryStore((s) => s.createSafetyPlan)

  const resources = useMemo(() => getCrisisResources(regionFromTimezone(timezone)), [timezone])
  const progress = ((step - 1) / (TOTAL_STEPS - 1)) * 100

  const addContact = () => {
    if (contacts.length >= MAX_ITEMS) {
      toast({ title: 'Maximum contacts reached', description: 'You can add up to 3 contacts to your safety plan.' })
      return
    }
    setContacts([
      ...contacts,
      { id: `contact-${Date.now()}`, name: '', phone: '', relationship: 'sponsor', order: contacts.length + 1 },
    ])
  }
  const updateContact = (id: string, updates: Partial<DraftContact>) =>
    setContacts(contacts.map((contact) => (contact.id === id ? { ...contact, ...updates } : contact)))
  const removeContact = (id: string) =>
    setContacts(contacts.filter((contact) => contact.id !== id).map((contact, index) => ({ ...contact, order: index + 1 })))

  const addReason = () => {
    if (reasons.length >= MAX_ITEMS) {
      toast({ title: 'Maximum reasons reached', description: 'You can add up to 3 reasons.' })
      return
    }
    setReasons([...reasons, ''])
  }
  const updateReason = (index: number, value: string) => {
    const next = [...reasons]
    next[index] = value
    setReasons(next)
  }
  const removeReason = (index: number) => setReasons(reasons.filter((_, i) => i !== index))

  const addAction = () => {
    if (actions.length >= MAX_ITEMS) {
      toast({ title: 'Maximum actions reached', description: 'You can add up to 3 actions.' })
      return
    }
    setActions([...actions, { id: `action-${Date.now()}`, label: '', type: 'custom', order: actions.length + 1 }])
  }
  const updateAction = (id: string, updates: Partial<DraftAction>) =>
    setActions(actions.map((action) => (action.id === id ? { ...action, ...updates } : action)))
  const removeAction = (id: string) =>
    setActions(actions.filter((action) => action.id !== id).map((action, index) => ({ ...action, order: index + 1 })))

  // Reads the render-time list on purpose: the row click and the checkbox change both fire on one tap
  // and must land on the same value, as in the original.
  const toggleResource = (id: string) =>
    setSelectedResourceIds(
      selectedResourceIds.includes(id) ? selectedResourceIds.filter((r) => r !== id) : [...selectedResourceIds, id],
    )

  const canProceed = (): boolean => {
    switch (step) {
      case 1:
        return contacts.length > 0 && contacts.every((c) => c.name.trim() && c.phone.trim())
      case 2:
        return reasons.some((r) => r.trim())
      case 3:
        return actions.length > 0 && actions.every((a) => a.label.trim())
      case 4:
        return message.trim().length >= 20
      case 5:
        return true
      default:
        return false
    }
  }

  const next = () => {
    if (step < TOTAL_STEPS) setStep(step + 1)
  }
  const back = () => {
    if (step > 1) setStep(step - 1)
  }

  const save = () => {
    createSafetyPlan({
      contacts: contacts.filter((c) => c.name.trim() && c.phone.trim()),
      reasonsNotToUse: reasons.filter((r) => r.trim()),
      actionsBeforeUsing: actions.filter((a) => a.label.trim()),
      messageFromSoberMe: message.trim(),
      crisisResources: resources.filter((r) => selectedResourceIds.includes(r.id)),
      active: true,
    })
    toast({ title: 'Safety Plan Created', description: 'Your safety plan has been saved and is ready to use.' })
    onComplete?.()
  }

  const backButton = (
    <Button variant="outline" onClick={back} className="flex-1">
      <ChevronLeft className="h-4 w-4 mr-2" />
      Back
    </Button>
  )
  const nextButton = (
    <Button onClick={next} disabled={!canProceed()} className="flex-1">
      Next
      <ChevronRight className="h-4 w-4 ml-2" />
    </Button>
  )
  const frame = { step, progress }

  if (step === 1) {
    return (
      <StepFrame
        {...frame}
        icon={Users}
        title="People to Contact"
        description="Add up to 3 people you can call or text when you're struggling (sponsor, recovery friend, family member, or crisis line)"
        footer={
          <>
            {onCancel && (
              <Button variant="outline" onClick={onCancel} className="flex-1">
                Cancel
              </Button>
            )}
            {nextButton}
          </>
        }
      >
        <div className="space-y-4">
          {contacts.map((contact) => (
            <div key={contact.id} className="space-y-3 p-4 border rounded-lg">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Contact {contact.order}</Label>
                <RemoveButton onClick={() => removeContact(contact.id)} />
              </div>
              <div className="space-y-2">
                <div>
                  <Label htmlFor={`contact-name-${contact.id}`}>Name</Label>
                  <Input
                    id={`contact-name-${contact.id}`}
                    value={contact.name}
                    onChange={(e) => updateContact(contact.id, { name: e.target.value })}
                    placeholder="Name"
                    className="mt-1"
                    aria-required="true"
                  />
                </div>
                <div>
                  <Label htmlFor={`contact-phone-${contact.id}`}>Phone</Label>
                  <Input
                    id={`contact-phone-${contact.id}`}
                    type="tel"
                    value={contact.phone}
                    onChange={(e) => updateContact(contact.id, { phone: e.target.value })}
                    placeholder="Phone number"
                    className="mt-1"
                    aria-required="true"
                  />
                </div>
                <div>
                  <Label htmlFor={`contact-relationship-${contact.id}`}>Relationship</Label>
                  <Select
                    value={contact.relationship}
                    onValueChange={(relationship) => updateContact(contact.id, { relationship })}
                  >
                    <SelectTrigger id={`contact-relationship-${contact.id}`} className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sponsor">Sponsor</SelectItem>
                      <SelectItem value="recovery-friend">Recovery Friend</SelectItem>
                      <SelectItem value="family">Family</SelectItem>
                      <SelectItem value="crisis-line">Crisis Line</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          ))}
          {contacts.length < MAX_ITEMS && <AddButton onClick={addContact} label="Add Contact" />}
        </div>
      </StepFrame>
    )
  }

  if (step === 2) {
    return (
      <StepFrame
        {...frame}
        icon={Heart}
        title="Reasons Not to Use"
        description="What are 3 reasons you don't want to use? Write these in your own words."
        footer={
          <>
            {backButton}
            {nextButton}
          </>
        }
      >
        <div className="space-y-4">
          {reasons.map((reason, index) => (
            <div key={index} className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor={`reason-${index}`}>Reason {index + 1}</Label>
                {reasons.length > 1 && <RemoveButton onClick={() => removeReason(index)} />}
              </div>
              <Textarea
                id={`reason-${index}`}
                value={reason}
                onChange={(e) => updateReason(index, e.target.value)}
                placeholder="e.g., I want to stay clean for my family..."
                className="min-h-[80px]"
              />
            </div>
          ))}
          {reasons.length < MAX_ITEMS && <AddButton onClick={addReason} label="Add Reason" />}
        </div>
      </StepFrame>
    )
  }

  if (step === 3) {
    return (
      <StepFrame
        {...frame}
        icon={Lightbulb}
        title="Actions Before Using"
        description="What are 3 things you can do before picking up? (walk, shower, meeting, breathing exercise, etc.)"
        footer={
          <>
            {backButton}
            {nextButton}
          </>
        }
      >
        <div className="space-y-4">
          {actions.map((action) => (
            <div key={action.id} className="space-y-3 p-4 border rounded-lg">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">Action {action.order}</Label>
                <RemoveButton onClick={() => removeAction(action.id)} />
              </div>
              <div className="space-y-2">
                <div>
                  <Label htmlFor={`action-label-${action.id}`}>What to do</Label>
                  <Input
                    id={`action-label-${action.id}`}
                    value={action.label}
                    onChange={(e) => updateAction(action.id, { label: e.target.value })}
                    placeholder="e.g., Go for a walk, Take a shower, Go to a meeting"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor={`action-type-${action.id}`}>Type</Label>
                  <Select value={action.type} onValueChange={(type) => updateAction(action.id, { type })}>
                    <SelectTrigger id={`action-type-${action.id}`} className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="custom">Custom Action</SelectItem>
                      <SelectItem value="tool">Recovery Tool</SelectItem>
                      <SelectItem value="meeting">Go to Meeting</SelectItem>
                      <SelectItem value="call">Call Someone</SelectItem>
                      <SelectItem value="text">Text Someone</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          ))}
          {actions.length < MAX_ITEMS && <AddButton onClick={addAction} label="Add Action" />}
        </div>
      </StepFrame>
    )
  }

  if (step === 4) {
    return (
      <StepFrame
        {...frame}
        icon={MessageSquare}
        title="Message from Sober You"
        description={'Write a message from "sober you" to "struggling you". What would you want to hear right now?'}
        footer={
          <>
            {backButton}
            {nextButton}
          </>
        }
      >
        <div className="space-y-2">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="You are strong. This feeling is temporary. You've gotten through this before. Call someone if you need help..."
            className="min-h-[200px] text-base"
            aria-label="Message from sober you"
            autoFocus
          />
          <p className="text-xs text-muted-foreground">{message.length} characters (minimum 20)</p>
        </div>
      </StepFrame>
    )
  }

  if (step === 5) {
    return (
      <StepFrame
        {...frame}
        icon={Shield}
        title="Crisis Resources"
        description="Select crisis resources available in your region. These will be included in your safety plan."
        footer={
          <>
            {backButton}
            <Button onClick={save} className="flex-1">
              Save Safety Plan
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {resources.map((resource) => {
            const selected = selectedResourceIds.includes(resource.id)
            return (
              <div
                key={resource.id}
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${selected ? 'border-primary bg-primary/5' : 'hover:bg-accent/50'}`}
                onClick={() => toggleResource(resource.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-medium">{resource.name}</h3>
                    {resource.description && (
                      <p className="text-sm text-muted-foreground mt-1">{resource.description}</p>
                    )}
                    <div className="flex gap-4 mt-2 text-sm">
                      {resource.phone && <span className="text-muted-foreground">Phone: {resource.phone}</span>}
                      {resource.text && <span className="text-muted-foreground">Text: {resource.text}</span>}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleResource(resource.id)}
                    className="h-5 w-5 mt-1"
                    aria-label={resource.name}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </StepFrame>
    )
  }

  return null
}
