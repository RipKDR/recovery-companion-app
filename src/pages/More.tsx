import type { LucideIcon } from 'lucide-react'
import { Bot, ChartColumn, FileText, Library, NotebookPen, Phone, Settings, Timer, Trophy, UserCheck, UserRound, Users } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { RowGlyph, RowGroup, RowLink } from '@/components/ui/section'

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

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export default function More() {
  const contactCount = useRecoveryStore((s) => Object.keys(s.fellowshipContacts).length)
  const worksheetCount = useRecoveryStore((s) => Object.keys(s.worksheetResponses).length)
  const meetingCount = useRecoveryStore((s) => s.meetings.length)
  // Only once they have looked in the drawer: before that, everything in it is new.
  const newKeepsake = useRecoveryStore((s) => {
    const all = Object.values(s.keepsakes)
    return !s.settings.discreetMode && all.some((item) => item.seenAtISO) && all.some((item) => !item.seenAtISO)
  })
  const sponsorLinked = useRecoveryStore((s) => s.sponsorLink !== undefined)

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
          title: 'Meetings',
          detail: meetingCount > 0 ? `Find a meeting, ${count(meetingCount, 'meeting', 'meetings')} logged` : 'Find a meeting, log the ones you go to',
          icon: Users,
          path: '/meetings',
          testId: 'more-meetings',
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
          detail: 'A quiet page beside the day’s reading',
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
        <h1 className="font-serif text-[2.5rem] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]">More</h1>
      </header>
      <div className="space-y-8">
        {groups.map((group) => (
          <section key={group.id} aria-labelledby={group.id}>
            <h2 id={group.id} className="mb-2.5 px-1 text-[0.8125rem] font-semibold text-muted-foreground">
              {group.label}
            </h2>
            <RowGroup>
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
            </RowGroup>
          </section>
        ))}
      </div>
    </div>
  )
}
