import { useEffect, useMemo, useRef, useState } from 'react'
import { format } from 'date-fns'
import { ChevronLeft, ChevronRight, Play, Square } from 'lucide-react'
import { Link } from 'wouter'
import { CreatureIcon, PlantIcon, SeedIcon, plantName } from '@/components/garden/art'
import { PLOTS, VISITORS, dayMarks, seedFrom, seedLabel, spotOf, visitorsNow, type Visitor } from '@/components/garden/garden'
import { GardenScene, SkyStrip, WHOLE, place } from '@/components/garden/GardenScene'
import { Motes, NewLeaf, type Touch } from '@/components/garden/touches'
import { dateOfDay, dayKey, growTree, nearestLeaf } from '@/components/garden/tree'
import { nextKeytag } from '@/components/home/keytags'
import { PAGE_TITLE } from '@/components/ui/page-title'
import { Section } from '@/components/ui/section'
import { useLocalClock } from '@/hooks/use-local-clock'
import { haptics } from '@/lib/haptics'
import { isStill } from '@/lib/motion'
import { detectTimezone, getCleanDays, getHourIn, parseCleanDate } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'

const PLAY_MS = 5000
const ROUND = 'grid shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const ARROW = 'size-[min(2.75rem,14vw)] text-foreground hover:bg-foreground/[0.06] aria-disabled:cursor-default aria-disabled:opacity-35 aria-disabled:hover:bg-transparent'
/** Two across, and one across once large text would squeeze the words. */
const CARDS = 'grid grid-cols-2 gap-2.5 pt-1.5 [@container(max-width:16.75rem)]:grid-cols-1'
/** Where the keytag days fall, for the ticks under the timeline. */
const TICKS = [30, 60, 90, 183, 274, 366, 548, 731, 1096, 1461, 1827, 2557, 3653]

/**
 * A tree with a leaf for every day clean, today's included. Drag back through the days, or play it from the first. Keytags
 * bring seeds, and what the member does brings visitors. Nothing here wilts or is taken away.
 */
export default function Garden() {
  const profile = useRecoveryStore((state) => state.profile)
  const garden = useRecoveryStore((state) => state.garden)
  const meetings = useRecoveryStore((state) => state.meetings)
  const journalEntries = useRecoveryStore((state) => state.journalEntries)
  const reflections = useRecoveryStore((state) => state.reflections)
  const stepAnswers = useRecoveryStore((state) => state.stepAnswers)
  const stepBooks = useRecoveryStore((state) => state.stepBooks)
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  const plant = useRecoveryStore((state) => state.plant)
  const removeStandingTree = useRecoveryStore((state) => state.removeStandingTree)
  const now = useLocalClock()
  const zone = profile?.timezone || detectTimezone()
  // Asking the phone for the hour is slow, and the time-lapse renders every frame.
  const hour = useMemo(() => getHourIn(zone, now), [zone, now])
  const clean = parseCleanDate(profile?.cleanDate, now.getTime())
  // Day 1 is the clean date, so there is a leaf from the start.
  const cleanDays = getCleanDays(profile?.cleanDate, now.getTime()) ?? 0
  const today = clean ? cleanDays + 1 : 0
  const [looking, setLooking] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [holding, setHolding] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const frame = useRef(0)
  const scene = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const firstSeed = useRef<HTMLButtonElement>(null)
  const firstPlot = useRef<HTMLButtonElement>(null)
  /** A leaf that was tapped, ringed until something else happens. */
  const [tapped, setTapped] = useState<number>()
  const [touch, setTouch] = useState<Touch>()
  const [grew, setGrew] = useState<number>()
  const [hopped, setHopped] = useState<{ id: Visitor['id']; times: number }>()
  const shown = Math.min(looking ?? today, today)

  const marks = useMemo(() => dayMarks({ meetings, journalEntries, reflections, stepAnswers, stepBooks }), [meetings, journalEntries, reflections, stepAnswers, stepBooks])
  const visitors = useMemo(() => visitorsNow(garden.visitors, now, hour), [garden.visitors, now, hour])
  const planted = Object.values(garden.plots)
  const waiting = Object.keys(garden.seeds).filter((seed) => !planted.includes(seed))
  const next = clean ? nextKeytag(clean, now) : null

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  // Playing redraws the tree every frame, so it stops when nobody can see it.
  useEffect(() => {
    const node = scene.current
    if (!playing || !node) return
    const halt = () => {
      cancelAnimationFrame(frame.current)
      setPlaying(false)
      setLooking(null)
    }
    const hidden = () => { if (document.hidden) halt() }
    const watcher = new IntersectionObserver(([entry]) => { if (entry && !entry.isIntersecting) halt() })
    watcher.observe(node)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      watcher.disconnect()
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [playing])

  const stop = () => {
    cancelAnimationFrame(frame.current)
    setPlaying(false)
  }

  const play = () => {
    haptics.light()
    setMessage('')
    setTapped(undefined)
    if (playing) {
      stop()
      setLooking(null)
      return
    }
    setPlaying(true)
    const began = performance.now()
    const step = (at: number) => {
      const share = Math.min(1, Math.max(0, at - began) / PLAY_MS)
      // Slow through the first weeks, when every leaf was a big deal.
      setLooking(Math.max(1, Math.round(today * share ** 2)))
      if (share < 1) {
        frame.current = requestAnimationFrame(step)
        return
      }
      setPlaying(false)
      setLooking(null)
      haptics.success()
    }
    frame.current = requestAnimationFrame(step)
  }

  const look = (day: number) => {
    stop()
    setMessage('')
    setTapped(undefined)
    const to = Math.min(Math.max(1, day), today)
    setLooking(to === today ? null : to)
  }

  const tapPlot = (plot: number) => {
    const here = garden.plots[plot]
    setTapped(undefined)
    if (holding) {
      // Whatever was there goes back in the packet.
      plant(plot, holding)
      setGrew(plot)
      setMessage(
        here && here !== holding
          ? `${plantName(holding)} is in. The ${plantName(here).toLowerCase()} is back in the packet.`
          : `${plantName(holding)}, planted. Yours to keep.`,
      )
      setHolding(null)
      haptics.success()
    } else if (here) {
      setHolding(here)
      setMessage(`Holding the ${plantName(here).toLowerCase()}. Tap where it should go.`)
      haptics.light()
    }
  }

  const pickUp = (seed: string) => {
    haptics.light()
    if (holding === seed) {
      setHolding(null)
      setMessage('')
      return
    }
    setHolding(seed)
    setMessage(`${plantName(seed)}, from ${seedFrom(seed)}. Tap a spot in the garden.`)
  }

  // Bring the spots into reach even when a large-text header sits above the tree.
  useEffect(() => {
    if (!holding || Object.values(garden.plots).includes(holding)) return
    firstPlot.current?.focus({ preventScroll: true })
    scene.current?.scrollIntoView({ block: 'start', behavior: isStill() ? 'auto' : 'smooth' })
  }, [holding, garden.plots])

  /** To the first seed, with focus, and no further: picking it up is still the member's own tap. */
  const goToSeeds = () => {
    haptics.light()
    firstSeed.current?.focus({ preventScroll: true })
    firstSeed.current?.scrollIntoView({ block: 'start', behavior: isStill() ? 'auto' : 'smooth' })
  }

  const meet = (visitor: Visitor) => {
    haptics.light()
    setTapped(undefined)
    setHopped((last) => ({ id: visitor.id, times: (last?.times ?? 0) + 1 }))
    setMessage(`${visitor.name}. ${visitor.says}`)
  }

  /** The day a leaf stands for, in words. */
  const dayLine = (day: number) => {
    const on = dateOfDay(clean!, day)
    const what = marks.get(dayKey(on))
    return `${format(on, 'EEEE d MMMM yyyy')}. ${what === 'meeting' ? 'You went to a meeting.' : what === 'wrote' ? 'You wrote something down.' : 'Another leaf.'}`
  }

  const touchScene = (clientX: number, clientY: number, box: DOMRect) => {
    haptics.light()
    setTouch((last) => ({ id: (last?.id ?? 0) + 1, x: clientX - box.left, y: clientY - box.top }))
    const at = stage.current?.getBoundingClientRect()
    if (!at || holding || playing) return
    const leaf = nearestLeaf(growTree(shown), ((clientX - at.left) / at.width) * WHOLE.width, ((clientY - at.top) / at.height) * WHOLE.height)
    if (!leaf) return
    setTapped(leaf.day)
    setMessage(dayLine(leaf.day))
  }

  if (!clean) {
    return (
      <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
        <h1 className={PAGE_TITLE}>Garden</h1>
        <p className="mt-4 text-base text-muted-foreground">It grows a leaf for every day clean. Add your clean date and there’ll be something to look at.</p>
        <Link href="/settings" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-foreground px-6 font-semibold text-background">Add my clean date</Link>
      </div>
    )
  }

  const pickedDate = dateOfDay(clean, shown)
  const caption = looking !== null ? dayLine(shown) : today === 1
    ? 'Tap your first leaf to see the date.'
    : 'Tap a leaf or drag back through the days.'
  const { scale } = growTree(shown)
  const daylight = hour >= 8 && hour < 17

  return (
    <div className="mx-auto max-w-2xl [overflow-wrap:anywhere] pb-[calc(7rem+env(safe-area-inset-bottom))]">
      {/* Touching a leaf says which day it is, the same thing the timeline below does for a keyboard. */}
      <SkyStrip hour={hour} />
      {/* Overlay the sky only when the picture has space. A short or zoomed phone gets a separate header. */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-[min(100%,56dvh)] justify-center [container-type:inline-size]">
        <header className="flex w-[min(calc(100vw_-_2rem),39rem)] shrink-0 flex-wrap items-center justify-between gap-2 py-4 [@container(min-width:19rem)]:absolute [@container(min-width:19rem)]:w-full [@container(min-width:19rem)]:px-5">
          <h1
            className={cn(
              'font-serif text-[min(2.25rem,12vw)] font-medium leading-none tracking-[-0.025em] text-foreground',
              daylight ? '[@container(min-width:19rem)]:text-[#0c1a24] [@container(min-width:19rem)]:[text-shadow:0_0_12px_rgba(235,247,255,0.9)]' : '[@container(min-width:19rem)]:text-white [@container(min-width:19rem)]:[text-shadow:0_1px_10px_rgba(8,12,30,0.55)]',
            )}
          >
            Garden
          </h1>
          {waiting.length > 0 && (
            <button
              type="button"
              onClick={goToSeeds}
              aria-label={`Seeds, ${waiting.length} to plant`}
              className="pointer-events-auto inline-flex min-h-11 items-center gap-1.5 rounded-full bg-card pl-3 pr-4 text-sm font-semibold text-foreground transition-[background-color,transform] duration-150 hover:bg-muted active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              data-testid="garden-seed-shortcut"
            >
              <SeedIcon className="size-6 shrink-0" />
              {waiting.length} to plant
            </button>
          )}
        </header>
      </div>
      <div
        ref={scene}
        // Keep the planting grid at phone size in landscape. Scroll past some sky, never the spots.
        className="relative mx-auto h-[min(calc(min(100vw,42rem,56dvh)*1.2821),62dvh)] min-h-[350px] w-[min(100%,56dvh)] min-w-[min(100%,320px)] scroll-mt-[min(0px,calc(70dvh_-_350px))] overflow-hidden"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('button')) return
          touchScene(event.clientX, event.clientY, event.currentTarget.getBoundingClientRect())
        }}
        data-testid="garden-scene"
      >
        <div ref={stage} className="absolute inset-x-0 bottom-0 aspect-[390/500]">
          <GardenScene
            days={shown}
            clean={clean}
            hour={hour}
            marks={marks}
            plots={garden.plots}
            visitors={visitors}
            standing={garden.standing}
            picked={tapped ?? (looking === null || playing ? undefined : shown)}
            className="h-full w-full"
            grew={grew}
            hopped={hopped}
          />
          {looking === null && !playing && <NewLeaf days={today} />}
          {/* Plots, then visitors, as buttons over the picture. */}
          {PLOTS.map((plot, index) => {
            const here = garden.plots[index]
            if (!holding && !here) return null
            const name = here ? plantName(here).toLowerCase() : ''
            // Two separate rows below the visitors. 54 scene units are 44px on a 320px phone.
            const top = plot.y === PLOTS[0]?.y ? 359 : 418
            return (
              <button
                key={`${plot.x}-${plot.y}`}
                ref={index === 0 ? firstPlot : undefined}
                type="button"
                onClick={() => tapPlot(index)}
                aria-label={holding ? `Plant in spot ${index + 1}${here ? `, in place of the ${name}` : ''}` : `Move the ${name}`}
                className={cn('absolute rounded-full focus-visible:outline-2 focus-visible:outline-white', holding && 'motion-fade border-2 border-dashed border-white bg-white/25')}
                style={place(WHOLE, plot.x - 27, top, 54, 54)}
                data-testid={`plot-${index}`}
              />
            )
          })}
          {!holding && visitors.map((visitor) => {
            const { x, y } = spotOf(visitor, scale)
            return (
              <button
                key={visitor.id}
                type="button"
                onClick={() => meet(visitor)}
                aria-label={visitor.name}
                className="absolute rounded-xl focus-visible:outline-2 focus-visible:outline-white"
                style={place(WHOLE, x - 27, y - 52, 54, 54)}
                data-testid={`visitor-${visitor.id}`}
              />
            )
          })}
        </div>
        {touch && !isStill() && <Motes key={touch.id} touch={touch} night={hour < 5 || hour >= 20} onDone={() => setTouch(undefined)} />}
      </div>

      <div className="relative -mt-[16px] rounded-t-[1.75rem] bg-background px-[min(1.5rem,7.5vw)] pt-1 [container-type:inline-size]">
        <p className="mt-4 font-serif text-[min(2rem,8.6vw)] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [text-wrap:balance]" data-testid="garden-count">
          {discreet
            ? `${shown.toLocaleString('en-AU')} leaves.`
            : shown <= 365
              ? shown === 1 ? 'Day 1. The first leaf.' : `Day ${shown}, ${shown} leaves.`
              : `Day ${shown.toLocaleString('en-AU')}. ${shown < 731 ? 'A blossom for the year.' : 'A blossom for every year.'}`}
        </p>
        <p className="mt-1.5 min-h-[2.75em] text-pretty text-base leading-snug text-muted-foreground" role={playing ? undefined : 'status'} data-testid="garden-message">
          {message || caption}
        </p>

        {today > 1 && (
          <div className="mt-2 flex items-center gap-[min(0.25rem,1vw)] rounded-2xl bg-card px-[min(0.5rem,2vw)] py-1.5">
            <button type="button" onClick={play} className={cn(ROUND, 'mr-1 size-[min(3rem,15vw)] bg-foreground text-background transition-transform active:scale-95')} aria-label={playing ? 'Stop' : 'Play it from day one'} data-testid="button-play-garden">
              {playing ? <Square className="size-4 fill-current" aria-hidden="true" /> : <Play className="ml-0.5 size-5 fill-current" aria-hidden="true" />}
            </button>
            {/* At either end the arrow stays put, inert, so focus is not lost on the last press. */}
            <button type="button" onClick={() => shown > 1 && look(shown - 1)} aria-disabled={shown <= 1} aria-label="The day before" className={cn(ROUND, ARROW)} data-testid="button-day-before">
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <span className="relative min-w-[44px] flex-1">
              <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 flex justify-between text-xs font-medium leading-none text-muted-foreground [@container(max-width:17rem)]:hidden">
                <span>{discreet ? 'Start' : 'Day 1'}</span>
                <span>Today</span>
              </span>
              <input
                type="range"
                min={1}
                max={today}
                value={shown}
                onChange={(event) => look(Number(event.target.value))}
                aria-label="Look back through the days"
                aria-valuetext={`Day ${shown}, ${format(pickedDate, 'd MMMM yyyy')}`}
                className="block h-[max(44px,2.75rem)] w-full cursor-pointer accent-primary"
                data-testid="garden-days"
              />
              {TICKS.filter((day) => day < today).map((day) => (
                <span key={day} aria-hidden="true" className="pointer-events-none absolute bottom-1.5 h-2 w-0.5 rounded-full bg-muted-foreground/60" style={{ left: `calc(7px + (100% - 16px) * ${(day - 1) / (today - 1)})` }} />
              ))}
            </span>
            <button type="button" onClick={() => shown < today && look(shown + 1)} aria-disabled={shown >= today} aria-label="The day after" className={cn(ROUND, ARROW)} data-testid="button-day-after">
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        )}
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><span className="size-3.5 rounded-full border-2 border-[#a86a0c] bg-[#ffc62e]" aria-hidden="true" /> {discreet ? 'went out' : 'a day with a meeting'}</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-2.5 rotate-12 rounded-[100%_0] bg-[#ff7862]" aria-hidden="true" /> a day you wrote</span>
        </p>

        <Section id="garden-seeds" label="Seeds" meta={waiting.length > 0 ? `${waiting.length} to plant` : undefined} className="mt-8" testId="garden-seeds">
          <div className={CARDS}>
            {waiting.map((seed, index) => (
              <button
                key={seed}
                ref={index === 0 ? firstSeed : undefined}
                type="button"
                aria-pressed={holding === seed}
                onClick={() => pickUp(seed)}
                className={cn(
                  // Room above it for the Seeds heading when the shortcut lands here.
                  'seed-card min-w-0 items-center rounded-2xl border border-card-border transition-[background-color,transform] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-ring',
                  holding === seed ? 'bg-foreground text-background' : 'bg-card text-foreground',
                )}
                data-testid={`seed-${seed}`}
              >
                <PlantIcon seed={seed} className="h-[min(6rem,17dvh)] w-full" />
                <span className="text-[0.9375rem] font-semibold leading-tight">{plantName(seed)}</span>
                <span className={cn('text-sm leading-snug', holding !== seed && 'text-muted-foreground')}>{seedFrom(seed)}</span>
                <span className="mt-1 text-sm font-semibold underline underline-offset-4">{holding === seed ? 'Put it back' : 'Plant it'}</span>
              </button>
            ))}
            {next && (
              <div className="flex min-w-0 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-border px-3 py-4 text-center" data-testid="next-seed">
                <SeedIcon className="mb-2 h-14 w-14 opacity-70" />
                <span className="text-[0.9375rem] font-semibold leading-tight text-foreground">{next.daysLeft} {next.daysLeft === 1 ? 'day' : 'days'} to go</span>
                <span className="text-sm leading-snug text-muted-foreground">{discreet ? 'the next one' : `${seedLabel(next.tag)}, ${next.tag.name}`}</span>
              </div>
            )}
          </div>
          {waiting.length === 0 && planted.length > 0 && <p className="mt-3 text-sm text-muted-foreground">Everything’s in the ground. Tap a plant to move it.</p>}
        </Section>

        <Section id="garden-visitors" label="Who’s turned up" meta={`${Object.keys(garden.visitors).length} of ${VISITORS.length}`} className="mt-8" testId="garden-visitors">
          <ul className={CARDS}>
            {VISITORS.map((visitor) => {
              const met = Object.hasOwn(garden.visitors, visitor.id)
              return (
                <li key={visitor.id} className={cn('flex min-w-0 flex-col gap-2 rounded-2xl p-4', met ? 'bg-card' : 'border border-dashed border-border')} data-testid={`visitor-card-${visitor.id}`} data-met={met}>
                  <CreatureIcon id={visitor.id} className={cn('h-14 w-20 max-w-full self-start', !met && 'opacity-25 grayscale')} />
                  <span className="text-[0.9375rem] font-semibold leading-tight text-foreground">{met ? visitor.name : 'Not yet'}</span>
                  <span className="text-sm leading-snug text-muted-foreground">{met ? visitor.says : visitor.hint}</span>
                </li>
              )
            })}
          </ul>
        </Section>

        {garden.standing.length > 0 && !discreet && (
          <Section id="garden-standing" label="Still standing" className="mt-8" testId="garden-standing">
            <p className="text-[0.9375rem] leading-snug text-muted-foreground">Trees from before. Those days happened, so they stay at the back.</p>
            <ul className="mt-1">
              {garden.standing.map((tree) => (
                <li key={tree.id} className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 text-[0.9375rem]">
                  <span className="font-semibold text-foreground">{tree.days} days, from {format(new Date(tree.cleanDateISO), 'd MMMM yyyy')}</span>
                  <button
                    type="button"
                    onClick={() => removeStandingTree(tree.id)}
                    className="min-h-11 shrink-0 font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
                    aria-label={`Take out the ${tree.days} day tree`}
                  >
                    Take it out
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </div>
  )
}
