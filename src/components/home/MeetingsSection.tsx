import { useMemo } from 'react'
import { Bell, Coffee, MapPin } from 'lucide-react'
import { Section, RowGlyph, RowLink } from '@/components/ui/section'
import { dayLabel, localStart, meetingIdOnList, meetingWarnings, venueClosedNote } from '@/components/meetings/meeting-utils'
import { useMeetingPlace, useNaList, useOnlineList, usesNaList } from '@/components/meetings/na-list'
import { formatDistance, listsOf, needsState, placeName } from '@/components/meetings/places'
import { StartTime } from '@/components/meetings/StartTime'
import { inPlace, isOn, onlineFrom, sittingOf, sittings, startsIn, type Sitting } from '@/components/meetings/tonight'
import { useFavoriteMeetings } from '@/components/meetings/use-favorite-meetings'
import { useRecoveryStore, useStorageStatus } from '@/store'
import { WritingStatus } from '@/components/WritingStatus'
import { untilReminder, type MeetingView } from './meetings'

const SHOWN = 3
const GLYPH = 'h-[1.125rem] w-[1.125rem]'
const SOON = 12 * 3_600_000

interface MeetingsSectionProps {
  /** From another region's list, when the member set one: what starts within two hours. */
  soon: MeetingView[]
  nextReminder: { meeting: MeetingView; minutesUntil: number } | null
  now: Date
  cacheNote?: string | null
  /** On a shared phone: no meeting names, programs or the word "meeting" on Home. */
  discreet?: boolean
}

/** The next few someone could walk into, their own saved ones included. Not the ones already half over. */
function useNext(soon: MeetingView[], now: Date) {
  const naList = useRecoveryStore((state) => usesNaList(state.bmltApiRoot))
  const place = useMeetingPlace()
  const unlisted = naList && listsOf(place) === null
  const rooms = useNaList(naList)
  const anywhere = useOnlineList(unlisted)
  const { status, meetings } = unlisted ? anywhere : rooms
  const favorites = useFavoriteMeetings()
  const next = useMemo(() => {
    if (!naList) return soon.flatMap((view) => sittingOf(view.record, now) ?? [])
    const around = unlisted ? onlineFrom([], meetings, place) : inPlace(meetings, place)
    const own = favorites.filter((favorite) => !around.some(({ id }) => id === favorite.id))
    return sittings([...own, ...around], now).filter((sitting) => !isOn(sitting, now) || now.getTime() - sitting.start.getTime() < 20 * 60_000)
  }, [naList, unlisted, soon, meetings, favorites, place, now])
  return { next, loading: naList && status === 'loading' && meetings.length === 0, where: unlisted ? 'Online' : naList ? placeName(place) : '', word: naList ? needsState(place) : undefined }
}

/** What is on next, already looked up. Discreet mode keeps the times and drops what would name the fellowship. */
export function MeetingsSection({ soon, nextReminder, now, cacheNote, discreet = false }: MeetingsSectionProps) {
  const { next, loading, where, word } = useNext(soon, now)
  const inRoom = useRecoveryStore((state) => state.room !== undefined)
  const plan = useRecoveryStore((state) => state.settings.meetingPlan)
  const source = useRecoveryStore((state) => state.bmltApiRoot)
  const updateSettings = useRecoveryStore((state) => state.updateSettings)
  const failed = useStorageStatus((status) => status === 'failed')
  const shown = next.slice(0, SHOWN)
  const planned = !discreet && plan
    ? next.find(({ meeting, start }) => plan.start === start.getTime() && plan.id === meetingIdOnList(meeting.id, source))
    : undefined
  const when = (sitting: Sitting) =>
    sitting.start.getTime() - now.getTime() < SOON ? startsIn(sitting, now) : dayLabel(sitting.start, now)

  return (
    <Section
      id="meetings-heading"
      label={discreet ? 'Coming up' : 'Next meetings'}
      meta={!discreet && next.length > 0 && where
        ? <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" strokeWidth={1.75} aria-hidden="true" />{where}</span>
        : undefined}
      className="pt-2"
      testId="home-meetings"
    >
      {/* Reaches past the text column, like the card in Today, so tonight's meeting keeps its width and stays on the first screen. */}
      <div className="plate rows -mx-[min(0.75rem,3.75vw)] py-0">
      {shown.map((sitting, index) => {
        const { meeting, start } = sitting
        const town = meeting.format === 'online' ? 'Online' : typeof meeting.location === 'object' ? meeting.location.city || meeting.location.state : meeting.location
        const place = meeting.distanceKm ? [town, formatDistance(meeting.distanceKm)].filter(Boolean).join(', ') : town
        const going = sitting === planned
        // A plan already made can always be undone here, whatever has changed since.
        const canPlan = going || (!discreet && dayLabel(start, now) === 'Today' && !venueClosedNote(meeting) && start > now)
        return (
          <div key={meeting.id} className="flex flex-wrap items-center gap-x-3">
            <div className="min-w-0 flex-1 basis-40">
              <RowLink
                href={`/meetings?meeting=${encodeURIComponent(meeting.id)}`}
                leading={<StartTime time={localStart(meeting, now).time} />}
                trailing={canPlan ? false : undefined}
                title={discreet ? when(sitting) : meeting.name || 'Meeting'}
                detail={discreet ? 'Check details' : [when(sitting), place, ...meetingWarnings(meeting, now)].filter(Boolean).join(' · ')}
                testId={`home-meeting-${meeting.id}`}
              />
            </div>
            {canPlan && (
              <button
                type="button"
                aria-pressed={going}
                aria-label={`${going ? 'Going, undo' : 'I’m going'}: ${meeting.name}. Only on this phone.`}
                onClick={() => updateSettings({ meetingPlan: going ? undefined : { id: meetingIdOnList(meeting.id, source), start: start.getTime() } })}
                className="min-h-11 rounded-full bg-foreground/[0.07] px-3.5 text-[0.8125rem] font-semibold transition-colors duration-150 hover:bg-foreground/[0.11] focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-foreground aria-pressed:text-background"
                data-testid={index === 0 ? 'home-going' : `home-going-${index}`}
              >
                {going ? 'Going ✓' : 'I’m going'}
              </button>
            )}
          </div>
        )
      })}
      {planned && !shown.includes(planned) && (
        <div className="flex flex-wrap items-center gap-x-3 py-2">
          <span className="min-w-0 flex-1 text-sm text-foreground">
            Going to {planned.meeting.name || 'a meeting'} · {when(planned)}
          </span>
          <button
            type="button"
            onClick={() => updateSettings({ meetingPlan: undefined })}
            className="min-h-11 rounded-full bg-foreground/[0.07] px-3.5 text-[0.8125rem] font-semibold transition-colors duration-150 hover:bg-foreground/[0.11] focus-visible:outline-2 focus-visible:outline-ring"
            data-testid="home-going-undo"
          >
            Not going
          </button>
        </div>
      )}
      {!discreet && (failed || planned) && (
        <div className="py-2 text-sm text-muted-foreground"><WritingStatus />{!failed && planned && shown.includes(planned) && '. Tap Going to undo.'}</div>
      )}

      {loading && (
        <div aria-hidden="true">
          {[0, 1, 2].map((key) => (
            // As tall as the two lines that replace it, so the rows below stay where they are.
            <div key={key} className="flex min-h-[3.8rem] items-center gap-3.5 py-2.5">
              <span className="h-9 w-12 rounded-lg bg-foreground/[0.06] motion-safe:animate-pulse" />
              <span className="flex-1 space-y-2">
                <span className="block h-3.5 w-1/2 rounded bg-foreground/[0.06] motion-safe:animate-pulse" />
                <span className="block h-3 w-1/3 rounded bg-foreground/[0.05] motion-safe:animate-pulse" />
              </span>
            </div>
          ))}
        </div>
      )}

      {next.length > 0 && cacheNote && (
        <p className="py-2.5 text-[0.8125rem] leading-snug text-muted-foreground" role="status" data-testid="home-meetings-cache">
          {cacheNote}
        </p>
      )}

      {nextReminder && (
        <RowLink
          href="/meetings?tab=reminders"
          leading={<RowGlyph><Bell className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
          title={discreet ? 'Your next reminder' : nextReminder.meeting.name || 'Meeting'}
          detail={discreet ? untilReminder(nextReminder.minutesUntil) : [untilReminder(nextReminder.minutesUntil), ...meetingWarnings(nextReminder.meeting.record, now)].join(' · ')}
          testId="home-next-reminder"
        />
      )}

      <RowLink
        href="/meetings?tab=finder"
        leading={<RowGlyph><MapPin className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
        title={discreet ? 'Find a group' : next.length > 0 ? 'All meetings' : 'Find a meeting'}
        detail={word ? `Pick your ${word} for the ones near you` : 'Near you, another day, or online'}
        testId="home-find-meeting"
      />
      <RowLink
        href="/room"
        leading={<RowGlyph strong={inRoom}><Coffee className={GLYPH} strokeWidth={1.75} aria-hidden="true" /></RowGlyph>}
        title={discreet ? 'In the room' : inRoom ? 'Back to the room' : 'Sitting in one now?'}
        detail={discreet ? undefined : 'Catch a line, sort out your share, play bingo'}
        testId="home-room"
      />
      </div>
    </Section>
  )
}
