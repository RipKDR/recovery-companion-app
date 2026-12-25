import { HumanSupport } from '@/components/emergency/HumanSupport'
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

/**
 * The four places members open most, and Talk, which opens over the screen rather than leaving it. Steps and Journal
 * lead More. Always visible, except in a meeting. The original hid it on touch devices behind a swipe-up from the bottom edge; removed for the
 * native app because that edge belongs to the iOS home gesture and Android gesture navigation.
 */
export function BottomNav() {
  const [location] = useLocation()
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)

  const handleNavigate = () => haptics.light()

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 bg-background px-[min(0.75rem,3vw)] pt-1.5 sm:px-4"
        role="navigation"
        aria-label="Main navigation"
        style={{
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        }}
      >
        <div className="flex items-center gap-2.5 max-w-2xl mx-auto">
          <div className="min-w-0 flex-1 rounded-2xl border border-card-border bg-card shadow-sm">
            <div className="flex items-center justify-around gap-0.5 p-[min(0.375rem,1.6vw)] sm:p-2">
              {NAV_ITEMS.map(({ path, icon: Icon, label: name, testId }) => {
                const label = discreet && path === '/meetings' ? 'Groups' : name
                const isActive = location === path
                return (
                  <Link
                    key={path}
                    href={path}
                    className={`relative flex flex-col items-center justify-center gap-1 px-0.5 py-2.5 flex-1 rounded-xl transition-all duration-200 min-h-[44px] min-w-[44px] ${isActive ? 'bg-primary text-primary-foreground glow-primary' : 'text-muted-foreground hover:text-foreground active-elevate-2'}`}
                    data-testid={testId}
                    aria-label={label}
                    aria-current={isActive ? 'page' : undefined}
                    role="link"
                    onClick={handleNavigate}
                    tabIndex={0}
                  >
                    <Icon
                      className={`h-5 w-5 transition-colors ${isActive ? 'text-primary-foreground' : ''}`}
                      strokeWidth={isActive ? 2.5 : 2}
                      aria-hidden="true"
                    />
                    <span className={`text-[clamp(12px,min(0.75rem,3.7vw),16px)] whitespace-nowrap text-center transition-all duration-200 ${isActive ? 'font-semibold' : 'font-medium'}`}>
                      {label}
                    </span>
                  </Link>
                )
              })}
              <HumanSupport look="tab" />
            </div>
          </div>
        </div>
      </nav>
    </>
  )
}