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
        <div className="mx-auto flex min-h-14 max-w-2xl items-center justify-between gap-3 pl-6 pr-3 pt-[env(safe-area-inset-top)]">
          <p className="min-w-0 truncate text-[0.8125rem] font-semibold text-muted-foreground">{hydrated && 'Recovery Companion'}</p>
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
        ) : hydrated ? <Onboarding /> : <Landing />}
      </>
    )
  }

  return (
    <>
      <PageTransition>
        <Suspense fallback={<PageLoading />}>
          <Switch location={location}>
            <Route path="/" component={Home} />
            <Route path="/garden" component={Garden} />
            <Route path="/room" component={Room} />
            <Route path="/steps" component={Steps} />
            <Route path="/journal" component={Journal} />
            <Route path="/today-reflection" component={TodayReflection} />
            <Route path="/plans" component={Plans} />
            <Route path="/more" component={More} />
            <Route path="/worksheets" component={Worksheets} />
            <Route path="/meetings" component={Meetings} />
            <Route path="/coming-back" component={ComingBack} />
            <Route path="/resources" component={Resources} />
            <Route path="/analytics" component={Analytics} />
            <Route path="/usage-insights" component={UsageInsights} />
            <Route path="/contacts" component={Contacts} />
            <Route path="/achievements" component={Achievements} />
            <Route path="/avatar" component={Avatar} />
            <Route path="/ai-sponsor" component={AISponsor} />
            <Route path="/sponsor-connection" component={SponsorConnection} />
            <Route path="/settings" component={Settings} />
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