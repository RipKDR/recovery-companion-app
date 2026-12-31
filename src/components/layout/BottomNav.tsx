import { useState } from 'react'
import { RideButton } from '@/components/ride/RideButton'
import { HumanSupport } from '@/components/emergency/HumanSupport'
import { arrivingByTab } from './arrival'
import { Link, useLocation } from 'wouter'
import { Ellipsis, House, MapPin, Sprout } from 'lucide-react'
import { haptics } from '@/lib/haptics'
import { useRecoveryStore } from '@/store'

const NAV_ITEMS = [
  { path: '/', icon: House, label: 'Home', testId: 'nav-home' },
  { path: '/meetings', icon: MapPin, label: 'Meetings', testId: 'nav-meetings' },
  { path: '/garden', icon: Sprout, label: 'Garden', testId: 'nav-garden' },
  { path: '/more', icon: Ellipsis, label: 'More', testId: 'nav-more' },
]

// Pages opened from More (Steps and Journal lead it) keep its mark lit, so a member can see where they are.
const UNDER_MORE = new Set([
  '/steps', '/journal', '/today-reflection', '/worksheets', '/resources', '/analytics', '/usage-insights',
  '/contacts', '/achievements', '/avatar', '/ai-sponsor', '/sponsor-connection', '/settings', '/room', '/plans',
])

const DOCK = 'min-w-0 rounded-2xl border border-card-border bg-card p-[4px] shadow-sm max-[381px]:px-[2px] sm:[@media(min-height:501px)]:p-[8px]'
const EDGE = 'clamp(3px, 10vw - 31px, 12px)'

// The chosen label turns dark only once the mark is under it, and the one left behind turns back at once, so neither is
// ever dark words on a dark bar.
const ACTIVE = 'text-primary-foreground motion-safe:transition-colors motion-safe:duration-100 motion-safe:[transition-delay:60ms]'

/**
 * The four places members open most share the bar. Ride and Talk open over the screen rather than leaving it, so they
 * sit apart in a dock of their own. Steps and Journal lead More. Always visible, except in a meeting. The original hid it on touch devices behind a swipe-up from the bottom edge; removed for the
 * native app because that edge belongs to the iOS home gesture and Android gesture navigation.
 */
export function BottomNav() {
  const [location] = useLocation()
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)

  // The mark glides from one tab to the next. From a page that has no tab there is nowhere to glide from, so it
  // only fades in.
  const section = UNDER_MORE.has(location) ? '/more' : location
  const at = NAV_ITEMS.findIndex((item) => item.path === section)
  const [mark, setMark] = useState({ at: Math.max(at, 0), shown: at >= 0, glide: false })
  if (mark.shown !== at >= 0 || (at >= 0 && mark.at !== at)) {
    setMark({ at: at >= 0 ? at : mark.at, shown: at >= 0, glide: mark.shown && at >= 0 })
  }

  return (
    <>
      <nav
        className="nav-dock fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background pt-1.5 text-[clamp(12px,min(0.75rem,3.7vw),16px)] [container-type:inline-size]"
        role="navigation"
        aria-label="Main navigation"
        // Clear of the home indicator, and of the notch when the phone is on its side.
        style={{
          paddingBottom: 'max(min(0.75rem, 1.6vh), env(safe-area-inset-bottom))',
          paddingLeft: `max(${EDGE}, env(safe-area-inset-left))`,
          paddingRight: `max(${EDGE}, env(safe-area-inset-right))`,
        }}
      >
        {/* In a short, narrow window keep every label and drop only the decorative icons. */}
        <div className="mx-auto flex max-w-2xl items-stretch gap-[clamp(5px,calc(10vw_-_27px),12px)] [@media(max-height:500px)]:[@container(max-width:620px)]:[&_:is(.nav-icon,svg)]:hidden">
          {/* Let the four places grow with the label size. The two actions always reserve 44px each plus their gap and edges. */}
          <div className={`${DOCK} flex-[4_1_19em]`}>
            <div className="relative flex items-center justify-around gap-[2px]">
              {/* Four equal places, three gaps of 2px between them. In px, so larger text does not squeeze a tab under 44px. */}
              <span
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-[calc((100%-6px)/4)] rounded-xl bg-primary glow-primary ${mark.glide ? 'nav-mark-glide' : 'nav-mark'}`}
                style={{ transform: `translateX(calc(${mark.at * 100}% + ${mark.at * 2}px))`, opacity: mark.shown ? 1 : 0 }}
                data-testid="nav-mark"
              />
              {NAV_ITEMS.map(({ path, icon: Icon, label: name, testId }) => {
                const label = discreet && path === '/meetings' ? 'Groups' : name
                const isActive = section === path
                return (
                  <Link
                    key={path}
                    href={path}
                    className={`relative flex flex-col items-center justify-center gap-[4px] py-[9px] flex-1 rounded-xl nav-tab [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:py-[4px] min-h-[44px] min-w-[44px] ${isActive ? ACTIVE : 'text-muted-foreground hover:text-foreground active-elevate-2'}`}
                    data-testid={testId}
                    aria-label={label}
                    aria-current={isActive ? (location === path ? 'page' : 'true') : undefined}
                    role="link"
                    onClick={() => {
                      haptics.light()
                      arrivingByTab(path)
                    }}
                    tabIndex={0}
                  >
                    <span className="nav-icon">
                      <Icon className="size-[21px]" strokeWidth={isActive ? 2.4 : 1.85} aria-hidden="true" />
                    </span>
                    <span className={`whitespace-nowrap text-center [@container(max-width:420px)]:tracking-[-0.055em] [@container(min-width:421px)]:tracking-[-0.015em] ${isActive ? 'font-semibold' : 'font-medium'}`}>
                      {label}
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>
          <div data-testid="nav-actions" className={`${DOCK} flex flex-[2_0_100px] gap-[2px] max-[381px]:basis-[96px]`}>
            <RideButton key={location} tab />
            <HumanSupport look="tab" />
          </div>
        </div>
      </nav>
    </>
  )
}
