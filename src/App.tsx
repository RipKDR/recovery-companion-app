import { lazy, Suspense, useEffect, useState } from 'react'
import { Route, Switch } from 'wouter'
import { BottomNav } from '@/components/layout/BottomNav'
import { CommandPalette, useCommandPalette } from '@/components/layout/CommandPalette'
import { ErrorBoundary } from '@/components/layout/ErrorBoundary'
import { NotFound } from '@/components/layout/NotFound'
import { PageLoading } from '@/components/layout/PageLoading'
import { PageTransition } from '@/components/layout/PageTransition'
import { UpdatePrompt } from '@/components/layout/UpdatePrompt'
import { Toaster } from '@/components/ui/toaster'
import { TooltipProvider } from '@/components/ui/tooltip'
import { activateWaitingServiceWorker, registerServiceWorker } from '@/lib/service-worker'
import { startSponsorLinkPublisher } from '@/lib/sponsor-link/publisher'
import { useRecoveryStore } from '@/store'
import { useNotificationSync } from '@/components/settings/use-notification-sync'

const Home = lazy(() => import('@/pages/Home'))
const Steps = lazy(() => import('@/pages/Steps'))
const Journal = lazy(() => import('@/pages/Journal'))
const More = lazy(() => import('@/pages/More'))
const Worksheets = lazy(() => import('@/pages/Worksheets'))
const Meetings = lazy(() => import('@/pages/Meetings'))
const Emergency = lazy(() => import('@/pages/Emergency'))
const Resources = lazy(() => import('@/pages/Resources'))
const Settings = lazy(() => import('@/pages/Settings'))
const Onboarding = lazy(() => import('@/pages/Onboarding'))
const Analytics = lazy(() => import('@/pages/Analytics'))
const Contacts = lazy(() => import('@/pages/Contacts'))
const Achievements = lazy(() => import('@/pages/Achievements'))
const UsageInsights = lazy(() => import('@/pages/UsageInsights'))
const Landing = lazy(() => import('@/pages/Landing'))
const AISponsor = lazy(() => import('@/pages/AISponsor'))
const SponsorConnection = lazy(() => import('@/pages/SponsorConnection'))
const SponsorView = lazy(() => import('@/pages/SponsorView'))

/**
 * While the persisted store loads from IndexedDB every route shows Landing (the original showed it during a
 * /api/auth/user call that always returned null; gating on hydration also avoids an Onboarding flash). Until onboarding is complete every
 * route shows Onboarding (no redirect). Afterwards the full app renders with the bottom nav.
 */
function AppRouter() {
  const [hydrated, setHydrated] = useState(() => useRecoveryStore.persist.hasHydrated())
  useEffect(() => useRecoveryStore.persist.onFinishHydration(() => setHydrated(true)), [])
  const onboardingComplete = useRecoveryStore((state) => state.onboardingComplete)

  if (!hydrated) {
    return (
      <Suspense fallback={<PageLoading />}>
        <Switch>
          <Route path="/" component={Landing} />
          <Route component={Landing} />
        </Switch>
      </Suspense>
    )
  }

  if (!onboardingComplete) {
    return (
      <Suspense fallback={<PageLoading />}>
        <Switch>
          <Route path="/onboarding" component={Onboarding} />
          <Route path="/" component={Onboarding} />
          <Route component={Onboarding} />
        </Switch>
      </Suspense>
    )
  }

  return (
    <>
      <PageTransition>
        <Suspense fallback={<PageLoading />}>
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/steps" component={Steps} />
            <Route path="/journal" component={Journal} />
            <Route path="/more" component={More} />
            <Route path="/worksheets" component={Worksheets} />
            <Route path="/meetings" component={Meetings} />
            <Route path="/emergency" component={Emergency} />
            <Route path="/resources" component={Resources} />
            <Route path="/analytics" component={Analytics} />
            <Route path="/usage-insights" component={UsageInsights} />
            <Route path="/contacts" component={Contacts} />
            <Route path="/achievements" component={Achievements} />
            <Route path="/ai-sponsor" component={AISponsor} />
            <Route path="/sponsor-connection" component={SponsorConnection} />
            <Route path="/settings" component={Settings} />
            <Route path="/onboarding" component={Onboarding} />
            <Route component={NotFound} />
          </Switch>
        </Suspense>
      </PageTransition>
      <BottomNav />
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

function MemberShell() {
  const [isUpdateAvailable, setIsUpdateAvailable] = useState(false)
  const { open: isPaletteOpen, setOpen: setPaletteOpen } = useCommandPalette()

  useEffect(() => {
    registerServiceWorker(() => setIsUpdateAvailable(true))
  }, [])

  useEffect(() => startSponsorLinkPublisher(), [])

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

  const applyUpdate = () => {
    activateWaitingServiceWorker()
    window.location.reload()
  }

  return (
    <>
      <AppRouter />
      <CommandPalette open={isPaletteOpen} onOpenChange={setPaletteOpen} />
      {isUpdateAvailable && <UpdatePrompt onUpdate={applyUpdate} onDismiss={() => setIsUpdateAvailable(false)} />}
    </>
  )
}

export default function App() {
  return (
    <TooltipProvider>
      <ErrorBoundary>
        <Toaster />
        <Switch>
          <Route path="/sponsor" component={SponsorGate} />
          <Route component={MemberShell} />
        </Switch>
      </ErrorBoundary>
    </TooltipProvider>
  )
}
