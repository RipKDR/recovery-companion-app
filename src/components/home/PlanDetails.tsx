import { MapPin, Phone } from 'lucide-react'
import type { HardDayPlan } from '@/store/types'

export function PlanDetails({ plan, when, home }: { plan: HardDayPlan; when: string; home?: boolean }) {
  return (
    <div className="space-y-2 [overflow-wrap:anywhere]">
      <p className="flex flex-wrap justify-between gap-x-2 text-sm font-medium text-muted-foreground">
        <span>{when}</span>
        {home && <span className="underline underline-offset-4">Your plans</span>}
      </p>
      <h2 className="font-serif text-3xl leading-tight">{plan.name}</h2>
      {plan.person && <p className="flex gap-3"><Phone className="mt-1 size-4 shrink-0" aria-hidden /><span><span className="sr-only">Who to ring: </span>{plan.person}</span></p>}
      {plan.meeting && <p className="flex gap-3"><MapPin className="mt-1 size-4 shrink-0" aria-hidden /><span><span className="sr-only">Meeting: </span>{plan.meeting}</span></p>}
    </div>
  )
}
