import { useState } from 'react'
import { ColourRow } from '@/components/colour/ColourRow'
import { previewKeyringFeedback } from '@/components/home/keyring-sound'
import { useRecoveryStore, type KeyringFeedback } from '@/store'
import { formatDateTime } from '@/lib/time'
import { RowButton, Section } from '@/components/ui/section'
import { EditProfileDialog } from './EditProfileDialog'
import { ChoiceRow, SwitchRow } from './SettingRow'
import { ThemeChoice } from './ThemeChoice'

const KEYRING_FEEDBACK: readonly { value: KeyringFeedback; label: string }[] = [
  { value: 'jingle', label: 'Jingle' },
  { value: 'touch', label: 'Touch only' },
  { value: 'silent', label: 'Silent' },
]

/** The member's name and clean date, and the way to change them. */
export function ProfileSection() {
  const profile = useRecoveryStore((s) => s.profile)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editKey, setEditKey] = useState(0)
  const name = profile?.name?.trim() || ''
  const cleanDate = profile?.cleanDate
    ? formatDateTime(profile.cleanDate, profile.timezone, { weekday: undefined, hour: undefined, minute: undefined })
    : ''

  return (
    <Section card id="settings-you" label="You" testId="settings-you">
      <RowButton
        onClick={() => {
          setEditKey((key) => key + 1)
          setIsEditOpen(true)
        }}
        leading={
          <span className="flex w-12 items-center" aria-hidden="true">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground font-serif text-[1.25rem] font-medium text-background [font-optical-sizing:auto]">
              {name.charAt(0).toUpperCase() || '?'}
            </span>
          </span>
        }
        title={name || 'Add your name'}
        detail={cleanDate ? `Clean date ${cleanDate}` : 'Add your clean date'}
        testId="button-edit-profile"
      />
      <EditProfileDialog key={editKey} open={isEditOpen} onOpenChange={setIsEditOpen} />
    </Section>
  )
}

export function AppearanceSection() {
  const settings = useRecoveryStore((s) => s.settings)
  const updateSettings = useRecoveryStore((s) => s.updateSettings)

  return (
    <Section card id="settings-look" label="Look and feel" testId="tab-general">
      <ThemeChoice />
      <ColourRow />
      <SwitchRow
        id="high-contrast"
        label="High contrast"
        description="Stronger lines and text"
        checked={settings.highContrast}
        onCheckedChange={(checked) => updateSettings({ highContrast: checked })}
        testId="switch-high-contrast"
      />
      <SwitchRow
        id="reduced-motion"
        label="Reduced motion"
        description="Fades instead of movement"
        checked={settings.reducedMotion}
        onCheckedChange={(checked) => updateSettings({ reducedMotion: checked })}
        testId="switch-reduced-motion"
      />
      <SwitchRow
        id="voice-recording"
        label="Voice notes in the journal"
        description="Recordings stay here. Dictation is available only on devices that process it locally."
        checked={settings.enableVoiceRecording}
        onCheckedChange={(checked) => updateSettings({ enableVoiceRecording: checked })}
        testId="switch-voice-recording"
      />
    </Section>
  )
}

export function KeyringSection() {
  const keyringFeedback = useRecoveryStore((s) => s.settings.keyringFeedback)
  const updateSettings = useRecoveryStore((s) => s.updateSettings)

  return (
    <Section card id="settings-keyring" label="Keyring" testId="settings-keyring">
      <ChoiceRow
        id="keyring-feedback"
        label="Sound and touch"
        description="When you handle the ring, or a new keytag drops onto it. Touch only buzzes without sound."
        value={keyringFeedback}
        options={KEYRING_FEEDBACK}
        onValueChange={(next) => {
          updateSettings({ keyringFeedback: next })
          previewKeyringFeedback(next)
        }}
        testId="choice-keyring-feedback"
      />
    </Section>
  )
}
