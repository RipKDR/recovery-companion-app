import { useState } from 'react'
import { format } from 'date-fns'
import { useRecoveryStore } from '@/store'
import { postChat } from './api'
import {
  buildDigestPrompt,
  getCurrentWeekRange,
  isWeeklyDigest,
  parseDigestResponse,
  type ContextWindow,
  type WeeklyDigest,
} from './context'
import { ActionButton, NoteList, Problem } from './parts'

/** "This week": a summary the AI writes from what it can see, kept until the next one replaces it. */
export function DigestView({ context }: { context: ContextWindow }) {
  const storedDigest = useRecoveryStore((s) => s.aiSponsorChat?.weeklyDigest)
  const setWeeklyDigest = useRecoveryStore((s) => s.setWeeklyDigest)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const digest = isWeeklyDigest(storedDigest) ? storedDigest : undefined

  const make = async () => {
    setBusy(true)
    setFailed(false)
    try {
      const { start, end } = getCurrentWeekRange()
      const response = await postChat(
        {
          message: buildDigestPrompt(context, start, end),
          conversationHistory: [],
          userContext: {},
          promptType: 'digest',
          contextWindow: context,
        },
        'Failed to generate weekly digest',
      )
      if (!response.trim()) throw new Error('Empty response')
      const next: WeeklyDigest = { generatedAtISO: new Date().toISOString(), ...parseDigestResponse(response), readyToShare: false }
      setWeeklyDigest(next)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const problem = failed && (
    <Problem testId="ai-digest-failed">It did not answer. Check the connection and try again.</Problem>
  )

  if (!digest) {
    return (
      <div data-testid="ai-digest-empty">
        <p className="text-base text-muted-foreground">
          It reads this week's check-ins, journal and step work, as far as you let it see them, and sums up what stands
          out. Bring it to your sponsor, or keep it for yourself.
        </p>
        <ActionButton onClick={() => void make()} busy={busy} className="mt-6" testId="button-ai-make-digest">
          {busy ? 'Reading your week' : 'Sum up this week'}
        </ActionButton>
        {problem}
      </div>
    )
  }

  return (
    <div className="space-y-6" data-testid="ai-digest">
      <p className="font-mono text-[0.6875rem] tracking-[0.06em] text-muted-foreground" data-testid="text-ai-digest-date">
        Written {format(new Date(digest.generatedAtISO), 'EEEE d MMMM')}
      </p>
      <p className="-mt-3 whitespace-pre-wrap text-[0.9375rem] leading-relaxed text-foreground">{digest.summary}</p>
      {digest.themes.length > 0 && <NoteList id="ai-digest-themes" label="What stood out" items={digest.themes} />}
      {digest.insights && digest.insights.length > 0 && (
        <NoteList id="ai-digest-insights" label="What it noticed" items={digest.insights} />
      )}
      {digest.suggestions && digest.suggestions.length > 0 && (
        <NoteList id="ai-digest-next" label="For next week" items={digest.suggestions} />
      )}
      <div>
        <ActionButton onClick={() => void make()} busy={busy} quiet testId="button-ai-make-digest">
          {busy ? 'Reading your week' : 'Write a new one'}
        </ActionButton>
        {problem}
      </div>
    </div>
  )
}
