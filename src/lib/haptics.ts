import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

// Capacitor Haptics uses the native engine on iOS/Android (iOS has no navigator.vibrate) and falls back to vibrate on web.
const run = (effect: () => Promise<void>) => void effect().catch(() => {})

export const haptics = {
  light: () => run(() => Haptics.impact({ style: ImpactStyle.Light })),
  medium: () => run(() => Haptics.impact({ style: ImpactStyle.Medium })),
  heavy: () => run(() => Haptics.impact({ style: ImpactStyle.Heavy })),
  success: () => run(() => Haptics.notification({ type: NotificationType.Success })),
  warning: () => run(() => Haptics.notification({ type: NotificationType.Warning })),
  error: () => run(() => Haptics.notification({ type: NotificationType.Error })),
  /** A picker-style tick while dragging through values: start, a tick per change, then end. */
  selectionStart: () => run(() => Haptics.selectionStart()),
  selectionChanged: () => run(() => Haptics.selectionChanged()),
  selectionEnd: () => run(() => Haptics.selectionEnd()),
}
