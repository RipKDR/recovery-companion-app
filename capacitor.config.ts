import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.recoverycompanion',
  appName: 'Recovery Companion',
  webDir: 'dist',
  backgroundColor: '#141618',
  // Both native bridges handle private backup bytes and key material.
  android: { loggingBehavior: 'none', webContentsDebuggingEnabled: false },
  ios: { contentInset: 'always', loggingBehavior: 'none', webContentsDebuggingEnabled: false },
  plugins: {
    SplashScreen: { launchShowDuration: 400, backgroundColor: '#141618', showSpinner: false },
    StatusBar: { style: 'DARK', backgroundColor: '#141618', overlaysWebView: false },
    Keyboard: { resize: 'body', resizeOnFullScreen: true },
    LocalNotifications: { iconColor: '#10b981' },
  },
}

export default config
