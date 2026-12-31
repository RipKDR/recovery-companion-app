import { useEffect } from 'react'
import { ChevronDown } from 'lucide-react'
import { useSearch } from 'wouter'
import { AppearanceSection, KeyringSection, ProfileSection } from '@/components/settings/GeneralSettings'
import { MeetingSearchSection } from '@/components/settings/MeetingSearchSettings'
import { DataSection, DiscreetSection } from '@/components/settings/PrivacySettings'
import { DeviceProtection } from '@/components/settings/DeviceProtection'
import { OfflineSection } from '@/components/settings/OfflineSection'
import { ProblemReport } from '@/components/settings/ProblemReport'
import { RemindersSection } from '@/components/settings/ReminderSettings'
import { UsageSection } from '@/components/settings/UsageSettings'
import { PAGE_TITLE } from '@/components/ui/page-title'

const shortcuts = [
  ['shared-phone', 'On a shared phone'], ['look', 'Look and feel'], ['reminders', 'Reminders'],
  ['meeting-search', 'Meeting search'], ['data', 'Your data'], ['usage', 'Usage insights'],
]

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
    <div className="mx-auto max-w-2xl px-[min(1.5rem,7.5vw)] pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8 [overflow-wrap:anywhere]" data-testid="tabs-settings">
      <header className="relative mb-5 [container-type:inline-size]">
        <h1 className={PAGE_TITLE}>Settings</h1>
        <details className="group mt-3 [@container(min-width:17rem)]:mt-0">
          <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-full border border-card-border bg-card px-4 text-sm font-semibold hover:bg-muted active:bg-muted [&::-webkit-details-marker]:hidden [@container(min-width:17rem)]:absolute [@container(min-width:17rem)]:right-0 [@container(min-width:17rem)]:top-0" data-testid="settings-jump">
            Jump to
            <ChevronDown aria-hidden="true" className="size-4 group-open:rotate-180" />
          </summary>
          <div className="plate mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-1 p-2">
            {shortcuts.map(([target, label]) => (
              <button
                key={target}
                type="button"
                className="min-h-12 rounded-2xl px-3 py-2 text-left text-sm font-medium hover:bg-muted active:bg-muted"
                onClick={(event) => {
                  event.currentTarget.closest('details')?.removeAttribute('open')
                  const heading = document.getElementById(`settings-${target}`)
                  heading?.focus({ preventScroll: true })
                  heading?.scrollIntoView({ block: 'start' })
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </details>
      </header>

      <div className="space-y-5">
        <ProfileSection />
        <DiscreetSection />
        <AppearanceSection />
        <DeviceProtection />
        <KeyringSection />
        <RemindersSection />
        <MeetingSearchSection />
        <DataSection />
        <OfflineSection />
        <UsageSection />
        <ProblemReport />
      </div>
    </div>
  )
}