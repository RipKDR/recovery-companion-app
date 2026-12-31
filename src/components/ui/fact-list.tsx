export interface Fact {
  /** In bold, for someone skimming. It must not mislead on its own. */
  lead: string
  rest: string
}

interface FactListProps {
  facts: readonly Fact[]
  testId: string
}

/** What someone needs to know before they agree to something. Always in full: nothing here waits behind a tap. */
export function FactList({ facts, testId }: FactListProps) {
  return (
    // Safari stops calling an unmarked list a list, so say so.
    <ul
      role="list"
      className="plate divide-y divide-border px-[min(1rem,4vw)] py-1 [overflow-wrap:anywhere]"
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
