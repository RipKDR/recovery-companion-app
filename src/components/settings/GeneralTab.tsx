import { useState } from 'react'
import { User } from 'lucide-react'
import { previewKeyringFeedback } from '@/components/home/keyring-sound'
import { useRecoveryStore, type KeyringFeedback } from '@/store'
import { formatDateTime } from '@/lib/time'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { EditProfileDialog } from './EditProfileDialog'
import { ChoiceRow, SwitchRow } from './SettingRow'
import { ThemeToggle } from './ThemeToggle'

const KEYRING_FEEDBACK: readonly { value: KeyringFeedback; label: string }[] = [
  { value: 'jingle', label: 'Jingle' },
  { value: 'touch', label: 'Touch only' },
  { value: 'silent', label: 'Silent' },
]

export function GeneralTab() {
  const profile = useRecoveryStore((s) => s.profile)
  const settings = useRecoveryStore((s) => s.settings)
  const updateSettings = useRecoveryStore((s) => s.updateSettings)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editKey, setEditKey] = useState(0)

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <User className="h-5 w-5 text-primary" />
            <CardTitle>Profile</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-sm text-muted-foreground">Name</Label>
            <p className="text-base font-medium">{profile?.name || 'Not set'}</p>
          </div>
          {profile?.cleanDate && (
            <div>
              <Label className="text-sm text-muted-foreground">Clean Date</Label>
              <p className="text-base font-medium">
                {formatDateTime(profile.cleanDate, profile.timezone, { weekday: undefined, hour: undefined, minute: undefined })}
              </p>
            </div>
          )}
          <Button
            variant="outline"
            className="w-full"
            data-testid="button-edit-profile"
            onClick={() => {
              setEditKey((key) => key + 1)
              setIsEditOpen(true)
            }}
          >
            Edit Profile
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Customize how the app looks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Theme</Label>
              <p className="text-sm text-muted-foreground">Light, dark, or system</p>
            </div>
            <ThemeToggle />
          </div>
          <SwitchRow
            id="high-contrast"
            label="High Contrast"
            description="Increase visual contrast"
            checked={settings.highContrast}
            onCheckedChange={(checked) => updateSettings({ highContrast: checked })}
            testId="switch-high-contrast"
          />
          <SwitchRow
            id="reduced-motion"
            label="Reduced Motion"
            description="Minimize animations"
            checked={settings.reducedMotion}
            onCheckedChange={(checked) => updateSettings({ reducedMotion: checked })}
            testId="switch-reduced-motion"
          />
          <SwitchRow
            id="voice-recording"
            label="Voice Recording"
            description="Enable audio recording in journal (stored locally)"
            checked={settings.enableVoiceRecording}
            onCheckedChange={(checked) => updateSettings({ enableVoiceRecording: checked })}
            testId="switch-voice-recording"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Keyring</CardTitle>
          <CardDescription>The keytags at the top of Home</CardDescription>
        </CardHeader>
        <CardContent>
          <ChoiceRow
            id="keyring-feedback"
            label="Sound and touch"
            description="When you handle the ring, or a new keytag drops onto it. Touch only buzzes without sound."
            value={settings.keyringFeedback}
            options={KEYRING_FEEDBACK}
            onValueChange={(keyringFeedback) => {
              updateSettings({ keyringFeedback })
              previewKeyringFeedback(keyringFeedback)
            }}
            testId="choice-keyring-feedback"
          />
        </CardContent>
      </Card>

      <EditProfileDialog key={editKey} open={isEditOpen} onOpenChange={setIsEditOpen} />
    </>
  )
}
