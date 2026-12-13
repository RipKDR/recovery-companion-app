import { regionFromTimezone, type Region } from '@/components/safety-plan/crisis-resources'

const EMERGENCY_NUMBERS: Record<Region, string> = {
  AU: '000',
  UK: '999',
  US: '911',
}

// The emergency services number for where the phone is. Mirrors the region the safety plan uses, so the AI Sponsor
// never shows a US-only line to someone in Australia or the UK.
export function emergencyNumber(): string {
  let timezone: string | undefined
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    timezone = undefined
  }
  return EMERGENCY_NUMBERS[regionFromTimezone(timezone)]
}
