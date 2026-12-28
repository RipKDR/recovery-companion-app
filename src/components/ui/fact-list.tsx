export interface Fact {
  /** In bold, for someone skimming. It must not mislead on its own. */
  lead: string
  rest: string
}

interface FactListProps {
  facts: readonly Fact[]
  /** Id of the heading that names the list, if it has one. */
  labelledBy?: string
  testId: string
}

/** What someone needs to know before they agree to something. Always in full: nothing here waits behind a tap. */
export function FactList({ facts, labelledBy, testId }: FactListProps) {
  return (
    <ul
      aria-labelledby={labelledBy}
      className="divide-y divide-border/60 rounded-3xl border border-border/80 bg-card px-4 py-1"
      data-testid={testId}
    >
      {facts.map(({ lead, rest }) => (
        <li key={lead} className="py-[0.4375rem] text-sm leading-snug text-foreground">
          <strong className="font-semibold">{lead}</strong> {rest}
        </li>
      ))}
    </ul>
  )
}
