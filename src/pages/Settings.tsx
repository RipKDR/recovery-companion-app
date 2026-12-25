import { useEffect } from 'react'
import { useSearch } from 'wouter'
import { AppearanceSection, KeyringSection, ProfileSection } from '@/components/settings/GeneralSettings'
import { MeetingSearchSection } from '@/components/settings/MeetingSearchSettings'
import { DataSection, DiscreetSection } from '@/components/settings/PrivacySettings'
import { OfflineSection } from '@/components/settings/OfflineSection'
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
      <header className="mb-8">
        <h1 className="font-serif text-[min(2.5rem,14vw)] font-medium leading-none tracking-[-0.025em] text-foreground [font-optical-sizing:auto]">Settings</h1>
      </header>

      <div className="space-y-8">
        <ProfileSection />
        <DiscreetSection />
        <AppearanceSection />
        <KeyringSection />
        <RemindersSection />
        <MeetingSearchSection />
        <DataSection />
        <OfflineSection />
        <UsageSection />
      </div>

      <p className="mt-10 text-center text-[0.8125rem] text-muted-foreground">
        Recovery Companion
      </p>
    </div>
  )
}