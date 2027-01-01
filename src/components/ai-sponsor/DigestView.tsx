import { useState } from 'react'
import { format } from 'date-fns'
import { useRecoveryStore } from '@/store'
import { postChat } from './api'
import {
  buildDigestPrompt,
  formatContext,
  getCurrentWeekRange,
  isWeeklyDigest,
  parseDigestResponse,
  type ContextWindow,
  type WeeklyDigest,
} from './context'
import { ActionButton, NoteList, Problem, SendPreview } from './parts'

/** "This week": a summary the AI writes from what it can see, kept until the next one replaces it. */
export function DigestView({ context }: { context: ContextWindow }) {
  const storedDigest = useRecoveryStore((s) => s.aiSponsorChat?.weeklyDigest)
  const setWeeklyDigest = useRecoveryStore((s) => s.setWeeklyDigest)
  const timeZone = useRecoveryStore((s) => s.profile?.timezone)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [nothing, setNothing] = useState(false)
  const digest = isWeeklyDigest(storedDigest) ? storedDigest : undefined

  const review = () => {
    setFailed(false)
    const empty = !formatContext(context).trim()
    setNothing(empty)
    if (empty) return
    const { start, end } = getCurrentWeekRange(timeZone)
    setPreview(buildDigestPrompt(context, start, end))
  }

  const make = async (message: string) => {
    setBusy(true)
    setFailed(false)
    try {
      const response = await postChat(message, 'digest')
      if (!response.trim()) throw new Error('Empty response')
      const next: WeeklyDigest = { generatedAtISO: new Date().toISOString(), ...parseDigestResponse(response), readyToShare: false }
      setWeeklyDigest(next)
      setPreview(null)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const problem = failed && (
    <Problem testId="ai-digest-failed">It did not answer. Check the connection and try again.</Problem>
  )

  if (preview !== null) {
    return (
      <div>
        <SendPreview text={preview} busy={busy} onSend={() => void make(preview)} onCancel={() => setPreview(null)} />
        {problem}
      </div>
    )
  }

  const empty = nothing && (
    <Problem testId="ai-digest-nothing">There is nothing to sum up with what is switched on. Nothing was sent.</Problem>
  )

  if (!digest) {
    return (
      <div data-testid="ai-digest-empty">
        <p className="text-base text-muted-foreground">
          It can sum up your recent check-ins, journal and step work. Entries may be older than this week. You see the
          exact text before anything is sent.
        </p>
        <ActionButton onClick={review} className="mt-6" testId="button-ai-make-digest">
          Sum up this week
        </ActionButton>
        {empty}
      </div>
    )
  }

  return (
    <div className="space-y-6" data-testid="ai-digest">
      <p className="text-[0.8125rem] text-muted-foreground" data-testid="text-ai-digest-date">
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
        <ActionButton onClick={review} quiet testId="button-ai-make-digest">
          Write a new one
        </ActionButton>
        {empty}
      </div>
    </div>
  )
}
