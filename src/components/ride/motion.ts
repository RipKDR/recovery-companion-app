// iOS requires the original tap, before fetching the game chunk.
export async function motionAllowed() {
  if (!window.DeviceOrientationEvent) return false
  const sensor = DeviceOrientationEvent as typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> }
  try {
    return !sensor.requestPermission || await sensor.requestPermission() === 'granted'
  } catch {
    return false
  }
}
