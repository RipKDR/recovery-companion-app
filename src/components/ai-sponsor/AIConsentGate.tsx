import { useState, type ReactNode } from 'react'
import { Link } from 'wouter'
import { grantAIConsent, hasAIConsent } from './consent'

// The app keeps recovery data on the phone, but the Writing helper sends text to a third-party model. App Store 5.1.2 and
// Play's Data Safety need explicit consent first, so this asks once before any request leaves the device. The list
// below must match what postChat and the views send.
const SENT = [
  'In the chat: only the message you send. Earlier messages and your journal are not added, so it does not remember them',
  'For a weekly summary or patterns: parts of your journal, step answers and check-ins. You see the exact text first, and it goes only if you press Send',
  'For help with a share: the words you type and a short request for help. You see the exact text first',
  'Like any website, our server also sees your internet address',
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
      <p className="mt-2 text-base text-muted-foreground">
        To answer, the Writing Helper sends text over the internet, through our server, to OpenCode, an outside AI
        service. OpenCode handles it under its own terms. Leave out names and addresses.
      </p>

      <section aria-labelledby="ai-consent-sent" className="mt-8 border-t border-border/80 pt-4">
        <h2 id="ai-consent-sent" className="text-[0.8125rem] font-semibold text-muted-foreground">
          What gets sent
        </h2>
        <ul className="mt-3 space-y-2.5">
          {SENT.map((item) => (
            <li key={item} className="flex gap-3 text-[0.9375rem] leading-snug text-foreground">
              <span aria-hidden="true" className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-foreground/60" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">
          Nothing is sent until you agree. You can stop at any time, and the rest of the app works without it.
        </p>
      </section>

      <section aria-labelledby="ai-consent-not" className="mt-7 border-t border-border/80 pt-4">
        <h2 id="ai-consent-not" className="text-[0.8125rem] font-semibold text-muted-foreground">
          What it is not
        </h2>
        <p className="mt-3 text-[0.9375rem] leading-snug text-foreground">
          Not a person, not your sponsor and not a counsellor. It can be wrong. In an emergency call local emergency
          services.
        </p>
      </section>

      {saveFailed && (
        <p role="alert" className="mt-6 text-sm text-foreground" data-testid="ai-consent-failed">
          Your phone could not save your choice, so nothing will be sent. Free some storage and try again.
        </p>
      )}

      <div className="mt-8 space-y-2">
        <button
          type="button"
          onClick={accept}
          className="flex min-h-12 w-full items-center justify-center rounded-full bg-foreground text-[0.9375rem] font-semibold text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          data-testid="button-ai-consent-accept"
        >
          I understand, continue
        </button>
        <Link
          href="/more"
          className="flex min-h-12 w-full items-center justify-center rounded-full bg-foreground/[0.07] text-[0.9375rem] font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid="button-ai-consent-decline"
        >
          Not now
        </Link>
      </div>
    </div>
  )
}