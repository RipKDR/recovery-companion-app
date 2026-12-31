import { useEffect, useMemo, useRef, useState } from 'react'
import { format } from 'date-fns'
import { Check, ChevronRight, Shuffle, Timer, X } from 'lucide-react'
import { Link, useLocation, useSearch } from 'wouter'
import { appendLoggedMeeting } from '@/components/meetings/meeting-log-store'
import { createLoggedMeetingId, describeLocation, localStart } from '@/components/meetings/meeting-utils'
import { useMeetingPlace, useNaList, useOnlineList, usesNaList } from '@/components/meetings/na-list'
import { StartTime } from '@/components/meetings/StartTime'
import { inPlace, sittings, type Sitting } from '@/components/meetings/tonight'
import { useFavoriteMeetings } from '@/components/meetings/use-favorite-meetings'
import { SIDE, STARTERS, dealCard, winners } from '@/components/room/room'
import { FlipList } from '@/components/ui/flip-list'
import { useLocalClock } from '@/hooks/use-local-clock'
import { useWakeLock } from '@/hooks/use-wake-lock'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import type { RoomSession } from '@/store/types'

type Part = 'lines' | 'share' | 'bingo'
const PARTS: { id: Part; label: string }[] = [
  { id: 'lines', label: 'Catch a line' },
  { id: 'share', label: 'My share' },
  { id: 'bingo', label: 'Bingo' },
]
const HOUR = 3_600_000
/** Left open this long, it was a meeting some other day. */
const STALE_AFTER = 5 * HOUR

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#efe6d4]'
const BUTTON = `flex min-h-12 items-center justify-center rounded-full px-6 text-[0.9375rem] font-semibold transition-transform duration-150 active:scale-[0.98] ${FOCUS}`
const LIT = 'bg-[#efe6d4] text-[#14110f]'
const DIM = 'bg-[#2a241f] text-[#efe6d4]'
const PAPER = `w-full resize-none rounded-2xl border-0 bg-[#1f1b17] px-4 py-3 font-serif text-[1.25rem] leading-relaxed text-[#efe6d4] placeholder:text-[#a2968a] ${FOCUS}`

/**
 * For the pocket during a meeting: dark, silent and quick. Catch a line someone said, get a share started, mark a square.
 * Everything is kept as it is typed, so the phone can go back in the pocket. Leaving logs the meeting with the lines.
 */
export default function Room() {
  const room = useRecoveryStore((state) => state.room)
  const setRoom = useRecoveryStore((state) => state.setRoom)
  const [, navigate] = useLocation()
  const [openedAt] = useState(() => Date.now())
  const [leaving, setLeaving] = useState(false)
  const live = room && openedAt - Date.parse(room.startedAtISO) < STALE_AFTER ? room : undefined

  useWakeLock(Boolean(live))

  return (
    <main className="min-h-dvh [overflow-wrap:anywhere] bg-[#14110f] text-[#efe6d4] [color-scheme:dark]" data-testid="room">
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-[min(1.25rem,5vw)] pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))]">
        {!live && <Arrive left={room} onClose={() => navigate('/meetings')} onStart={setRoom} />}
        {live && !leaving && <InTheRoom room={live} onChange={setRoom} onClose={() => navigate('/')} onEnd={() => setLeaving(true)} />}
        {live && leaving && (
          <Leaving
            room={live}
            onBack={() => setLeaving(false)}
            onDone={() => {
              setRoom(undefined)
              navigate('/')
            }}
          />
        )}
      </div>
    </main>
  )
}

interface ArriveProps {
  /** A meeting that was never finished, some other day. */
  left: RoomSession | undefined
  onClose: () => void
  onStart: (room: RoomSession) => void
}

/** Which one are you at? What is on now or about to start, the member's own first, or just start. */
function Arrive({ left, onClose, onStart }: ArriveProps) {
  const now = useLocalClock()
  const wanted = new URLSearchParams(useSearch()).get('meeting')
  const usingList = useRecoveryStore((state) => usesNaList(state.bmltApiRoot))
  const { meetings } = useNaList(usingList)
  const { meetings: anywhere } = useOnlineList(wanted?.startsWith('bmlt_v') ?? false)
  const favorites = useFavoriteMeetings()
  const place = useMeetingPlace()
  const started = useRef(false)

  const start = (meeting?: Sitting['meeting']) => {
    if (started.current) return
    started.current = true
    haptics.light()
    // Lines from a meeting that was never finished come along rather than being lost.
    onStart({
      startedAtISO: new Date().toISOString(),
      meetingId: meeting?.id,
      meetingName: meeting?.name,
      meetingProgram: meeting?.program,
      lines: left?.lines ?? [],
      draft: left?.draft,
      share: left?.share ?? '',
      marked: [],
    })
  }

  const close = useMemo(() => {
    const soon = (sitting: Sitting) => sitting.start.getTime() - now.getTime() < HOUR
    const own = sittings(favorites, now).filter(soon)
    const around = sittings(inPlace(meetings, place), now).filter(soon)
    return [...own, ...around.filter(({ meeting }) => !own.some((other) => other.meeting.id === meeting.id))].slice(0, 8)
  }, [favorites, meetings, place, now])

  const asked = wanted ? [...favorites, ...meetings, ...anywhere].find(({ id }) => id === wanted) : undefined
  useEffect(() => {
    if (asked) start(asked)
    // As soon as the meeting the member tapped is known, and only once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked])

  return (
    <>
      <header className="flex items-start justify-between gap-4">
        <h1 className="font-serif text-[min(2.5rem,10.5vw)] font-medium leading-[1.05] tracking-[-0.025em]">{close.length ? 'Which one are you at?' : 'In a meeting?'}</h1>
        <CloseButton onPress={onClose} />
      </header>
      <p className="mt-3 text-[1rem] leading-snug text-[#c9bdac]">Goes dark and stays quiet. Phone back in your pocket whenever you like.</p>
      {close.length > 0 && (
        <ul className="mt-5 divide-y divide-[#efe6d4]/15 rounded-3xl bg-[#2a241f] px-[min(1rem,4vw)] [container-type:inline-size]">
          {close.map(({ meeting }) => (
            <li key={meeting.id}>
              <button type="button" onClick={() => start(meeting)} className={`grid min-h-16 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-[min(0.75rem,3vw)] gap-y-2 rounded-xl py-4 text-left active:bg-white/10 [@container(max-width:15rem)]:grid-cols-[1fr_auto] [&>span:first-child_*]:!text-[#efe6d4] ${FOCUS}`} data-testid={`room-pick-${meeting.id}`}>
                <StartTime time={localStart(meeting, now).time} />
                <span className="min-w-0 [@container(max-width:15rem)]:col-span-full [@container(max-width:15rem)]:row-start-2">
                  <span className="block font-semibold leading-snug">{meeting.name}</span>
                  <span className="mt-1 block text-pretty text-sm leading-snug text-[#c9bdac]">{describeLocation(meeting.location)}</span>
                </span>
                <ChevronRight className="size-[min(1.125rem,5vw)] text-[#c9bdac]" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        <button type="button" onClick={() => start()} className={cn(BUTTON, close.length ? 'border border-[#c9bdac]/60' : LIT, 'w-full')} data-testid="button-room-start">
          {close.length > 0 ? 'I’m at a different meeting' : 'I’m in a meeting'}
        </button>
      </div>
    </>
  )
}

function CloseButton({ onPress }: { onPress: () => void }) {
  return (
    <button type="button" onClick={onPress} aria-label="Close" className={`-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-[#c9bdac] ${FOCUS}`} data-testid="button-room-close">
      <X className="size-5" aria-hidden="true" />
    </button>
  )
}

interface InTheRoomProps {
  room: RoomSession
  onChange: (room: RoomSession) => void
  onClose: () => void
  onEnd: () => void
}

function InTheRoom({ room, onChange, onClose, onEnd }: InTheRoomProps) {
  const [part, setPart] = useState<Part>('lines')
  const draft = room.draft ?? ''
  const [starter, setStarter] = useState(() => new Date(room.startedAtISO).getMinutes() % STARTERS.length)
  const addToGarden = useRecoveryStore((state) => state.addToGarden)
  const now = useLocalClock()
  const minutes = Math.max(0, Math.floor((now.getTime() - Date.parse(room.startedAtISO)) / 60_000))
  const card = useMemo(() => dealCard(room.startedAtISO), [room.startedAtISO])
  // What was just done here, so only that answers: the square tapped and the starter swapped.
  const [stamped, setStamped] = useState<number>()
  const [shuffled, setShuffled] = useState(false)
  const [cheered, setCheered] = useState(false)
  const won = winners(room.marked)

  const withDraft = (): RoomSession => {
    const line = draft.trim()
    return line ? { ...room, lines: [...room.lines, line], draft: undefined } : room
  }

  const keep = () => {
    if (!draft.trim()) return
    onChange(withDraft())
    haptics.light()
  }

  const mark = (at: number) => {
    const marked = room.marked.includes(at) ? room.marked.filter((other) => other !== at) : [...room.marked, at]
    onChange({ ...room, marked })
    setStamped(marked.includes(at) ? at : undefined)
    if (winners(marked).size > won.size) {
      setCheered(true)
      haptics.success()
      addToGarden({ visitors: ['kookaburra'] })
    } else haptics.light()
  }

  return (
    <>
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[0.9375rem] text-[#c9bdac]" data-testid="room-clock">{format(now, 'h:mm')}, {minutes < 1 ? 'just sat down' : `${minutes} min in`}</p>
          <h1 className="mt-1 font-serif text-[min(1.9rem,8vw)] font-medium leading-tight tracking-[-0.02em] [overflow-wrap:anywhere] [text-wrap:balance]">{room.meetingName ?? 'In a meeting'}</h1>
        </div>
        <CloseButton onPress={() => { onChange(withDraft()); onClose() }} />
      </header>
      <div className="mt-5 grid grid-cols-3 gap-1 rounded-3xl bg-[#1f1b17] p-1" role="group" aria-label="In the room">
        {PARTS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={part === id}
            onClick={() => { haptics.light(); setPart(id) }}
            className={cn('min-h-11 rounded-[1.25rem] px-1 text-[min(0.9375rem,4vw)] font-semibold', FOCUS, part === id ? LIT : 'text-[#c9bdac]')}
            data-testid={`room-${id}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 flex-1">
        {part === 'lines' && (
          <>
            <label htmlFor="room-line" className="sr-only">Something someone said</label>
            <textarea id="room-line" rows={3} maxLength={400} value={draft} onChange={(event) => onChange({ ...room, draft: event.target.value })} placeholder="What did someone say that got you?" className={PAPER} data-testid="input-room-line" />
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-sm text-[#a2968a]">The words, not who said them.</p>
              <button type="button" onClick={keep} className={cn(BUTTON, 'shrink-0', draft.trim() ? LIT : DIM)} data-testid="button-keep-line">Keep it</button>
            </div>
            <FlipList as="ul" className="mt-4" data-testid="room-lines" signature={room.lines.join('\n')}>
              {room.lines.map((line, index) => (
                <li key={`${index}-${line}`} data-flip={line} className="flex items-start gap-2 border-t border-[#efe6d4]/10 py-2">
                  <p className="min-w-0 flex-1 whitespace-pre-wrap py-2 font-serif text-[1.125rem] leading-snug [overflow-wrap:anywhere]">{line}</p>
                  <button type="button" onClick={() => onChange({ ...room, lines: room.lines.filter((_, at) => at !== index) })} aria-label={`Take out “${line}”`} className={`grid size-11 shrink-0 place-items-center rounded-full text-[#a2968a] ${FOCUS}`}>
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </FlipList>
          </>
        )}

        {part === 'share' && (
          <>
            <p className="min-h-[6.5rem] font-serif text-[min(1.75rem,7.4vw)] font-medium leading-[1.2] tracking-[-0.015em]" role="status" data-testid="room-starter"><span key={starter} className={cn('block', shuffled && 'motion-rise')}>{STARTERS[starter]}</span></p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" onClick={() => { haptics.light(); setShuffled(true); setStarter((at) => (at + 7) % STARTERS.length) }} className={cn(BUTTON, DIM, 'gap-2')} data-testid="button-shuffle">
                <Shuffle className="size-4" aria-hidden="true" />
                Another one
              </button>
              <button type="button" onClick={() => onChange({ ...room, share: [room.share.trim(), STARTERS[starter]].filter(Boolean).join('\n') })} className={cn(BUTTON, DIM)} data-testid="button-use-starter">Use it</button>
            </div>
            <label htmlFor="room-share" className="mt-5 block text-sm text-[#c9bdac]">Three words is plenty to talk from.</label>
            <textarea id="room-share" rows={5} maxLength={2000} value={room.share} onChange={(event) => onChange({ ...room, share: event.target.value })} placeholder="What I might say" className={cn(PAPER, 'mt-2')} data-testid="input-room-share" />
          </>
        )}

        {part === 'bingo' && (
          <>
            <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Bingo card" data-testid="room-bingo">
              {card.map((square, at) => (
                <button
                  key={square}
                  type="button"
                  aria-pressed={room.marked.includes(at)}
                  onClick={() => mark(at)}
                  className={cn(
                    'flex aspect-[4/5] min-w-0 items-center justify-center rounded-xl p-0.5 text-center text-[clamp(0.75rem,3.2vw,0.9375rem)] max-[359px]:text-[0.6875rem] font-medium leading-tight [overflow-wrap:anywhere] transition-[background-color,transform] duration-150 active:scale-95',
                    FOCUS,
                    won.has(at) ? 'bg-[#f7c93c] text-[#1b1508]' : room.marked.includes(at) ? LIT : 'bg-[#1f1b17] text-[#d9cdbc]',
                  )}
                  data-testid={`square-${at}`}
                >
                  <span className={cn(stamped === at && 'motion-tap')}>{square}</span>
                </button>
              ))}
            </div>
            <p className="mt-4 text-[1rem] leading-snug text-[#c9bdac]" role="status" data-testid="bingo-note">
              <span key={won.size > 0 ? 'won' : 'rule'} className={cn('block', cheered && won.size > 0 && 'motion-rise')}>
                {won.size > 0 ? 'Bingo. Keep a straight face. Something’s turned up in your garden.' : `${SIDE} in a row. It’s about the room, never the people in it.`}
              </span>
            </p>
          </>
        )}
      </div>

      <div className="flex gap-2 pt-6">
        <Link href="/meetings?tab=timer" aria-label="Share timer" className={cn(BUTTON, DIM, 'px-4')} data-testid="link-room-timer">
          <Timer className="size-5" aria-hidden="true" />
        </Link>
        <button type="button" onClick={() => { onChange(withDraft()); onEnd() }} className={cn(BUTTON, DIM, 'flex-1')} data-testid="button-room-end">That’s a wrap</button>
      </div>
    </>
  )
}

/** Logs the meeting and keeps the lines as one reflection. */
function Leaving({ room, onBack, onDone }: { room: RoomSession; onBack: () => void; onDone: () => void }) {
  const { meetings } = useNaList(false)
  const { meetings: anywhere } = useOnlineList(false)
  const favorites = useFavoriteMeetings()
  const setReflectionDraft = useRecoveryStore((state) => state.setReflectionDraft)
  const saveReflection = useRecoveryStore((state) => state.saveReflection)
  const [name, setName] = useState(room.meetingName ?? '')
  const share = room.share.trim()
  const lines = room.lines.length
  const kept = lines > 0 ? `${lines === 1 ? 'The line you caught goes' : `The ${lines} lines you caught go`} in your journal, only for you.` : share ? 'What you wrote goes in your journal, only for you.' : ''

  const save = () => {
    const began = new Date(room.startedAtISO)
    const listed = [...favorites, ...meetings, ...anywhere].find(({ id }) => id === room.meetingId)
    const nowISO = new Date().toISOString()
    const date = format(began, 'yyyy-MM-dd')
    const id = createLoggedMeetingId()
    const called = name.trim() || 'Meeting'
    appendLoggedMeeting({
      id,
      name: called,
      date,
      dayOfWeek: began.getDay(),
      time: listed?.time ?? format(began, 'HH:mm'),
      format: listed?.format ?? 'in-person',
      program: room.meetingProgram ?? listed?.program ?? '',
      source: 'manual',
      isFavorite: false,
      reminderEnabled: false,
      reminderMinutesBefore: 30,
      createdAtISO: nowISO,
      updatedAtISO: nowISO,
      location: listed?.location,
    })
    if (kept) {
      // A reflection needs something in "what spoke to me", so a share on its own goes there.
      setReflectionDraft('room', { date, spoke: lines > 0 ? room.lines.join('\n') : share, share: lines > 0 ? share : '', label: '', meetingId: id, meetingName: called })
      saveReflection('room')
    }
    haptics.success()
    onDone()
  }

  return (
    <>
      <h1 className="font-serif text-[min(2.75rem,11.5vw)] font-medium leading-[1.05] tracking-[-0.025em]">Good on you for going.</h1>
      <p className="mt-3 text-[1.0625rem] leading-snug text-[#c9bdac]" data-testid="leaving-summary">Today’s leaf turns gold. {kept}</p>
      <label htmlFor="room-name" className="mt-7 text-sm text-[#c9bdac]">What was it called?</label>
      <input id="room-name" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} placeholder="Tuesday night, the hall" className={cn(PAPER, 'mt-2')} data-testid="input-room-name" />
      <div className="mt-auto space-y-2 pt-8">
        <button type="button" onClick={save} className={cn(BUTTON, 'w-full gap-2 bg-[#f7c93c] text-[#1b1508]')} data-testid="button-room-log">
          <Check className="size-5" aria-hidden="true" />
          Log it
        </button>
        <div className="flex gap-2">
          <button type="button" onClick={onBack} className={cn(BUTTON, DIM, 'flex-1 px-3')} data-testid="button-room-back">Not finished</button>
          <button type="button" onClick={onDone} className={cn(BUTTON, DIM, 'flex-1 px-3')} data-testid="button-room-skip">Don’t keep it</button>
        </div>
      </div>
    </>
  )
}
