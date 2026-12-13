import { useState, type ReactNode } from 'react'
import { Link } from 'wouter'
import { grantAIConsent, hasAIConsent } from './consent'
import { emergencyNumber } from './emergency'

// The app promises "your data never leaves your device", but the AI sponsor sends the message plus recent journal,
// step and check-in context to a third-party model. App Store 5.1.2 and Play's Data Safety need explicit consent
// first, so this asks once before any request leaves the device. The list below must match buildContextWindow.
const SENT = [
  'What you type, and the last ten messages of the chat',
  'If you allow it: the first 150 to 200 characters of your five latest journal entries and step answers',
  'If you allow it: your active recovery scenes, and your average mood and cravings from the last week of check-ins',
  'How many days in a row you have journaled, checked in, gone to meetings and worked on steps',
  'Your region, so it suggests crisis numbers that work where you are',
]

export function AIConsentGate({ children }: { children: ReactNode }) {
  const [consented, setConsented] = useState(hasAIConsent)
  const emergency = emergencyNumber()

  if (consented) return children

  const accept = () => {
    grantAIConsent()
    setConsented(true)
  }

  return (
    <div className="mx-auto max-w-2xl px-6 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-8">
      <h1 className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        AI Sponsor
      </h1>
      <p className="mt-3 text-2xl font-bold tracking-[-0.02em]">This one leaves your phone</p>
      <p className="mt-2 text-base text-muted-foreground">
        Everything else in the app stays on this phone. To answer, the AI Sponsor sends your message over the internet
        to OpenCode, an outside AI service.
      </p>

      <section aria-labelledby="ai-consent-sent" className="mt-8 border-t border-border/80 pt-4">
        <h2 id="ai-consent-sent" className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Sent with each message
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
          Nothing is sent until you agree. You can change what it sees at any time, and the rest of the app works
          without it.
        </p>
      </section>

      <section aria-labelledby="ai-consent-not" className="mt-7 border-t border-border/80 pt-4">
        <h2 id="ai-consent-not" className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          What it is not
        </h2>
        <p className="mt-3 text-[0.9375rem] leading-snug text-foreground">
          Not a person, not your sponsor and not a counsellor. In an emergency call{' '}
          <a href={`tel:${emergency}`} className="font-semibold underline underline-offset-2">
            {emergency}
          </a>{' '}
          or open{' '}
          <Link href="/emergency" className="font-semibold underline underline-offset-2">
            Emergency
          </Link>
          .
        </p>
      </section>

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
