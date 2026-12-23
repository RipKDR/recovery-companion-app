import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Download, WifiOff } from 'lucide-react'
import { RowButton, RowGlyph, Section } from '@/components/ui/section'

/** A running controller can only take over once our allowlisted app files have finished installing. */
export function OfflineSection() {
  const [ready, setReady] = useState(() => Boolean(navigator.serviceWorker?.controller))
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true))
  const [instructions, setInstructions] = useState(false)
  useEffect(() => {
    const active = () => setReady(Boolean(navigator.serviceWorker?.controller))
    const installedNow = () => setInstalled(true)
    navigator.serviceWorker?.addEventListener('controllerchange', active)
    window.addEventListener('appinstalled', installedNow)
    active()
    return () => {
      navigator.serviceWorker?.removeEventListener('controllerchange', active)
      window.removeEventListener('appinstalled', installedNow)
    }
  }, [])

  if (Capacitor.isNativePlatform()) return null
  const install = async () => {
    const prompt = window.deferredPrompt
    if (!prompt) {
      setInstructions((shown) => !shown)
      return
    }
    delete window.deferredPrompt
    try {
      await prompt.prompt()
    } catch {
      setInstructions(true)
    }
  }

  return (
    <Section card id="settings-offline" label="On this device" testId="settings-offline">
      <div className="flex items-center gap-3.5 py-3" role="status">
        <RowGlyph><WifiOff className="size-[1.125rem]" aria-hidden="true" /></RowGlyph>
        <div className="min-w-0 flex-1">
          <p className="font-semibold" data-testid="offline-ready">{ready ? 'Ready to open offline' : 'Offline access not ready'}</p>
          <p className="mt-1 text-sm text-muted-foreground">{ready
            ? 'Talk, saved meetings, writing and check-ins work without internet. Calls still need phone service.'
            : 'Stay online while the app saves its files. If this doesn’t change, reopen it in a regular browser tab.'}</p>
        </div>
      </div>
      {!installed && (
        <>
          <RowButton onClick={() => void install()} testId="install-app" leading={<RowGlyph><Download className="size-[1.125rem]" aria-hidden="true" /></RowGlyph>}
            title="Add to Home Screen" detail="The icon and app name will be visible on your device." />
          {instructions && (
            <div className="space-y-2 py-4 text-sm" role="status" data-testid="install-help">
              <p><strong>iPhone or iPad:</strong> open in Safari, tap Share, then Add to Home Screen.</p>
              <p><strong>Android or computer:</strong> look for Install app or Add to Home screen in the browser menu.</p>
              <p className="text-muted-foreground">Some devices keep a separate copy. Make an encrypted backup first. If the icon opens an empty app, your data may still be in the original browser.</p>
            </div>
          )}
        </>
      )}
      <a className="flex min-h-12 items-center font-medium underline underline-offset-4" href="/privacy.html" target="_blank" rel="noreferrer">Privacy policy (opens in a new tab)</a>
    </Section>
  )
}
