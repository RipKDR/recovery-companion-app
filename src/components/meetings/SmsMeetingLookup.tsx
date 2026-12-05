import { useState } from 'react'
import { MessageCircle, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const STATES = ['NSW', 'VIC', 'QLD', 'SA', 'WA', 'TAS', 'NT', 'ACT']
const SMS_NUMBER = '0488811247'

/** NA Australia's SMS meeting lookup: texting "<postcode> <state>" returns nearby meetings. */
export function SmsMeetingLookup() {
  const [postcode, setPostcode] = useState('')
  const [state, setState] = useState('')
  const isReady = !!postcode && !!state

  return (
    <Card className="bg-primary/5 border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-primary">
          <Search className="h-5 w-5" />
          Find NA Meetings Near You (SMS)
        </CardTitle>
        <CardDescription>Get meeting information sent directly to your phone via SMS</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="postcode">Postcode</Label>
            <Input
              id="postcode"
              value={postcode}
              onChange={(event) => setPostcode(event.target.value)}
              placeholder="2000"
              maxLength={4}
              data-testid="input-postcode"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="state">State/Territory</Label>
            <Select value={state} onValueChange={setState}>
              <SelectTrigger id="state" data-testid="select-state">
                <SelectValue placeholder="Select..." />
              </SelectTrigger>
              <SelectContent>
                {STATES.map((code) => (
                  <SelectItem key={code} value={code}>
                    {code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-3">
          <a
            href={isReady ? `sms:${SMS_NUMBER}?body=${encodeURIComponent(`${postcode} ${state}`)}` : `sms:${SMS_NUMBER}`}
            className="block"
          >
            <Button className="w-full" disabled={!isReady} data-testid="button-sms-lookup">
              <MessageCircle className="h-4 w-4 mr-2" />
              {isReady ? `SMS "${postcode} ${state}" to 0488 811 247` : 'Enter Postcode & State'}
            </Button>
          </a>
          <div className="text-xs text-muted-foreground p-3 bg-muted/30 rounded-md space-y-1">
            <p>
              <strong>How it works:</strong>
            </p>
            <p>• Enter your postcode and state above</p>
            <p>• Tap the button to open your SMS app</p>
            <p>• Send the message to receive meeting info</p>
            <p>• You'll get a list of meetings in your area within the next 24 hours</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
