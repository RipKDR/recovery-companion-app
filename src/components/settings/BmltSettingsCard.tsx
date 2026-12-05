import { useState } from 'react'
import { Search, TriangleAlert } from 'lucide-react'
import { useRecoveryStore } from '@/store'
import { useToast } from '@/hooks/use-toast'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function BmltSettingsCard() {
  const savedApiRoot = useRecoveryStore((s) => s.bmltApiRoot)
  const savedApiKey = useRecoveryStore((s) => s.bmltApiKey)
  const setBMLTConfig = useRecoveryStore((s) => s.setBMLTConfig)
  const [apiRoot, setApiRoot] = useState(savedApiRoot || '')
  const [apiKey, setApiKey] = useState(savedApiKey || '')
  const { toast } = useToast()

  const save = () => {
    if (!apiRoot.trim()) {
      toast({ title: 'API root required', description: 'Please enter a BMLT API root URL', variant: 'destructive' })
      return
    }
    setBMLTConfig(apiRoot.trim(), apiKey.trim() || undefined)
    toast({ title: 'BMLT configuration saved', description: 'Your BMLT API settings have been saved' })
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Search className="h-5 w-5 text-primary" />
          <div>
            <CardTitle>Meeting Finder (BMLT)</CardTitle>
            <CardDescription>Configure BMLT API for NA meeting search</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <TriangleAlert className="h-4 w-4" />
          <AlertTitle>BMLT API Setup</AlertTitle>
          <AlertDescription className="mt-2">
            <p className="mb-2">
              To use the meeting finder, you need to provide your BMLT (Basic Meeting List Tool) API root URL.
            </p>
            <p className="mb-2">
              <strong>How to get your BMLT API root:</strong>
            </p>
            <ol className="list-decimal list-inside space-y-1 text-sm">
              <li>Contact your local NA service body or area</li>
              <li>Ask for the BMLT server URL for your region</li>
              <li>Enter the root URL below (e.g., https://bmlt.example.com)</li>
            </ol>
            <p className="mt-2 text-xs text-muted-foreground">
              Some BMLT servers may require an API key. Check with your service body if searches fail.
            </p>
          </AlertDescription>
        </Alert>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="bmlt-api-root">
              BMLT API Root URL <span className="text-muted-foreground">(required)</span>
            </Label>
            <Input
              id="bmlt-api-root"
              type="url"
              placeholder="https://bmlt.example.com"
              value={apiRoot}
              onChange={(event) => setApiRoot(event.target.value)}
              data-testid="input-bmlt-api-root"
            />
            <p className="text-xs text-muted-foreground">The root URL of your BMLT server (without trailing slash)</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="bmlt-api-key">
              API Key <span className="text-muted-foreground">(optional)</span>
            </Label>
            <Input
              id="bmlt-api-key"
              type="password"
              placeholder="Enter API key if required"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              data-testid="input-bmlt-api-key"
            />
            <p className="text-xs text-muted-foreground">Some BMLT servers require an API key for access</p>
          </div>
          <Button onClick={save} data-testid="button-save-bmlt-config">
            Save BMLT Configuration
          </Button>
          {savedApiRoot && (
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm font-medium mb-1">Current Configuration</p>
              <p className="text-xs text-muted-foreground">
                Root: {savedApiRoot}
                {savedApiKey && <span className="ml-2">• API Key: ••••••••</span>}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
