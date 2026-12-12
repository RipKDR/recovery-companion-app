import { type KeyboardEvent } from 'react'
import { Link, useLocation } from 'wouter'
import { BookMarked, BookOpen, Ellipsis, House } from 'lucide-react'
import { haptics } from '@/lib/haptics'

const NAV_ITEMS = [
  { path: '/', icon: House, label: 'Home', testId: 'nav-home' },
  { path: '/steps', icon: BookOpen, label: 'Steps', testId: 'nav-steps' },
  { path: '/journal', icon: BookMarked, label: 'Journal', testId: 'nav-journal' },
  { path: '/more', icon: Ellipsis, label: 'More', testId: 'nav-more' },
]

/**
 * Four tabs plus SOS, which sits apart as a round button so it is never one tab among many. Insights lives in More
 * (PRODUCT.md: progress features are demoted, not deleted). Always visible. The original hid it on touch devices behind a swipe-up from the bottom edge; removed for the
 * native app because that edge belongs to the iOS home gesture and Android gesture navigation.
 */
export function BottomNav() {
  const [location] = useLocation()

  const handleNavigate = () => haptics.light()

  const handleKeyDown = (event: KeyboardEvent<HTMLAnchorElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handleNavigate()
    }
  }

  return (
    <>
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 pb-3 sm:pb-4 px-3 sm:px-4 transition-transform duration-300 ease-out"
        role="navigation"
        aria-label="Main navigation"
        style={{
          paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        }}
      >
        <div className="flex items-center gap-2.5 max-w-2xl mx-auto">
          <div className="flex-1 bg-card-gradient border border-card-border rounded-2xl shadow-lg glow-card">
            <div className="flex justify-around items-center gap-0.5 p-1.5 sm:p-2">
              {NAV_ITEMS.map(({ path, icon: Icon, label, testId }) => {
                const isActive = location === path
                return (
                  <Link
                    key={path}
                    href={path}
                    className={`relative flex flex-col items-center justify-center gap-1 px-2 py-2.5 flex-1 rounded-xl transition-all duration-200 min-h-[44px] min-w-[44px] ${isActive ? 'bg-primary text-primary-foreground glow-primary' : 'text-muted-foreground hover:text-foreground active-elevate-2'}`}
                    data-testid={testId}
                    aria-label={label}
                    aria-current={isActive ? 'page' : undefined}
                    role="link"
                    onClick={handleNavigate}
                    onKeyDown={handleKeyDown}
                    tabIndex={0}
                  >
                    <Icon
                      className={`h-5 w-5 transition-colors ${isActive ? 'text-primary-foreground' : ''}`}
                      strokeWidth={isActive ? 2.5 : 2}
                      aria-hidden="true"
                    />
                    <span className={`text-xs transition-all duration-200 ${isActive ? 'font-semibold' : 'font-medium'}`}>
                      {label}
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>
          <Link
            href="/emergency"
            className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-lg transition-transform duration-150 active:scale-95"
            data-testid="nav-emergency"
            aria-label="SOS, emergency help"
            aria-current={location === '/emergency' ? 'page' : undefined}
            onClick={() => haptics.medium()}
          >
            <span className="text-[0.95rem] font-extrabold tracking-[0.02em]">SOS</span>
          </Link>
        </div>
      </nav>
    </>
  )
}
