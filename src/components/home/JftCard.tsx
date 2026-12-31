import { ExternalLink } from 'lucide-react'
import { Link } from 'wouter'
import { dailyReading } from '@/lib/daily-reading'
import { haptics } from '@/lib/haptics'
import { useRecoveryStore } from '@/store'
import { lineFor } from './lines'

/** NA World Services' own pages for the day. Checked 2026-12-25. */
export const JFT_URL = 'https://jft.na.org/'
export const SPAD_URL = 'https://spad.na.org/'

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d1c1a]'
const BUTTON = `mt-4 flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1d1c1a] px-[min(1.25rem,4vw)] py-2 text-balance text-center text-[0.9375rem] leading-snug font-semibold text-[#f7f4ec] transition-transform duration-150 active:scale-[0.98] ${FOCUS}`
const QUIET = `inline-flex min-h-11 items-center underline decoration-[#1d1c1a]/30 underline-offset-4 ${FOCUS}`

/**
 * Today's page off a tear-off calendar. The reading belongs to NA World Services, so it opens on their page unless a
 * licensed copy is bundled (see daily-reading.ts); the line on the card is this app's own.
 */
export function JftCard({ today }: { today: string }) {
  const opened = useRecoveryStore((state) => state.readingDays.includes(today))
  const landed = useRecoveryStore((state) => state.dailyNotes[today]?.reflection?.trim() || state.dailyNotes[today]?.share?.trim() || '')
  const markReadingOpened = useRecoveryStore((state) => state.markReadingOpened)
  const [year, month, day] = today.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const reading = dailyReading(today)

  return (
    <section
      aria-labelledby="jft-heading"
      className="overflow-hidden rounded-3xl [overflow-wrap:anywhere] bg-[#f7f4ec] text-[#1d1c1a] shadow-[0_18px_40px_-24px_rgb(0_0_0/0.7)]"
      data-testid="home-jft"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 bg-[#b92f26] px-[min(1.25rem,5vw)] py-2 text-[0.9375rem] font-semibold text-[#fff7f2]">
        <p>{date.toLocaleDateString('en-AU', { weekday: 'long' })}</p>
        <p>{date.toLocaleDateString('en-AU', { month: 'long' })}</p>
      </div>
      {/* The torn edge of yesterday's page. */}
      <div className="h-1.5 bg-[radial-gradient(circle_at_50%_0,#b92f26_0_3px,transparent_3.5px)] bg-[length:12px_6px]" aria-hidden="true" />
      <div className="px-[min(1.25rem,5vw)] pb-3 pt-3 [container:reading/inline-size]">
        <div className="reading-copy flex items-start gap-[min(1rem,4vw)]">
          <p className="shrink-0 font-serif text-[min(5.25rem,23vw)] font-medium leading-[0.85] tracking-[-0.04em] [font-optical-sizing:auto]" aria-hidden="true">{day}</p>
          <div className="min-w-0 flex-1 pt-0.5">
            <h2 id="jft-heading" className="font-serif text-[min(1.375rem,9vw)] font-medium leading-tight tracking-[-0.015em]">Just for Today</h2>
            <p className="mt-1.5 text-pretty text-[1rem] leading-snug text-[#45423c]" data-testid="home-line">{lineFor(today)}</p>
          </div>
        </div>
        {reading ? (
          <Link href="/today-reflection" className={BUTTON} data-testid="link-jft">{reading.title}</Link>
        ) : (
          <a
            href={JFT_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => { haptics.light(); markReadingOpened(today) }}
            className={BUTTON}
            data-testid="link-jft"
          >
            {opened ? 'Read today’s JFT again' : 'Read today’s JFT'}
            <ExternalLink className="size-[min(1rem,5vw)] shrink-0" aria-hidden="true" />
            <span className="sr-only">, opens jft.na.org</span>
          </a>
        )}
        <div className="reading-links mt-1 flex items-center justify-between gap-[min(1rem,4vw)] text-sm font-semibold">
          <Link href="/today-reflection" className={`${QUIET} min-w-0`} data-testid="link-jft-write">
            <span className={landed ? 'line-clamp-2' : undefined}>{landed ? `You wrote “${landed}”` : opened ? 'What landed? Write it down' : 'Write your own line'}</span>
          </Link>
          <a href={SPAD_URL} target="_blank" rel="noopener noreferrer" className={`${QUIET} min-w-11 shrink-0 justify-end`} data-testid="link-spad">
            SPAD
            <span className="sr-only">, A Spiritual Principle a Day, opens spad.na.org</span>
          </a>
        </div>
      </div>
    </section>
  )
}
