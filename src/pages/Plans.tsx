import { useRef, useState } from 'react'
import { Link, Redirect } from 'wouter'
import { Question } from '@/components/home/check-in-kit'
import { PlanDetails } from '@/components/home/PlanDetails'
import { Button } from '@/components/ui/button'
import { ConfirmSheet } from '@/components/ui/confirm-sheet'
import { FIELD } from '@/components/ui/field-styles'
import { useLocalClock } from '@/hooks/use-local-clock'
import { getTodayDateKey } from '@/lib/time'
import { saveOrRevert, useRecoveryStore } from '@/store'
import type { HardDayPlan } from '@/store/types'

const field = `${FIELD} bg-card! ring-1 ring-input`
const dateLabel = new Intl.DateTimeFormat('en-AU', { dateStyle: 'full', timeZone: 'UTC' })

export default function Plans() {
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const plans = useRecoveryStore((s) => s.hardDayPlans)
  const timezone = useRecoveryStore((s) => s.profile?.timezone)
  const today = getTodayDateKey(timezone, useLocalClock())
  const heading = useRef<HTMLHeadingElement>(null)
  const [editing, setEditing] = useState<HardDayPlan | 'new' | null>(() => plans.length ? null : 'new')
  const [removing, setRemoving] = useState<HardDayPlan>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  if (discreet) return <Redirect to="/more" replace />

  function show(next: typeof editing) {
    setEditing(next)
    setError(undefined)
    window.scrollTo(0, 0)
    heading.current?.focus()
  }

  async function save(plan: HardDayPlan | null) {
    if (busy) return
    setBusy(true)
    setError(undefined)
    const previous = editing && editing !== 'new' ? editing : removing
    const saved = await saveOrRevert(() => useRecoveryStore.getState().saveHardDayPlan(plan, previous))
    setBusy(false)
    if (!saved) {
      setError('Couldn’t save on this device. Free some space and try again.')
      return
    }
    setRemoving(undefined)
    show(useRecoveryStore.getState().hardDayPlans.length ? null : 'new')
  }

  const ordered = [...plans].sort((a, b) => {
    if ((a.date < today) !== (b.date < today)) return a.date < today ? 1 : -1
    return a.date < today ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)
  })
  return (
    <main className="mx-auto min-h-screen max-w-xl bg-background px-[min(1.5rem,6vw)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))]">
      <h1 ref={heading} tabIndex={-1} className="font-serif text-[min(2.5rem,10vw)] leading-tight tracking-tight outline-none">
        {!editing ? 'Your plans' : editing === 'new' ? 'Plan for a hard day' : 'Edit plan'}
      </h1>
      {editing && error ? (
        <p role="alert" className="mt-1 text-[0.9375rem] leading-snug text-destructive-text">{error}</p>
      ) : (
        <p className="mt-1 text-[0.9375rem] leading-snug text-muted-foreground">Home shows your plan the day before and on the day. No notifications.</p>
      )}
      {editing ? (
        <PlanForm previous={editing === 'new' ? undefined : editing} today={today} busy={busy}
          onSave={save} onCancel={plans.length ? () => show(null) : undefined} />
      ) : (
        <div className="mt-5 space-y-4">
          <Button className="w-full rounded-full text-base" onClick={() => show('new')}>Add a plan</Button>
          {ordered.map((plan, i) => (
            <article key={i} className="rounded-3xl bg-card px-5 pt-5 pb-2">
              <PlanDetails plan={plan} when={dateLabel.format(new Date(plan.date))} />
              <div className="mt-3 flex flex-wrap justify-between border-t">
                <Button variant="ghost" className="text-base" onClick={() => show(plan)}>Edit</Button>
                <Button variant="ghost" className="text-destructive-text" onClick={() => setRemoving(plan)}>Remove</Button>
              </div>
            </article>
          ))}
        </div>
      )}
      <ConfirmSheet open={!!removing} onOpenChange={(open) => { if (!open) { setRemoving(undefined); setError(undefined) } }}
        title="Remove this plan?" description={<span className="[overflow-wrap:anywhere]">{removing?.name} will be removed from this device. This won’t change earlier backups.</span>}
        confirmLabel="Remove plan" cancelLabel="Keep plan" busy={busy} busyLabel="Removing…" error={error}
        onConfirm={() => void save(null)} />
    </main>
  )
}

interface PlanFormProps {
  previous?: HardDayPlan
  today: string
  busy: boolean
  onSave: (plan: HardDayPlan) => void
  onCancel?: () => void
}

function PlanForm({ previous, today, busy, onSave, onCancel }: PlanFormProps) {
  const [date, setDate] = useState(previous?.date ?? '')
  const [name, setName] = useState(previous?.name ?? '')
  const [person, setPerson] = useState(previous?.person ?? '')
  const [meeting, setMeeting] = useState(previous?.meeting ?? '')
  return (
    <form autoComplete="off" onSubmit={(event) => {
      event.preventDefault()
      if (name.trim()) onSave({ date, name: name.trim(), person: person.trim(), meeting: meeting.trim() })
    }}>
      <fieldset disabled={busy} className="mt-4 min-w-0 space-y-3 [@media(min-height:740px)]:space-y-5">
        <div className="space-y-1.5">
          <Question htmlFor="plan-date">Date</Question>
          <input id="plan-date" type="date" required min={previous && previous.date < today ? previous.date : today} max="9999-12-31" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
        </div>
        <div className="space-y-1.5">
          <Question htmlFor="plan-name">What’s happening?</Question>
          <input id="plan-name" placeholder="e.g. Family lunch" required pattern=".*\S.*" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </div>
        <div className="space-y-1.5">
          <Question htmlFor="plan-person">Who to ring <span className="font-normal text-muted-foreground">(optional)</span></Question>
          <input id="plan-person" maxLength={160} value={person} onChange={(e) => setPerson(e.target.value)} className={field} />
        </div>
        <div className="space-y-1.5">
          <Question htmlFor="plan-meeting">Meeting <span className="font-normal text-muted-foreground">(optional)</span></Question>
          <input id="plan-meeting" placeholder="e.g. Town hall at 6 pm" maxLength={240} value={meeting} onChange={(e) => setMeeting(e.target.value)} className={field} />
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {onCancel ? (
            <Button type="button" variant="ghost" className="text-base" onClick={onCancel}>Cancel</Button>
          ) : (
            <Link href="/more" replace className="flex min-h-12 items-center justify-center px-3 font-medium">Cancel</Link>
          )}
          <Button type="submit" size="lg" className="flex-1 rounded-full text-base">{busy ? 'Saving…' : 'Save plan'}</Button>
        </div>
      </fieldset>
    </form>
  )
}
