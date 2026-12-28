import type { LucideIcon } from 'lucide-react'
import { Bot, CalendarDays, ChartColumn, Coffee, FileText, Library, Mic, Puzzle, NotebookPen, Phone, Settings, Share2, Timer, Trophy, UserCheck, UserRound } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'wouter'
import { UpdateRow } from '@/components/layout/UpdateRow'
import { useStepProgress } from '@/components/steps/use-step-progress'
import { useRecoveryStore } from '@/store'
import { RowButton, RowGlyph, RowGroup, RowLink } from '@/components/ui/section'
import { parseCleanDate } from '@/lib/time'

const PuzzleGame = lazy(() => import('@/components/puzzle/Puzzle'))
const AskVoiceSheet = lazy(() => import('@/components/voices/AskVoiceSheet'))
const ShareDays = lazy(() => import('@/components/home/ShareDays'))

interface MoreItem {
  title: string
  detail: string
  icon: LucideIcon
  path: string
  testId: string
}

interface MoreGroup {
  id: string
  label: string
  items: MoreItem[]
}

const TILE =
  'flex min-h-40 flex-col justify-between gap-4 rounded-[1.25rem] bg-card p-5 text-foreground transition-[background-color,transform] duration-150 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export default function More() {
  const contactCount = useRecoveryStore((s) => Object.keys(s.fellowshipContacts).length)
  const worksheetCount = useRecoveryStore((s) => Object.keys(s.worksheetResponses).length)
  const entryCount = useRecoveryStore((s) => Object.keys(s.journalEntries).length)
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const counting = useRecoveryStore((s) => parseCleanDate(s.profile?.cleanDate) !== null)
  const { current } = useStepProgress()
  // Only once they have looked in the drawer: before that, everything in it is new.
  const newKeepsake = useRecoveryStore((s) => {
    const all = Object.values(s.keepsakes)
    return !s.settings.discreetMode && all.some((item) => item.seenAtISO) && all.some((item) => !item.seenAtISO)
  })
  const sponsorLinked = useRecoveryStore((s) => s.sponsorLink !== undefined)
  // null until first asked for, so its code only loads when it is wanted. A new number starts the sheet afresh.
  const [puzzle, setPuzzle] = useState(false)
  const [sharing, setSharing] = useState<boolean | null>(null)
  const [voice, setVoice] = useState<{ n: number; open: boolean } | null>(null)

  // People first: the reason most members open this screen is to reach someone. Progress sits low, by design.
  const groups: MoreGroup[] = [
    {
      id: 'more-people',
      label: 'People',
      items: [
        {
          title: 'Contacts',
          detail: contactCount > 0 ? `Sponsor and fellowship, ${count(contactCount, 'number', 'numbers')} saved` : 'Sponsor and fellowship numbers',
          icon: Phone,
          path: '/contacts',
          testId: 'more-contacts',
        },
        {
          title: 'Sponsor link',
          detail: sponsorLinked ? 'Your sponsor can see the step answers you share' : 'Share step answers with your sponsor',
          icon: UserCheck,
          path: '/sponsor-connection',
          testId: 'more-sponsor-connection',
        },
        {
          title: 'In the room',
          detail: 'For while you’re sitting in a meeting. Lines, your share, bingo.',
          icon: Coffee,
          path: '/room',
          testId: 'more-room',
        },
        {
          title: 'Share timer',
          detail: 'For the timekeeper, with buzzers to pick from',
          icon: Timer,
          path: '/meetings?tab=timer',
          testId: 'more-share-timer',
        },
      ],
    },
    {
      id: 'more-work',
      label: 'Working it',
      items: [
        {
          title: 'Today’s reflection',
          detail: 'The day’s reading, and what landed',
          icon: NotebookPen,
          path: '/today-reflection',
          testId: 'more-today-reflection',
        },
        {
          title: 'Worksheets',
          detail: worksheetCount > 0 ? `Exercises to work through, ${worksheetCount} filled in` : 'Guided exercises to fill in',
          icon: FileText,
          path: '/worksheets',
          testId: 'more-worksheets',
        },
        { title: 'Resources', detail: 'Reading, helplines and other help', icon: Library, path: '/resources', testId: 'more-resources' },
        {
          title: 'Writing Helper',
          detail: 'A chat that is always awake. Not a person, and not your sponsor.',
          icon: Bot,
          path: '/ai-sponsor',
          testId: 'more-ai-sponsor',
        },
      ],
    },
    {
      id: 'more-looking-back',
      label: 'Looking back',
      items: [
        { title: 'Mood analytics', detail: 'Patterns in your check-ins and journal', icon: ChartColumn, path: '/analytics', testId: 'more-analytics' },
        { title: 'Achievements', detail: 'Milestones and what you have worked through', icon: Trophy, path: '/achievements', testId: 'more-achievements' },
      ],
    },
    {
      id: 'more-app',
      label: 'App',
      items: [
        {
          title: 'Avatar',
          detail: newKeepsake ? 'A small paper you. Something new in the drawer.' : 'A small paper you, and a drawer of keepsakes',
          icon: UserRound,
          path: '/avatar',
          testId: 'more-avatar',
        },
        { title: 'Settings', detail: 'Privacy, discreet mode, sound, your data', icon: Settings, path: '/settings', testId: 'more-settings' },
      ],
    },
  ]

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-8">
        <h1 className="font-serif text-[min(2.5rem,14vw)] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]">More</h1>
      </header>
      <UpdateRow className="mb-4" />
      <div className="mb-8 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-2.5">
        <Link href="/steps" className={TILE} data-testid="nav-steps">
          <span className="font-serif text-[min(4.5rem,20vw)] font-medium leading-[0.8] tracking-[-0.05em] [font-optical-sizing:auto]" aria-hidden="true">{current.number}</span>
          <span>
            <span className="block text-[1.0625rem] font-semibold">{discreet ? 'Writing' : 'Steps'}</span>
            <span className="block text-sm leading-snug text-muted-foreground">{discreet ? 'Pick up where you left off' : `Step ${current.number}, ${current.answered} of ${current.total} answered`}</span>
          </span>
        </Link>
        <Link href="/journal" className={TILE} data-testid="nav-journal">
          {/* A page with a line or two on it already. */}
          <svg viewBox="0 0 60 48" className="h-[3.6rem] w-auto self-start" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            <path d="M4 9h44M4 21h52" />
            <path d="M4 33h24" />
            <path d="m36 41 14-14 5 5-14 14-7 2z" strokeWidth="2.5" strokeLinejoin="round" />
          </svg>
          <span>
            <span className="block text-[1.0625rem] font-semibold">Journal</span>
            <span className="block text-sm leading-snug text-muted-foreground">{entryCount > 0 ? count(entryCount, 'entry', 'entries') : 'Get it out of your head'}</span>
          </span>
        </Link>
      </div>
      <div className="space-y-8">
        {groups.map((group) => (
          <section key={group.id} aria-labelledby={group.id}>
            <h2 id={group.id} className="mb-2.5 px-1 text-[0.8125rem] font-semibold text-muted-foreground">
              {group.label}
            </h2>
            <RowGroup>
              {group.id === 'more-people' && !discreet && (
                <li>
                  <RowLink href="/plans" testId="more-plans"
                    leading={<RowGlyph><CalendarDays className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" /></RowGlyph>}
                    title="Plan for a hard day" detail="Pick a date, a person and a meeting" />
                </li>
              )}
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.path}>
                    <RowLink
                      href={item.path}
                      testId={item.testId}
                      leading={
                        <RowGlyph>
                          <Icon className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                        </RowGlyph>
                      }
                      title={item.title}
                      detail={item.detail}
                    />
                  </li>
                )
              })}
              {group.id === 'more-people' && (
                <li>
                  <RowButton testId="more-puzzle" onClick={() => setPuzzle(true)}
                    leading={<RowGlyph><Puzzle className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" /></RowGlyph>}
                    title="Piece by piece" detail="Fit shapes to colour Australian scenes" />
                </li>
              )}
              {group.id === 'more-looking-back' && !discreet && counting && (
                <li>
                  <RowButton testId="more-share-days" onClick={() => setSharing(true)}
                    leading={<RowGlyph><Share2 className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" /></RowGlyph>}
                    title="Share your days" detail="A plain picture of your clean time, to send to someone" />
                </li>
              )}
              {group.id === 'more-people' && !discreet && (
                <li>
                  <RowButton
                    onClick={() => setVoice((was) => ({ n: (was?.n ?? 0) + 1, open: true }))}
                    testId="more-voices"
                    leading={
                      <RowGlyph>
                        <Mic className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                      </RowGlyph>
                    }
                    title="Hear from your people"
                    detail="Ask someone for a voice message"
                  />
                </li>
              )}
            </RowGroup>
          </section>
        ))}
      </div>
      {puzzle && <Suspense fallback={null}><PuzzleGame close={() => setPuzzle(false)} /></Suspense>}
      {sharing !== null && <Suspense fallback={null}><ShareDays open={sharing} onOpenChange={setSharing} /></Suspense>}
      {voice && (
        <Suspense fallback={null}>
          <AskVoiceSheet key={voice.n} open={voice.open} onOpenChange={(open) => setVoice((was) => was && { ...was, open })} />
        </Suspense>
      )}
    </div>
  )
}
