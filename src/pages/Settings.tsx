import { useEffect } from 'react'
import { useSearch } from 'wouter'
import { AppearanceSection, KeyringSection, ProfileSection } from '@/components/settings/GeneralSettings'
import { MeetingSearchSection } from '@/components/settings/MeetingSearchSettings'
import { DataSection, DiscreetSection } from '@/components/settings/PrivacySettings'
import { RemindersSection } from '@/components/settings/ReminderSettings'
import { UsageSection } from '@/components/settings/UsageSettings'

/**
 * One page, most personal first: who you are and who might see the phone, then how the app looks and sounds, what it
 * reminds you of, where it searches, and your data. It had four tabs, which on a phone were four unlabelled icons.
 */
export default function Settings() {
  const search = useSearch()

  // Other screens link to a part of this page with ?section=, e.g. the meeting finder to "meeting-search".
  useEffect(() => {
    const section = new URLSearchParams(search).get('section')
    if (!section) return
    document.getElementById(`settings-${section}`)?.closest('section')?.scrollIntoView({ block: 'start' })
  }, [search])

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8" data-testid="tabs-settings">
      <header className="mb-5">
        <h1 className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Settings</h1>
      </header>

      <div className="space-y-7">
        <ProfileSection />
        <DiscreetSection />
        <AppearanceSection />
        <KeyringSection />
        <RemindersSection />
        <MeetingSearchSection />
        <DataSection />
        <UsageSection />
      </div>

      <p className="mt-10 text-center font-mono text-[0.6875rem] tracking-[0.06em] text-muted-foreground">
        Recovery Companion 1.0.0 · Works offline
      </p>
    </div>
  )
}
