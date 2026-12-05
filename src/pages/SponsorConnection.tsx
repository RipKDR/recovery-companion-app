import { useMemo, useState } from 'react'
import { ChartColumn, MessageSquare, Users } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConnectionPanel } from '@/components/sponsor-connection/ConnectionPanel'
import { MessageThread } from '@/components/sponsor-connection/MessageThread'
import { SponsorDashboard } from '@/components/sponsor-connection/SponsorDashboard'

export default function SponsorConnection() {
  const [selectedRelationshipId, setSelectedRelationshipId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('connection')
  const sponsorRelationships = useRecoveryStore((s) => s.sponsorRelationships)
  const getActiveRelationships = useRecoveryStore((s) => s.getActiveRelationships)
  const activeRelationships = useMemo(
    () => getActiveRelationships(),
    // sponsorRelationships is the getter's input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sponsorRelationships, getActiveRelationships],
  )
  const selectedRelationship = activeRelationships.find((relationship) => relationship.id === selectedRelationshipId)
  const asSponsor = useMemo(() => activeRelationships.filter((relationship) => relationship.role === 'sponsor'), [activeRelationships])
  const asSponsee = activeRelationships.filter((relationship) => relationship.role === 'sponsee')
  const openMessages = (relationshipId: string) => {
    setSelectedRelationshipId(relationshipId)
    setActiveTab('messages')
  }
  // Falls back to the connection tab when the tab being shown has gone (e.g. a connection was revoked).
  const visibleTab =
    (activeTab === 'dashboard' && asSponsor.length === 0) || (activeTab === 'messages' && !selectedRelationship)
      ? 'connection'
      : activeTab

  return (
    <div className="max-w-4xl mx-auto px-6 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-6">
      <header className="space-y-4 mb-8">
        <div className="flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Sponsor Connection</h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              Connect with your sponsor or sponsee to share recovery progress
            </p>
          </div>
        </div>
      </header>

      <Tabs value={visibleTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="connection" className="min-h-[44px]">
            <Users className="h-4 w-4 mr-2" />
            Connection
          </TabsTrigger>
          {asSponsor.length > 0 && (
            <TabsTrigger value="dashboard" className="min-h-[44px]">
              <ChartColumn className="h-4 w-4 mr-2" />
              Dashboard
            </TabsTrigger>
          )}
          {selectedRelationship && (
            <TabsTrigger value="messages" className="min-h-[44px]">
              <MessageSquare className="h-4 w-4 mr-2" />
              Messages
            </TabsTrigger>
          )}
        </TabsList>
        <TabsContent value="connection" className="mt-6">
          <ConnectionPanel activeRelationships={activeRelationships} />
        </TabsContent>
        {asSponsor.length > 0 && (
          <TabsContent value="dashboard" className="mt-6">
            <SponsorDashboard sponsorRelationships={asSponsor} onMessage={openMessages} />
          </TabsContent>
        )}
        {selectedRelationship && (
          <TabsContent value="messages" className="mt-6">
            <MessageThread relationship={selectedRelationship} />
          </TabsContent>
        )}
      </Tabs>

      {asSponsee.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Your Connections</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {asSponsee.map((relationship) => (
              <div
                key={relationship.id}
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                role="button"
                tabIndex={0}
                onClick={() => openMessages(relationship.id)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' && event.key !== ' ') return
                  event.preventDefault()
                  openMessages(relationship.id)
                }}
              >
                <div>
                  <div className="font-medium">{relationship.sponsorName || 'Sponsor'}</div>
                  <div className="text-sm text-muted-foreground">
                    {relationship.status === 'active' ? 'Active' : 'Pending'}
                  </div>
                </div>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
