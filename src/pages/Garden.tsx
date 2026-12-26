import { useEffect, useMemo, useRef, useState } from 'react'
import { format } from 'date-fns'
import { ChevronLeft, ChevronRight, Play, Square } from 'lucide-react'
import { Link } from 'wouter'
import { PLOTS, VISITORS, dayMarks, seedFrom, seedLabel, visitorsNow, type Visitor } from '@/components/garden/garden'
import { GardenScene, SkyStrip, SpriteIcon } from '@/components/garden/GardenScene'
import { Motes, NewLeaf, type Touch } from '@/components/garden/touches'
import { SEED, VISITOR_SPRITES, plantFor } from '@/components/garden/sprites'
import { SCENE, dateOfDay, dayKey } from '@/components/garden/tree'
import { nextKeytag } from '@/components/home/keytags'
import { Section } from '@/components/ui/section'
import { useLocalClock } from '@/hooks/use-local-clock'
import { haptics } from '@/lib/haptics'
import { isStill } from '@/lib/motion'
import { detectTimezone, getCleanDays, getHourIn, parseCleanDate } from '@/lib/time'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'

const PLAY_MS = 5000
const ROUND = 'grid shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const across = (cells: number) => `${(cells / SCENE.width) * 100}%`
const down = (cells: number) => `${(cells / SCENE.height) * 100}%`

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
  const hour = getHourIn(zone, now)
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
    const to = Math.min(Math.max(1, day), today)
    setLooking(to === today ? null : to)
  }

  const tapPlot = (plot: number) => {
    const here = garden.plots[plot]
    if (holding) {
      // Whatever was there goes back in the packet.
      plant(plot, holding)
      setGrew(plot)
      setMessage(
        here && here !== holding
          ? `${plantFor(holding).name} is in. The ${plantFor(here).name.toLowerCase()} is back in the packet.`
          : `${plantFor(holding).name}, planted. Yours to keep.`,
      )
      setHolding(null)
      haptics.success()
    } else if (here) {
      setHolding(here)
      setMessage(`Holding the ${plantFor(here).name.toLowerCase()}. Tap where it should go.`)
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
    setMessage(`${plantFor(seed).name}, from ${seedFrom(seed)}. Tap a spot in the garden.`)
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }

  const meet = (visitor: Visitor) => {
    haptics.light()
    setHopped((last) => ({ id: visitor.id, times: (last?.times ?? 0) + 1 }))
    setMessage(`${visitor.name}. ${visitor.says}`)
  }

  if (!clean) {
    return (
      <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
        <h1 className="font-serif text-[min(2.5rem,14vw)] font-medium leading-none tracking-[-0.025em]">Garden</h1>
        <p className="mt-4 text-base text-muted-foreground">It grows a leaf for every day clean. Add your clean date and there’ll be something to look at.</p>
        <Link href="/settings" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-foreground px-6 font-semibold text-background">Add my clean date</Link>
      </div>
    )
  }

  const pickedDate = dateOfDay(clean, shown)
  const mark = marks.get(dayKey(pickedDate))
  const did = mark === 'meeting' ? 'You went to a meeting.' : mark === 'wrote' ? 'You wrote something down.' : 'Another leaf.'
  const caption = looking === null ? 'Today’s leaf is out. Drag back to see how it got here.' : `${format(pickedDate, 'EEEE d MMMM yyyy')}. ${did}`

  return (
    <div className="mx-auto max-w-2xl [overflow-wrap:anywhere] pb-[calc(7rem+env(safe-area-inset-bottom))]">
      {/* Touching the picture away from anything in it only stirs it, so there is nothing here for a keyboard to do. */}
      <SkyStrip hour={hour} />
      <div
        ref={scene}
        // On a phone lying down the whole scene fits above the bar, not just its sky.
        className="relative overflow-hidden [@media(max-height:500px)]:mx-auto [@media(max-height:500px)]:w-[calc((100dvh-6rem-env(safe-area-inset-bottom))*48/52)]"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('button')) return
          haptics.light()
          const box = event.currentTarget.getBoundingClientRect()
          setTouch((last) => ({ id: (last?.id ?? 0) + 1, x: event.clientX - box.left, y: event.clientY - box.top }))
        }}
        data-testid="garden-scene"
      >
        <GardenScene
          days={shown}
          clean={clean}
          hour={hour}
          marks={marks}
          plots={garden.plots}
          visitors={visitors}
          standing={garden.standing}
          picked={looking === null || playing ? undefined : shown}
          className="block aspect-[48/52] w-full"
          grew={grew}
          hopped={hopped}
        />
        {looking === null && !playing && <NewLeaf days={today} />}
        {touch && !isStill() && <Motes key={touch.id} touch={touch} night={hour < 5 || hour >= 20} onDone={() => setTouch(undefined)} />}
        <h1
          className={cn(
            'absolute left-6 top-5 font-serif text-[2.25rem] font-medium leading-none tracking-[-0.025em]',
            hour >= 8 && hour < 17 ? 'text-[#10212b]' : 'text-white',
          )}
        >
          Garden
        </h1>
        {/* Visitors, then plots, as buttons over the picture. */}
        {!holding && visitors.map((visitor) => (
          <button
            key={visitor.id}
            type="button"
            onClick={() => meet(visitor)}
            aria-label={visitor.name}
            className="absolute rounded-lg focus-visible:outline-2 focus-visible:outline-white"
            style={{ left: across(visitor.spot.x), top: down(visitor.spot.y - 7), width: across(10), height: down(7) }}
            data-testid={`visitor-${visitor.id}`}
          />
        ))}
        {PLOTS.map((plot, index) => {
          const here = garden.plots[index]
          if (!holding && !here) return null
          const name = here ? plantFor(here).name.toLowerCase() : ''
          return (
            <button
              key={`${plot.x}-${plot.y}`}
              type="button"
              onClick={() => tapPlot(index)}
              aria-label={holding ? `Plant in spot ${index + 1}${here ? `, in place of the ${name}` : ''}` : `Move the ${name}`}
              className={cn('absolute rounded-lg focus-visible:outline-2 focus-visible:outline-white', holding && 'motion-fade border-2 border-dashed border-white bg-white/20')}
              style={{ left: across(plot.x), top: down(plot.y - 6), width: across(7), height: down(6.6) }}
              data-testid={`plot-${index}`}
            />
          )
        })}
      </div>

      <div className="px-6">
        <p className="mt-5 font-serif text-[min(2rem,8.6vw)] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [text-wrap:balance]" data-testid="garden-count">
          {discreet
            ? `${shown.toLocaleString('en-AU')} leaves.`
            : shown <= 365
              ? shown === 1 ? 'Day 1. The first leaf.' : `Day ${shown}, ${shown} leaves.`
              : `Day ${shown.toLocaleString('en-AU')}. ${shown < 731 ? 'A blossom for the year.' : 'A blossom for every year.'}`}
        </p>
        <p className="mt-2 min-h-12 text-[1rem] leading-snug text-muted-foreground" role={playing ? undefined : 'status'} data-testid="garden-message">
          {message || caption}
        </p>

        {today > 1 && (
          <div className="mt-2 flex items-center gap-1">
            <button type="button" onClick={play} className={cn(ROUND, 'mr-1 size-[min(3rem,15vw)] bg-foreground text-background transition-transform active:scale-95')} aria-label={playing ? 'Stop' : 'Play it from day one'} data-testid="button-play-garden">
              {playing ? <Square className="size-4 fill-current" aria-hidden="true" /> : <Play className="ml-0.5 size-5 fill-current" aria-hidden="true" />}
            </button>
            <button type="button" onClick={() => look(shown - 1)} aria-label="The day before" className={cn(ROUND, 'size-[min(2.75rem,14vw)] text-foreground hover:bg-foreground/[0.06]')} data-testid="button-day-before">
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <input
              type="range"
              min={1}
              max={today}
              value={shown}
              onChange={(event) => look(Number(event.target.value))}
              aria-label="Look back through the days"
              aria-valuetext={`Day ${shown}, ${format(pickedDate, 'd MMMM yyyy')}`}
              className="h-11 min-w-0 flex-1 cursor-pointer accent-foreground"
              data-testid="garden-days"
            />
            <button type="button" onClick={() => look(shown + 1)} aria-label="The day after" className={cn(ROUND, 'size-[min(2.75rem,14vw)] text-foreground hover:bg-foreground/[0.06]')} data-testid="button-day-after">
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        )}
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><span className="size-3 bg-[#f7c93c]" aria-hidden="true" /> {discreet ? 'went out' : 'a day with a meeting'}</span>
          <span className="inline-flex items-center gap-1.5"><span className="size-3 bg-[#ff8c74]" aria-hidden="true" /> a day you wrote</span>
        </p>

        <Section id="garden-seeds" label="Seeds" meta={waiting.length > 0 ? `${waiting.length} to plant` : undefined} className="mt-8" testId="garden-seeds">
          <div className="flex flex-wrap gap-2.5 pt-1.5">
            {waiting.map((seed) => (
              <button
                key={seed}
                type="button"
                aria-pressed={holding === seed}
                onClick={() => pickUp(seed)}
                className={cn(
                  'flex min-h-16 max-w-full items-center gap-3 rounded-2xl py-2 pl-3 pr-4 text-left [overflow-wrap:anywhere] transition-[background-color,transform] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-ring',
                  holding === seed ? 'bg-foreground text-background' : 'bg-card text-foreground',
                )}
                data-testid={`seed-${seed}`}
              >
                <SpriteIcon sprite={plantFor(seed)} className="h-11 w-9 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-[0.9375rem] font-semibold">{plantFor(seed).name}</span>
                  <span className={cn('block text-sm', holding !== seed && 'text-muted-foreground')}>{seedFrom(seed)}</span>
                </span>
              </button>
            ))}
            {next && (
              <div className="flex min-h-16 max-w-full items-center gap-3 rounded-2xl border border-dashed border-border py-2 pl-3 pr-4" data-testid="next-seed">
                <SpriteIcon sprite={SEED} className="h-8 w-9" />
                <span className="min-w-0">
                  <span className="block text-[0.9375rem] font-semibold text-foreground">{next.daysLeft} {next.daysLeft === 1 ? 'day' : 'days'} to go</span>
                  <span className="block text-sm text-muted-foreground">{discreet ? 'the next one' : `${seedLabel(next.tag)}, ${next.tag.name}`}</span>
                </span>
              </div>
            )}
          </div>
          {waiting.length === 0 && planted.length > 0 && <p className="mt-3 text-sm text-muted-foreground">Everything’s in the ground. Tap a plant to move it.</p>}
        </Section>

        <Section id="garden-visitors" label="Who’s turned up" meta={`${Object.keys(garden.visitors).length} of ${VISITORS.length}`} className="mt-8" testId="garden-visitors">
          <ul className="grid grid-cols-2 gap-2.5 pt-1.5">
            {VISITORS.map((visitor) => {
              const met = Object.hasOwn(garden.visitors, visitor.id)
              return (
                <li key={visitor.id} className={cn('flex min-w-0 flex-col gap-2 rounded-2xl p-4', met ? 'bg-card' : 'border border-dashed border-border')} data-testid={`visitor-card-${visitor.id}`} data-met={met}>
                  <SpriteIcon sprite={VISITOR_SPRITES[visitor.id]} className={cn('h-10 w-16 max-w-full self-start', !met && 'opacity-25 grayscale')} />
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
                <li key={tree.id} className="flex min-h-14 items-center justify-between gap-4 text-[0.9375rem]">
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
