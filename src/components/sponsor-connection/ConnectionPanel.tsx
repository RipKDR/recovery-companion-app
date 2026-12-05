import { useEffect, useRef, useState } from 'react'
import { Check, CircleAlert, Copy, LoaderCircle } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { haptics } from '@/lib/haptics'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import type { SponsorRelationship } from '@/store/types'

type Mode = 'select' | 'sponsor' | 'sponsee'

interface ConnectionPanelProps {
  activeRelationships: SponsorRelationship[]
}

export function ConnectionPanel({ activeRelationships }: ConnectionPanelProps) {
  const [mode, setMode] = useState<Mode>('select')
  const [sponsorCode, setSponsorCode] = useState('')
  const [enteredCode, setEnteredCode] = useState('')
  const [isConnecting, setIsConnecting] = useState(false)
  const [isCopied, setIsCopied] = useState(false)
  const { toast } = useToast()
  const profile = useRecoveryStore((s) => s.profile)
  const generateSponsorCode = useRecoveryStore((s) => s.generateSponsorCode)
  const connectToSponsor = useRecoveryStore((s) => s.connectToSponsor)
  const acceptConnection = useRecoveryStore((s) => s.acceptConnection)
  const revokeConnection = useRecoveryStore((s) => s.revokeConnection)

  // Generates one code per panel (it also creates a pending relationship). The ref stops StrictMode's
  // double effect run from creating a second relationship.
  const isGenerating = useRef(false)
  useEffect(() => {
    if (mode !== 'sponsor' || sponsorCode || isGenerating.current) return
    isGenerating.current = true
    setSponsorCode(generateSponsorCode())
  }, [mode, sponsorCode, generateSponsorCode])

  const copyCode = async () => {
    if (!sponsorCode) return
    try {
      await navigator.clipboard.writeText(sponsorCode)
      setIsCopied(true)
      haptics.light()
      toast({ title: 'Code copied', description: 'Share this code with your sponsee' })
      setTimeout(() => setIsCopied(false), 2000)
    } catch {
      toast({ title: 'Failed to copy', description: 'Please copy the code manually', variant: 'destructive' })
    }
  }

  const connect = async () => {
    if (!enteredCode || enteredCode.length !== 6) {
      toast({ title: 'Invalid code', description: 'Please enter a 6-digit code', variant: 'destructive' })
      return
    }
    setIsConnecting(true)
    haptics.medium()
    try {
      await connectToSponsor(enteredCode, profile?.name)
      toast({ title: 'Connection requested', description: 'Waiting for sponsor to accept...' })
      setMode('select')
      setEnteredCode('')
    } catch (error) {
      toast({
        title: 'Connection failed',
        description: error instanceof Error ? error.message : 'Please check the code and try again',
        variant: 'destructive',
      })
    } finally {
      setIsConnecting(false)
    }
  }

  const accept = (relationshipId: string) => {
    acceptConnection(relationshipId)
    haptics.medium()
    toast({ title: 'Connection accepted', description: 'You can now view shared items' })
  }

  const revoke = (relationshipId: string) => {
    revokeConnection(relationshipId)
    haptics.medium()
    toast({ title: 'Connection revoked', description: 'Sharing has been stopped' })
  }

  if (mode === 'sponsor') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Share Your Code</CardTitle>
          <CardDescription>Share this code with your sponsee so they can connect with you</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-4">
            <div className="text-6xl font-bold tracking-wider text-primary">{sponsorCode}</div>
            <Badge variant="outline" className="text-lg px-4 py-2">
              {sponsorCode ? 'Active' : 'Generating...'}
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button onClick={copyCode} className="flex-1 min-h-[44px]" variant="outline">
              {isCopied ? (
                <>
                  <Check className="h-4 w-4" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Copy Code
                </>
              )}
            </Button>
            <Button onClick={() => setMode('select')} variant="ghost" className="min-h-[44px]">
              Back
            </Button>
          </div>
          <div className="text-sm text-muted-foreground space-y-2">
            <p>• Share this code securely with your sponsee</p>
            <p>• They will enter it in their app to connect</p>
            <p>• You'll need to accept the connection request</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (mode === 'sponsee') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Enter Sponsor Code</CardTitle>
          <CardDescription>Enter the 6-digit code your sponsor shared with you</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={enteredCode}
              onChange={(event) => setEnteredCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              className="text-center text-2xl font-mono tracking-widest h-16"
              aria-label="Sponsor code"
            />
            <div className="text-sm text-muted-foreground text-center">{enteredCode.length}/6 digits</div>
          </div>
          <Button onClick={connect} disabled={enteredCode.length !== 6 || isConnecting} className="w-full min-h-[44px]" size="lg">
            {isConnecting ? (
              <>
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Connecting...
              </>
            ) : (
              'Connect'
            )}
          </Button>
          <Button
            onClick={() => {
              setMode('select')
              setEnteredCode('')
            }}
            variant="ghost"
            className="w-full min-h-[44px]"
          >
            Back
          </Button>
          {enteredCode.length === 6 && (
            <div className="p-3 bg-muted rounded-lg text-sm">
              <div className="flex items-start gap-2">
                <CircleAlert className="h-4 w-4 mt-0.5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Ready to connect</p>
                  <p className="text-muted-foreground">Make sure this matches the code your sponsor gave you</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Sponsor Connection</CardTitle>
          <CardDescription>Connect with your sponsor or sponsee to share recovery progress</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button onClick={() => setMode('sponsor')} className="w-full min-h-[44px]" size="lg">
            I'm a Sponsor
          </Button>
          <Button onClick={() => setMode('sponsee')} variant="outline" className="w-full min-h-[44px]" size="lg">
            I'm a Sponsee
          </Button>
        </CardContent>
      </Card>
      {activeRelationships.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Active Connections</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeRelationships.map((relationship) => (
              <div key={relationship.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex-1">
                  <div className="font-medium">
                    {relationship.role === 'sponsor'
                      ? relationship.sponseeName || 'Sponsee'
                      : relationship.sponsorName || 'Sponsor'}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {relationship.status === 'active' ? 'Active' : 'Pending'}
                  </div>
                </div>
                <div className="flex gap-2">
                  {relationship.status === 'pending' && relationship.role === 'sponsor' && (
                    <Button size="sm" onClick={() => accept(relationship.id)}>
                      Accept
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => revoke(relationship.id)}>
                    Revoke
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
