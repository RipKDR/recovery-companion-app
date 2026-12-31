import { lazy, Suspense, useEffect, useState } from 'react'
import { Route, Switch, useLocation } from 'wouter'
import Landing from '@/pages/Landing'
import Onboarding from '@/pages/Onboarding'
import { HumanSupport, HumanSupportProvider, SupportPage } from '@/components/emergency/HumanSupport'
import { GardenWatcher } from '@/components/garden/GardenWatcher'
import { KeepsakeWatcher } from '@/components/avatar/KeepsakeWatcher'
import { InkKeeper } from '@/components/colour/InkKeeper'
import { Backdrop } from '@/components/scenes/Backdrop'
import { UnlockKeeper } from '@/components/unlocks/UnlockKeeper'
import { BottomNav } from '@/components/layout/BottomNav'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { NotFound } from '@/components/layout/NotFound'
import { PageLoading } from '@/components/layout/PageLoading'
import { PageTransition } from '@/components/layout/PageTransition'
import { Toaster } from '@/components/ui/toaster'
import { TooltipProvider } from '@/components/ui/tooltip'
import { registerServiceWorker } from '@/lib/service-worker'
import { startSponsorLinkPublisher } from '@/lib/sponsor-link/publisher'
import { startVoiceCollector } from '@/lib/voice-link/collect'
import { startMemberStore, useRecoveryStore, useStorageStatus } from '@/store'
import { useNotificationSync } from '@/components/settings/use-notification-sync'
import { startAutoBackup } from '@/lib/device-protection'

const CommandPalette = lazy(() => import('@/components/layout/CommandPalette'))
const Home = lazy(() => import('@/pages/Home'))
const Garden = lazy(() => import('@/pages/Garden'))
const Room = lazy(() => import('@/pages/Room'))
const Steps = lazy(() => import('@/pages/Steps'))
const Journal = lazy(() => import('@/pages/Journal'))
const TodayReflection = lazy(() => import('@/pages/TodayReflection'))
const More = lazy(() => import('@/pages/More'))
const Worksheets = lazy(() => import('@/pages/Worksheets'))
const Meetings = lazy(() => import('@/pages/Meetings'))
const GuestMeetings = lazy(() => import('@/pages/Meetings').then((module) => ({ default: module.GuestMeetings })))

function OnboardingGuard() {
  const [, navigate] = useLocation()
  useEffect(() => { navigate('/', { replace: true }) }, [navigate])
  return <PageLoading />
}
const Plans = lazy(() => import('@/pages/Plans'))
const ComingBack = lazy(() => import('@/pages/ComingBack'))
const Resources = lazy(() => import('@/pages/Resources'))
const Settings = lazy(() => import('@/pages/Settings'))

const Analytics = lazy(() => import('@/pages/Analytics'))
const Contacts = lazy(() => import('@/pages/Contacts'))
const Avatar = lazy(() => import('@/pages/Avatar'))
const Achievements = lazy(() => import('@/pages/Achievements'))
const UsageInsights = lazy(() => import('@/pages/UsageInsights'))

const AISponsor = lazy(() => import('@/pages/AISponsor'))
const SponsorConnection = lazy(() => import('@/pages/SponsorConnection'))
const SponsorView = lazy(() => import('@/pages/SponsorView'))
const Leave = lazy(() => import('@/pages/Leave'))

function AppRouter() {
  const [location] = useLocation()
  const pathname = location.split(/[?#]/, 1)[0]
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const unreadable = useStorageStatus((status) => status === 'unreadable')
  const hydrated = useStorageStatus((status) => status !== 'loading' && status !== 'unreadable') && useRecoveryStore.persist.hasHydrated()
  const onboardingComplete = useRecoveryStore((state) => state.onboardingComplete)

  // No bottom bar here, so Talk sits in the page, at the top. One element across hydration: a tap is never lost to it.
  if (!hydrated || !onboardingComplete) {
    return (
      <>
        <div className="mx-auto flex min-h-[max(56px,3rem)] max-w-2xl flex-wrap items-center gap-x-2 gap-y-1 [&>button]:ml-auto pl-[min(1.5rem,6vw)] pr-[min(0.75rem,3vw)] pt-[env(safe-area-inset-top)]">
          <p className="min-w-0 flex-[1_1_10em] text-[0.8125rem] font-semibold leading-snug text-muted-foreground [overflow-wrap:anywhere]" aria-hidden={!hydrated}>
            <span className={hydrated ? undefined : 'invisible'}>Recovery Companion</span>
          </p>
          <HumanSupport />
        </div>
        {unreadable ? (
          <main className="mx-auto max-w-md space-y-4 px-6 pt-8">
            <h1 className="font-serif text-3xl">Your saved data didn’t open</h1>
            <p role="alert">Keep the app installed. Try opening your data again before starting anything new.</p>
            <button
              type="button"
              className="min-h-12 rounded-full bg-foreground px-6 font-semibold text-background"
              onClick={() => window.location.reload()}
              data-testid="retry-read"
            >
              Try again
            </button>
          </main>
        ) : hydrated && location === '/meetings' ? (
          <Suspense fallback={<PageLoading />}><GuestMeetings /></Suspense>
        ) : hydrated ? <main><Onboarding /></main> : <Landing />}
      </>
    )
  }

  return (
    <>
      <PageTransition>
        <Suspense fallback={<PageLoading />}>
          <Switch location={location}>
            <Route path="/" component={Home} />
            <Route path="/garden"><main><Garden /></main></Route>
            <Route path="/room" component={Room} />
            <Route path="/steps"><main><Steps /></main></Route>
            <Route path="/journal"><main><Journal /></main></Route>
            <Route path="/today-reflection"><main><TodayReflection /></main></Route>
            <Route path="/plans" component={Plans} />
            <Route path="/more"><main><More /></main></Route>
            <Route path="/worksheets"><main><Worksheets /></main></Route>
            <Route path="/meetings"><main><Meetings /></main></Route>
            <Route path="/coming-back" component={ComingBack} />
            <Route path="/resources"><main><Resources /></main></Route>
            <Route path="/analytics"><main><Analytics /></main></Route>
            <Route path="/usage-insights"><main><UsageInsights /></main></Route>
            <Route path="/contacts"><main><Contacts /></main></Route>
            <Route path="/achievements"><main><Achievements /></main></Route>
            <Route path="/avatar"><main><Avatar /></main></Route>
            <Route path="/ai-sponsor"><main><AISponsor /></main></Route>
            <Route path="/sponsor-connection"><main><SponsorConnection /></main></Route>
            <Route path="/settings"><main><Settings /></main></Route>
            <Route path="/onboarding" component={OnboardingGuard} />
            <Route component={NotFound} />
          </Switch>
        </Suspense>
      </PageTransition>
      {/* A phone in a meeting shows one dark screen and nothing to tap by accident. */}
      {pathname !== '/room' && <BottomNav />}
      <GardenWatcher />
      <KeepsakeWatcher />
      <UnlockKeeper />
    </>
  )
}

function SponsorGate() {
  return (
    <Suspense fallback={<PageLoading />}>
      <SponsorView />
    </Suspense>
  )
}

/** Whoever opens a voice link is not the member: none of the app around it. */
function LeaveGate() {
  return (
    // Nothing while it loads: the app's list skeleton is not what this page looks like.
    <Suspense fallback={null}>
      <Leave />
    </Suspense>
  )
}

function MemberShell() {
  const [isPaletteOpen, setPaletteOpen] = useState(false)
  const onboarded = useRecoveryStore((s) => s.onboardingComplete)

  // The member app opens the saved record; a sponsor or voice-link visitor does not.
  useEffect(() => { startMemberStore() }, [])

  useEffect(() => {
    if (!onboarded) return
    const toggle = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey) || event.repeat) return
      if (!isPaletteOpen && document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"]')) return
      event.preventDefault()
      setPaletteOpen((open) => !open)
    }
    document.addEventListener('keydown', toggle)
    return () => document.removeEventListener('keydown', toggle)
  }, [onboarded, isPaletteOpen])

  useEffect(() => { registerServiceWorker() }, [])

  useEffect(() => startSponsorLinkPublisher(), [])

  // Voices left at a private link come onto the phone when the app is looked at.
  useEffect(() => startVoiceCollector(), [])
  useEffect(() => {
    if (onboarded) return startAutoBackup()
  }, [onboarded])

  // Reminders the phone fires: daily ones from Settings and one per meeting that has a reminder set.
  useNotificationSync()

  // High contrast, from Settings: a class on <html> that strengthens the muted text and hairline tokens.
  const highContrast = useRecoveryStore((s) => s.settings.highContrast)
  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', highContrast)
  }, [highContrast])

  // Usage counts older than the retention set in Settings are deleted, as Settings promises. Once per start, after
  // the saved state is back (this shell mounts before it is): the retention field updates as it is typed, and
  // clearing on every keystroke could drop counts mid-edit.
  useEffect(() => {
    const clean = () => useRecoveryStore.getState().clearOldAnalyticsEvents()
    if (useRecoveryStore.persist.hasHydrated()) {
      clean()
      return undefined
    }
    return useRecoveryStore.persist.onFinishHydration(clean)
  }, [])

  return (
    <>
      {/* The app's colour: the member's newest keytag, or whatever they chose instead. */}
      <InkKeeper />
      <Backdrop />
      <Switch>
        <Route path="/emergency" component={SupportPage} />
        <Route component={AppRouter} />
      </Switch>
      {isPaletteOpen && onboarded && (
        <Suspense fallback={null}><CommandPalette open onOpenChange={setPaletteOpen} /></Suspense>
      )}
    </>
  )
}

export default function App() {
  return (
    <TooltipProvider>
      <ErrorBoundary>
        <HumanSupportProvider>
          <Toaster />
          <Switch>
            <Route path="/sponsor" component={SponsorGate} />
            <Route path="/leave" component={LeaveGate} />
            <Route component={MemberShell} />
          </Switch>
        </HumanSupportProvider>
      </ErrorBoundary>
    </TooltipProvider>
  )
}