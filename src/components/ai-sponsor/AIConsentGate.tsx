import { useState, type ReactNode } from 'react'
import { Bot, ShieldCheck } from 'lucide-react'
import { Link } from 'wouter'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

// Not in the original. The app promises "your data never leaves your device", but the AI sponsor sends the message
// plus recent journal/step/mood context to a third-party model. App Store 5.1.2 and Play's Data Safety need explicit
// consent first, so this asks once before any request leaves the device.
const CONSENT_KEY = 'ai-sponsor-consent-v1'

export function AIConsentGate({ children }: { children: ReactNode }) {
  const [consented, setConsented] = useState(() => localStorage.getItem(CONSENT_KEY) === 'granted')

  if (consented) return children

  const accept = () => {
    localStorage.setItem(CONSENT_KEY, 'granted')
    setConsented(true)
  }

  return (
    <div className="max-w-2xl mx-auto px-4 pt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
      <Card className="bg-card-gradient border-card-border glow-card">
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
              <Bot className="h-6 w-6 text-primary" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-bold">Before you use the AI Sponsor</h1>
          </div>
          <p className="text-muted-foreground">
            Everything else in this app stays on your device. The AI Sponsor is the one exception: to reply, it sends
            your message to an AI service over the internet.
          </p>
          <div className="space-y-2 text-sm">
            <p className="font-medium">What gets sent with each message:</p>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li>What you type, and the last few messages of the chat</li>
              <li>Your first name and clean date</li>
              <li>Short excerpts of recent journal entries and step work, your triggers, and mood and craving trends</li>
            </ul>
            <p className="text-muted-foreground">
              It is processed by DeepSeek through OpenCode to write a reply. Nothing is sent until you agree, and the
              rest of the app works without it.
            </p>
          </div>
          <div className="flex items-start gap-2 rounded-md bg-muted/40 p-3 text-sm">
            <ShieldCheck className="h-4 w-4 mt-0.5 text-primary shrink-0" aria-hidden="true" />
            <span>The AI Sponsor is not a therapist or a sponsor. In an emergency, use the Emergency tab or call 000.</span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button className="flex-1" onClick={accept} data-testid="button-ai-consent-accept">
              I understand, continue
            </Button>
            <Button variant="outline" className="flex-1" asChild>
              <Link href="/" data-testid="button-ai-consent-decline">
                Not now
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
