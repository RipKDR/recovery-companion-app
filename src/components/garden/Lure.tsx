import { ChevronRight } from 'lucide-react'
import { Link } from 'wouter'
import { useRecoveryStore } from '@/store'
import { SpriteIcon } from './GardenScene'
import { VISITOR_SPRITES } from './sprites'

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
      people: ['lorikeet', 'Save one number and a lorikeet turns up.'],
      steps: ['bluetongue', 'Answer one question and a blue-tongue moves in.'],
      journal: ['echidna', 'Ten things written down brings an echidna.'],
    }[by]
    return Object.hasOwn(visitors, id) ? null : { id, line }
  })()
  if (!next || discreet) return null
  return (
    <div className={className}>
      <Link
        href="/garden"
        className="group flex min-h-16 items-center gap-[min(1rem,4vw)] rounded-2xl bg-card px-[min(1rem,4vw)] py-3 text-foreground transition-transform duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        data-testid={`lure-${by}`}
      >
        <SpriteIcon sprite={VISITOR_SPRITES[next.id]} className="h-[min(2.25rem,11vw)] w-[min(3rem,15vw)] shrink-0" />
        <span className="min-w-0 flex-1 text-[0.9375rem] font-medium leading-snug [overflow-wrap:anywhere]">{next.line}</span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </div>
  )
}
