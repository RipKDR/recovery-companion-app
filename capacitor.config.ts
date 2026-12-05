import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.recoverycompanion',
  appName: 'Recovery Companion',
  webDir: 'dist',
  backgroundColor: '#0A0E1B',
  ios: { contentInset: 'always' },
  plugins: {
    SplashScreen: { launchShowDuration: 400, backgroundColor: '#0A0E1B', showSpinner: false },
    StatusBar: { style: 'DARK', backgroundColor: '#0A0E1B', overlaysWebView: false },
    Keyboard: { resize: 'body', resizeOnFullScreen: true },
    LocalNotifications: { iconColor: '#10b981' },
  },
}

export default config
