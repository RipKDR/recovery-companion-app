import { ChevronRight } from 'lucide-react'
import { Link } from 'wouter'
import { useRecoveryStore } from '@/store'
import { CreatureIcon } from './art'

type Bait = 'meetings' | 'people' | 'steps' | 'journal'

const BY_MEETINGS = [
  ['magpie', 'a magpie', 1],
  ['frog', 'a green tree frog', 5],
  ['possum', 'a ringtail possum', 10],
  ['cockatoo', 'a cockatoo', 25],
  ['wombat', 'a wombat', 50],
] as const

/** Who turns up in the garden next for doing what this screen is for. Gone once they all have, and in discreet mode. */
export function Lure({ by, className }: { by: Bait; className?: string }) {
  const visitors = useRecoveryStore((state) => state.garden.visitors)
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  const been = useRecoveryStore((state) => state.meetings.filter((meeting) => meeting.date).length)
  const next = (() => {
    if (by === 'meetings') {
      const found = BY_MEETINGS.find(([id]) => !Object.hasOwn(visitors, id))
      if (!found) return null
      const [id, name, at] = found
      const left = at - been
      return left > 0 ? { id, line: `${left === 1 ? 'One' : left} ${been > 0 ? 'more ' : ''}${left === 1 ? 'meeting' : 'meetings'} and ${name} moves in.` } : null
    }
    const [id, line] = {
      people: ['lorikeet', 'Save a number and a lorikeet will visit your garden.'],
      steps: ['bluetongue', 'Answer one question and a blue-tongue moves in.'],
      journal: ['echidna', 'Write ten things down and an echidna will visit your garden.'],
    }[by]
    return Object.hasOwn(visitors, id) ? null : { id, line }
  })()
  if (!next || discreet) return null
  return (
    <div className={className}>
      <Link
        href="/garden"
        className="group flex min-h-14 items-center bg-card gap-[min(0.75rem,3.5vw)] rounded-2xl px-[min(0.75rem,3.5vw)] py-2 text-foreground transition-colors duration-150 hover:bg-muted active:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        data-testid={`lure-${by}`}
      >
        <CreatureIcon id={next.id} className="h-[min(2rem,10vw)] w-[min(3rem,14vw)] shrink-0" />
        <span className="min-w-0 flex-1 text-pretty text-sm font-medium leading-snug text-muted-foreground [overflow-wrap:anywhere]">{next.line}</span>
        <ChevronRight className="size-[min(1rem,5vw)] shrink-0 text-muted-foreground transition-transform duration-150 motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </div>
  )
}
