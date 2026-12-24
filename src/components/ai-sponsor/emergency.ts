import { deviceRegion, EMERGENCY_NUMBERS } from '@/components/safety-plan/crisis-resources'

// The emergency services number for where the phone is. Mirrors the region the safety plan uses, so the AI Sponsor
// never shows a US-only line to someone in Australia or the UK.
export function emergencyNumber(): string {
  return EMERGENCY_NUMBERS[deviceRegion()]
}
