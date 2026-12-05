import { Bell, ChartColumn, Settings as SettingsIcon, Shield } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AnalyticsTab } from '@/components/settings/AnalyticsTab'
import { GeneralTab } from '@/components/settings/GeneralTab'
import { NotificationsTab } from '@/components/settings/NotificationsTab'
import { PrivacyTab } from '@/components/settings/PrivacyTab'

const TABS = [
  { value: 'general', label: 'General', icon: SettingsIcon },
  { value: 'notifications', label: 'Notifications', icon: Bell },
  { value: 'analytics', label: 'Analytics', icon: ChartColumn },
  { value: 'privacy', label: 'Privacy', icon: Shield },
]

export default function Settings() {
  return (
    <div className="max-w-4xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-8">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold text-foreground mb-2">Settings</h1>
        <p className="text-base text-muted-foreground">Manage your preferences and data</p>
      </header>
      <Tabs defaultValue="general" className="space-y-6" data-testid="tabs-settings">
        <TabsList className="grid w-full grid-cols-4">
          {TABS.map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value} data-testid={`tab-${value}`} aria-label={label}>
              <Icon className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">{label}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="general" className="space-y-6">
          <GeneralTab />
        </TabsContent>
        <TabsContent value="notifications" className="space-y-6">
          <NotificationsTab />
        </TabsContent>
        <TabsContent value="analytics" className="space-y-6">
          <AnalyticsTab />
        </TabsContent>
        <TabsContent value="privacy" className="space-y-6">
          <PrivacyTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
