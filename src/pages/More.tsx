import type { LucideIcon } from 'lucide-react'
import { BookOpen, Bot, CalendarDays, ChevronRight, ChartColumn, Coffee, FileText, Library, Mic, Puzzle, NotebookPen, Phone, Settings, Share2, Timer, Trophy, UserCheck, UserRound } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { Link } from 'wouter'
import { UpdateRow } from '@/components/layout/UpdateRow'
import { useStepProgress } from '@/components/steps/use-step-progress'
import { useRecoveryStore } from '@/store'
import { PAGE_TITLE } from '@/components/ui/page-title'
import { RowButton, RowGlyph, RowGroup, RowLink } from '@/components/ui/section'
import { parseCleanDate } from '@/lib/time'

const PuzzleGame = lazy(() => import('@/components/puzzle/Puzzle'))
const AskVoiceSheet = lazy(() => import('@/components/voices/AskVoiceSheet'))
const ShareDays = lazy(() => import('@/components/home/ShareDays'))

type MoreItem = {
  title: string
  detail: string
  icon: LucideIcon
  testId: string
} & ({ path: string; onSelect?: never } | { path?: never; onSelect: () => void })

interface MoreGroup {
  id: string
  label: string
  items: MoreItem[]
}

const TILE =
  'plate flex flex-col gap-3 p-[min(1rem,4vw)] text-foreground [overflow-wrap:anywhere] transition-[background-color,transform] duration-150 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
/** Both pictures stand in the same height, so the two titles share a line however long the words under them run. */
const TILE_ART = 'flex h-9 items-center justify-between text-primary'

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
        ...(discreet
          ? []
          : [
              {
                title: 'Hear from your people',
                detail: 'Ask someone for a voice message',
                icon: Mic,
                onSelect: () => setVoice((was) => ({ n: (was?.n ?? 0) + 1, open: true })),
                testId: 'more-voices',
              },
            ]),
      ],
    },
    {
      id: 'more-meeting',
      label: 'At a meeting',
      items: [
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
      id: 'more-pause',
      label: 'Take a moment',
      items: [
        ...(!discreet
          ? [{ title: 'Plan for a hard day', detail: 'Pick a date, a person and a meeting', icon: CalendarDays, path: '/plans', testId: 'more-plans' }]
          : []),
        { title: 'Piece by piece', detail: 'Fit shapes to colour Australian scenes', icon: Puzzle, onSelect: () => setPuzzle(true), testId: 'more-puzzle' },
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
        ...(!discreet && counting
          ? [{ title: 'Share your days', detail: 'A plain picture of your clean time, to send to someone', icon: Share2, onSelect: () => setSharing(true), testId: 'more-share-days' }]
          : []),
      ],
    },
    {
      id: 'more-app',
      label: 'App',
      items: [
        {
          title: 'Avatar',
          detail: newKeepsake ? 'Looks like you. Something new in the drawer.' : 'Looks like you, and a drawer of keepsakes',
          icon: UserRound,
          path: '/avatar',
          testId: 'more-avatar',
        },
        { title: 'Settings', detail: 'Privacy, discreet mode, sound, your data', icon: Settings, path: '/settings', testId: 'more-settings' },
      ],
    },
  ]

  return (
    <div className="mx-auto max-w-2xl px-[min(1.5rem,6vw)] pb-[calc(min(7rem,35dvh)+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className={PAGE_TITLE}>More</h1>
        {/* 44px to tap, without pushing the title off the line it keeps on every other screen. */}
        <Link
          href="/settings"
          className="-my-0.5 inline-flex min-h-11 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          data-testid="more-settings-shortcut"
        >
          <Settings className="h-[1.125rem] w-[1.125rem] shrink-0" strokeWidth={1.75} aria-hidden="true" />
          Settings
        </Link>
      </header>
      <UpdateRow className="mb-4" />
      <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2.5">
        <Link href="/steps" className={TILE} data-testid="nav-steps">
          <span className={TILE_ART} aria-hidden="true">
            {discreet ? <NotebookPen className="size-8" strokeWidth={1.75} /> : <BookOpen className="size-8" strokeWidth={1.75} />}
            <ChevronRight className="size-4 text-muted-foreground" />
          </span>
          <span>
            <span className="block text-[1.0625rem] font-semibold">{discreet ? 'Writing' : 'Steps'}</span>
            <span className="mt-0.5 block text-pretty text-sm leading-snug text-muted-foreground">
              {discreet ? 'Pick up where you left off' : current.answered === 0
                ? `Start step ${current.number}`
                : `Step ${current.number}, ${current.answered} of ${current.total} answered`}
            </span>
          </span>
          {!discreet && current.answered > 0 && current.total > 0 && (
            <span aria-hidden="true" className="mt-auto block h-1 w-full overflow-hidden rounded-full bg-foreground/10">
              <span
                className="block h-full rounded-full bg-primary"
                style={{ width: `${current.progress}%` }}
              />
            </span>
          )}
        </Link>
        <Link href="/journal" className={TILE} data-testid="nav-journal">
          {/* A page with a line or two on it already. */}
          <span className={TILE_ART} aria-hidden="true">
            <svg viewBox="0 0 60 48" className="-ml-0.5 h-full w-auto" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M4 9h44M4 21h52" />
              <path d="M4 33h24" />
              <path d="m36 41 14-14 5 5-14 14-7 2z" strokeWidth="2.5" strokeLinejoin="round" />
            </svg>
            <ChevronRight className="size-4 text-muted-foreground" />
          </span>
          <span>
            <span className="block text-[1.0625rem] font-semibold">Journal</span>
            <span className="mt-0.5 block text-balance text-sm leading-snug text-muted-foreground">{entryCount > 0 ? count(entryCount, 'entry', 'entries') : 'Write an entry'}</span>
          </span>
        </Link>
      </div>
      <div className="space-y-7">
        {groups.map((group) => (
          <section key={group.id} aria-labelledby={group.id}>
            <h2 id={group.id} className="mb-2.5 px-1 text-sm font-semibold tracking-[-0.01em] text-foreground">
              {group.label}
            </h2>
            <RowGroup>
              {group.items.map(({ title, detail, icon: Icon, testId, path, onSelect }) => {
                const row = {
                  title,
                  detail,
                  testId,
                  leading: (
                    <RowGlyph>
                      <Icon className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                    </RowGlyph>
                  ),
                }
                return <li key={testId}>{path ? <RowLink href={path} {...row} /> : <RowButton onClick={onSelect} {...row} />}</li>
              })}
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
