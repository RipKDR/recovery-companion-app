import { useMemo } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'wouter'
import { useRecoveryStore } from '@/store'
import { dayMarks, seedLabel, visitorsNow } from '@/components/garden/garden'
import { GardenScene } from '@/components/garden/GardenScene'
import { NewLeaf } from '@/components/garden/touches'
import { nextKeytag } from './keytags'

/** The member's tree at this hour, and the way into the garden. */
export function GardenCard({ clean, days, hour, now }: { clean: Date; days: number; hour: number; now: Date }) {
  const garden = useRecoveryStore((state) => state.garden)
  const meetings = useRecoveryStore((state) => state.meetings)
  const journalEntries = useRecoveryStore((state) => state.journalEntries)
  const reflections = useRecoveryStore((state) => state.reflections)
  const stepAnswers = useRecoveryStore((state) => state.stepAnswers)
  const stepBooks = useRecoveryStore((state) => state.stepBooks)
  const marks = useMemo(() => dayMarks({ meetings, journalEntries, reflections, stepAnswers, stepBooks }), [meetings, journalEntries, reflections, stepAnswers, stepBooks])
  const planted = Object.values(garden.plots)
  const waiting = Object.keys(garden.seeds).filter((seed) => !planted.includes(seed)).length
  const visitor = visitorsNow(garden.visitors, now, hour)[0]
  const next = nextKeytag(clean, now)
  const line = waiting > 0
    ? `${waiting === 1 ? 'You’ve got a seed' : `You’ve got ${waiting} seeds`} to plant.`
    : visitor
      ? `The ${visitor.name.toLowerCase()} dropped in.`
      : next ? `${next.daysLeft} ${next.daysLeft === 1 ? 'day' : 'days'} to the ${seedLabel(next.tag)} seed.` : ''

  return (
    <Link
      href="/garden"
      className="group block overflow-hidden rounded-[1.25rem] transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      data-testid="home-garden"
    >
      <span className="relative block overflow-hidden">
        <GardenScene crop days={days + 1} clean={clean} hour={hour} marks={marks} standing={garden.standing} className="block aspect-[8/5] w-full" />
        {/* The same cut of the scene as GardenScene's crop. */}
        <NewLeaf days={days + 1} viewY={14} viewHeight={30} />
      </span>
      <span className="flex min-h-14 items-center justify-between gap-3 bg-card px-5 py-3">
        <span className="min-w-0">
          <span className="block text-[1.0625rem] font-semibold text-foreground">Your garden</span>
          <span className="block text-sm leading-snug text-muted-foreground">New leaf today. {line}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  )
}
