import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import { navigate } from 'wouter/use-browser-location'
import { listenForNotificationTaps } from '@/components/settings/notification-manager'

/** The installed app's status bar, which the theme-color tag doesn't reach. */
export function setStatusBar(color: string, light: boolean) {
  if (!Capacitor.isNativePlatform()) return
  // Style.Light means dark text, for a light bar.
  void StatusBar.setStyle({ style: light ? Style.Light : Style.Dark }).catch(() => {})
  if (Capacitor.getPlatform() === 'android') void StatusBar.setBackgroundColor({ color }).catch(() => {})
}

/** Native-only setup: status bar colours, Android back button, splash hide. No-op on web. */
export function initNative() {
  if (!Capacitor.isNativePlatform()) return

  // Whatever the page already wears: the theme, and the member's colour if it was restored.
  const worn = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content
  setStatusBar(worn ?? '#141618', document.documentElement.classList.contains('light'))

  // Hardware back: close an open dialog/sheet first (Radix closes on Escape), else go back, else leave the app.
  // Capacitor's canGoBack reports false for pushState navigation, so use the page's own history instead.
  void App.addListener('backButton', () => {
    const openOverlay = document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]')
    if (openOverlay) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    } else if (window.location.pathname === '/') {
      void App.exitApp()
    } else if (window.history.length > 1) {
      window.history.back()
    } else {
      navigate('/', { replace: true })
    }
  })

  listenForNotificationTaps((path) => navigate(path))

  requestAnimationFrame(() => void SplashScreen.hide().catch(() => {}))
}
