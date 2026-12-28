import { useState, type ReactNode } from 'react'
import { Link } from 'wouter'
import { FactList, type Fact } from '@/components/ui/fact-list'
import { grantAIConsent, hasAIConsent } from './consent'

// The app keeps recovery data on the phone, but the Writing helper sends text to a third-party model. App Store 5.1.2 and
// Play's Data Safety need explicit consent first, so this asks once before any request leaves the device. The list
// below must match what postChat and the views send.
const FACTS: Fact[] = [
  {
    lead: 'Chat:',
    rest: 'only the message you send. Earlier messages and your journal are not added, so it does not remember them.',
  },
  { lead: 'Weekly summary or patterns:', rest: 'parts of your journal, step answers and check-ins.' },
  { lead: 'Help with a share:', rest: 'the words you type and a short request for help.' },
  {
    lead: 'You see the exact text first',
    rest: 'for a summary, patterns or share. It goes only if you press Send.',
  },
  { lead: 'Our server', rest: 'also sees your internet address, like any website.' },
]

export function AIConsentGate({ children }: { children: ReactNode }) {
  const [consented, setConsented] = useState(hasAIConsent)
  const [saveFailed, setSaveFailed] = useState(false)

  if (consented) return children

  const accept = () => {
    if (grantAIConsent()) setConsented(true)
    else setSaveFailed(true)
  }

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <h1 className="text-[0.8125rem] font-semibold text-muted-foreground">
        Writing Helper
      </h1>
      <p className="mt-3 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] [font-optical-sizing:auto]">This one leaves your phone</p>
      <p className="mt-2 text-[0.9375rem] leading-snug text-foreground">
        To answer, your text goes over the internet, through our server, to OpenCode, an outside AI service that handles
        it under its own terms. Leave out names and addresses. <strong className="font-semibold">Nothing is sent until you agree.</strong>
      </p>

      <section aria-labelledby="ai-consent-sent" className="mt-4">
        <h2 id="ai-consent-sent" className="mb-2 text-[0.9375rem] font-semibold text-foreground">
          What gets sent
        </h2>
        <FactList facts={FACTS} testId="ai-consent-facts" />
      </section>

      <section aria-labelledby="ai-consent-not" className="mt-4">
        <h2 id="ai-consent-not" className="sr-only">
          What it is not
        </h2>
        <p className="text-[0.9375rem] leading-snug text-foreground">
          <strong className="font-semibold">Not a person, not your sponsor and not a counsellor.</strong> It can be
          wrong. In an emergency call local emergency services.
        </p>
      </section>
      <p className="mt-2 text-[0.9375rem] leading-snug text-foreground">
        You can stop at any time, and the rest of the app works without it.
      </p>

      {saveFailed && (
        <p role="alert" className="mt-6 text-sm text-foreground" data-testid="ai-consent-failed">
          Your phone could not save your choice, so nothing will be sent. Free some storage and try again.
        </p>
      )}

      {/* Side by side while the words fit, one above the other when text is large. */}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href="/more"
          className="flex min-h-12 flex-1 basis-32 items-center justify-center rounded-full border border-foreground/40 bg-card px-4 text-[0.9375rem] font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid="button-ai-consent-decline"
        >
          Not now
        </Link>
        <button
          type="button"
          onClick={accept}
          className="flex min-h-12 flex-1 basis-32 items-center justify-center rounded-full bg-foreground px-4 text-[0.9375rem] font-semibold text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          data-testid="button-ai-consent-accept"
        >
          I agree
        </button>
      </div>
    </div>
  )
}
