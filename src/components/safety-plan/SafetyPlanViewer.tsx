import { useId, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Check, MessageCircle, Pencil, Phone } from 'lucide-react'
import { DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Submit } from '@/components/home/check-in-kit'
import { Section } from '@/components/ui/section'
import { haptics } from '@/lib/haptics'
import { useReduceMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import type { SafetyPlan } from '@/store/types'
import {
  dial,
  formatLineNumber,
  readActions,
  readContacts,
  readCrisisResources,
  relationshipLabel,
} from './plan-fields'

const LABEL = 'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground'
const ACTION =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
const QUIET_ACTION = cn(ACTION, 'bg-foreground/[0.07] text-foreground hover:bg-foreground/[0.11]')
const STRONG_ACTION = cn(ACTION, 'bg-foreground text-background')

const NONE_DONE: string[] = []

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

export interface SafetyPlanViewerProps {
  plan: SafetyPlan
  /** The opening this view records into. Null when the member is looking over a plan they have just saved. */
  usageId: string | null
  onEdit: () => void
  onDone: () => void
}

/**
 * The plan, read back in the member's own words: the note first, then people to call, things to try, reasons, and
 * lines that always answer. Calls, texts and things tried are kept with the opening, so the plan can show later
 * what got used.
 */
export default function SafetyPlanViewer({ plan, usageId, onEdit, onDone }: SafetyPlanViewerProps) {
  const reduceMotion = useReduceMotion()
  const baseId = useId()
  const done =
    useRecoveryStore((s) => (usageId ? s.safetyPlanUsages?.[usageId]?.actionsCompleted : undefined)) ?? NONE_DONE
  const completeSafetyPlanAction = useRecoveryStore((s) => s.completeSafetyPlanAction)
  const contactSafetyPlanPerson = useRecoveryStore((s) => s.contactSafetyPlanPerson)

  const contacts = readContacts(plan)
  const actions = readActions(plan).filter((action) => action.label.trim())
  const reasons = (plan.reasonsNotToUse ?? []).filter((reason) => reason.trim())
  const resources = readCrisisResources(plan)
  const message = plan.messageFromSoberMe?.trim()
  const reviewing = usageId === null

  const reached = (personId: string) => {
    if (usageId) contactSafetyPlanPerson(usageId, personId)
  }

  // Parts arrive one after another when the sheet opens; all at once with reduced motion.
  const present = [Boolean(message), contacts.length > 0, actions.length > 0, reasons.length > 0, resources.length > 0]
  const reveal = (part: number, children: ReactNode) => {
    const position = present.slice(0, part).filter(Boolean).length
    const delay = reduceMotion ? 0 : 0.05 + position * 0.05
    return (
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay, ease: [0.2, 0, 0, 1] }}
      >
        {children}
      </motion.div>
    )
  }

  return (
    <div data-testid="safety-plan-viewer">
      <div className="flex items-center justify-between gap-4">
        <p className={LABEL}>Your safety plan</p>
        <button
          type="button"
          onClick={onEdit}
          className="-my-1 flex min-h-10 items-center gap-1.5 rounded-full bg-foreground/[0.07] px-4 text-sm font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-foreground/[0.11] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid="button-safety-plan-edit"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Change
        </button>
      </div>
      <DrawerTitle
        tabIndex={-1}
        data-sheet-title=""
        className="mt-2 text-2xl font-bold tracking-[-0.02em] text-foreground focus:outline-none"
      >
        {reviewing ? 'Your plan is saved.' : 'You made this for a moment like this.'}
      </DrawerTitle>
      <DrawerDescription className="mt-1 text-base text-muted-foreground">
        {reviewing ? 'It is on Emergency whenever you need it.' : 'Start anywhere. One thing is enough.'}
      </DrawerDescription>

      <div className="mt-7 space-y-7">
        {message &&
          reveal(
            0,
            <figure className="border-l-2 border-foreground pl-4" data-testid="text-safety-plan-message">
              <blockquote className="whitespace-pre-wrap text-xl font-medium leading-snug tracking-[-0.01em] text-foreground">
                {message}
              </blockquote>
              <figcaption className="mt-2 text-sm text-muted-foreground">You, on a steady day</figcaption>
            </figure>,
          )}

        {contacts.length > 0 &&
          reveal(
            1,
            <Section id={`${baseId}-people`} label="Call someone">
              <ul>
                {contacts.map((contact) => {
                  const relationship = relationshipLabel(contact.relationship)
                  return (
                    <li
                      key={contact.id}
                      className="flex min-h-16 items-center gap-2 py-2"
                      data-testid={`plan-person-${contact.id}`}
                    >
                      <span className="flex w-12 shrink-0 items-center" aria-hidden="true">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground/[0.07] font-mono text-[0.8125rem] font-semibold text-foreground">
                          {initials(contact.name) || '?'}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-baseline gap-1.5 leading-snug">
                          <span className="min-w-0 truncate text-[0.9375rem] font-semibold text-foreground">
                            {contact.name}
                          </span>
                          {relationship && (
                            <span className="min-w-0 shrink-[2] truncate text-sm text-muted-foreground">
                              {relationship}
                            </span>
                          )}
                        </span>
                        {contact.phone && (
                          <span className="mt-0.5 block truncate text-sm tabular-nums text-muted-foreground">
                            {contact.phone}
                          </span>
                        )}
                      </span>
                      {contact.phone && (
                        <>
                          <a
                            href={`sms:${dial(contact.phone)}`}
                            onClick={() => {
                              haptics.light()
                              reached(contact.id)
                            }}
                            className={QUIET_ACTION}
                            aria-label={`Text ${contact.name}`}
                            data-testid={`link-plan-sms-${contact.id}`}
                          >
                            <MessageCircle className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                          </a>
                          <a
                            href={`tel:${dial(contact.phone)}`}
                            onClick={() => {
                              haptics.success()
                              reached(contact.id)
                            }}
                            className={STRONG_ACTION}
                            aria-label={`Call ${contact.name}, ${contact.phone}`}
                            data-testid={`link-plan-call-${contact.id}`}
                          >
                            <Phone className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                          </a>
                        </>
                      )}
                    </li>
                  )
                })}
              </ul>
            </Section>,
          )}

        {actions.length > 0 &&
          reveal(
            2,
            <Section id={`${baseId}-actions`} label="Before you pick up">
              <ul className={cn(reviewing ? 'divide-y divide-border/80' : 'space-y-2 pt-2')}>
                {actions.map((action, index) => {
                  if (reviewing) {
                    return (
                      <li
                        key={action.id}
                        className="flex min-h-12 items-center gap-3 py-2 text-[0.9375rem] text-foreground"
                      >
                        <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground" aria-hidden="true">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        {action.label}
                      </li>
                    )
                  }
                  const isDone = done.includes(action.id)
                  return (
                    <li key={action.id}>
                      <button
                        type="button"
                        aria-pressed={isDone}
                        onClick={() => {
                          if (!usageId) return
                          if (isDone) haptics.light()
                          else haptics.success()
                          completeSafetyPlanAction(usageId, action.id, !isDone)
                        }}
                        className={cn(
                          'flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left text-base font-medium transition-[background-color,color,transform] duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2',
                          isDone
                            ? 'bg-foreground text-background'
                            : 'bg-foreground/[0.06] text-foreground hover:bg-foreground/[0.1]',
                        )}
                        data-testid={`button-plan-action-${action.id}`}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200',
                            isDone ? 'border-background bg-background text-foreground' : 'border-foreground/25',
                          )}
                        >
                          {isDone && (
                            <motion.span
                              initial={reduceMotion ? false : { scale: 0.4, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{
                                type: 'spring',
                                stiffness: 520,
                                damping: 28,
                              }}
                              className="flex"
                            >
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            </motion.span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">{action.label}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </Section>,
          )}

        {reasons.length > 0 &&
          reveal(
            3,
            <Section id={`${baseId}-reasons`} label="Your reasons">
              <ol className="divide-y divide-border/80">
                {reasons.map((reason, index) => (
                  <li key={index} className="flex gap-3 py-3 text-[0.9375rem] leading-relaxed text-foreground">
                    <span className="w-6 shrink-0 pt-0.5 font-mono text-xs text-muted-foreground" aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="min-w-0 whitespace-pre-wrap">{reason}</span>
                  </li>
                ))}
              </ol>
            </Section>,
          )}

        {resources.length > 0 &&
          reveal(
            4,
            <Section id={`${baseId}-lines`} label="Lines that answer any time">
              <ul>
                {resources.map((resource) => (
                  <li
                    key={resource.id}
                    className="flex min-h-16 items-center gap-2 py-2"
                    data-testid={`plan-line-${resource.id}`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.9375rem] font-semibold leading-snug text-foreground">
                        {resource.name}
                      </span>
                      {resource.description && (
                        <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">
                          {resource.description}
                        </span>
                      )}
                      <span className="mt-0.5 block text-sm tabular-nums text-muted-foreground">
                        {[
                          resource.phone && `Call ${formatLineNumber(resource.phone, resource.region)}`,
                          resource.text && `Text ${formatLineNumber(resource.text, resource.region)}`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    {resource.text && (
                      <a
                        href={`sms:${dial(resource.text)}`}
                        onClick={() => haptics.light()}
                        className={QUIET_ACTION}
                        aria-label={`Text ${resource.name}, ${formatLineNumber(resource.text, resource.region)}`}
                        data-testid={`link-plan-line-sms-${resource.id}`}
                      >
                        <MessageCircle className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                      </a>
                    )}
                    {resource.phone && (
                      <a
                        href={`tel:${dial(resource.phone)}`}
                        onClick={() => haptics.success()}
                        className={QUIET_ACTION}
                        aria-label={`Call ${resource.name}, ${formatLineNumber(resource.phone, resource.region)}`}
                        data-testid={`link-plan-line-call-${resource.id}`}
                      >
                        <Phone className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </Section>,
          )}
      </div>

      <div className="mt-8">
        <Submit onPress={onDone} testId="button-safety-plan-done">
          Done
        </Submit>
      </div>
    </div>
  )
}
