import { HumanSupport } from '@/components/emergency/HumanSupport'

interface HardMomentProps {
  children: string
  /** The line the member wrote this morning for exactly this. */
  line?: string
}

/** Shown as soon as a check-in says the day is hard: their own words from the morning, then a person. Never the AI guide. */
export function HardMoment({ children, line }: HardMomentProps) {
  return (
    <div className="space-y-4 rounded-3xl border border-border bg-card p-4" data-testid="hard-moment">
      <p role="status" className="text-base text-foreground">{children}</p>
      {line && (
        <figure>
          <figcaption className="text-[0.8125rem] font-semibold text-muted-foreground">You wrote this morning</figcaption>
          <blockquote className="mt-1 font-serif text-xl leading-snug text-foreground [overflow-wrap:anywhere]">{line}</blockquote>
        </figure>
      )}
      <HumanSupport strong testId="hard-moment-talk" />
    </div>
  )
}
