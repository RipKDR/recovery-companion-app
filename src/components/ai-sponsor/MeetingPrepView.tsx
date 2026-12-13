import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { postChat } from './api'
import { buildMeetingPrepPrompt, parseMeetingPrepResponse, type ContextWindow } from './context'
import { ActionButton, Problem } from './parts'

// The draft outlives the sheet closing (on this phone only, for this session), so a half-written share is not lost.
const DRAFT_KEY = 'ai-share-draft'

function readDraft(): string {
  try {
    return sessionStorage.getItem(DRAFT_KEY) ?? ''
  } catch {
    return ''
  }
}

function writeDraft(text: string) {
  try {
    if (text) sessionStorage.setItem(DRAFT_KEY, text)
    else sessionStorage.removeItem(DRAFT_KEY)
  } catch {
    // Storage full or blocked: the draft still lives in the box while the sheet is open.
  }
}

/** "Prepare a share": the member writes what they want to say, the AI offers a few clearer ways to say it. */
export function MeetingPrepView({ context }: { context: ContextWindow }) {
  const [share, setShare] = useState(readDraft)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [copied, setCopied] = useState<number | null>(null)

  const ask = async () => {
    if (!share.trim()) return
    setBusy(true)
    setFailed(false)
    try {
      const response = await postChat(
        {
          message: buildMeetingPrepPrompt(share, context),
          conversationHistory: [],
          userContext: {},
          promptType: 'meeting-prep',
          contextWindow: context,
        },
        'Failed to generate suggestions',
      )
      const next = parseMeetingPrepResponse(response)
      if (next.length === 0) throw new Error('Empty response')
      setSuggestions(next)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const copy = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(index)
      setTimeout(() => setCopied((current) => (current === index ? null : current)), 2000)
    } catch {
      setCopied(null)
    }
  }

  return (
    <div data-testid="ai-meeting-prep">
      <label htmlFor="ai-share" className="block text-[0.9375rem] font-semibold text-foreground">
        What do you want to say?
      </label>
      <p className="mt-0.5 text-sm text-muted-foreground">Rough is fine. Nothing is sent until you ask for help with it.</p>
      <textarea
        id="ai-share"
        value={share}
        onChange={(event) => {
          setShare(event.target.value)
          writeDraft(event.target.value)
        }}
        rows={5}
        className="mt-3 w-full resize-none rounded-2xl border border-border/80 bg-transparent px-4 py-3 text-[0.9375rem] leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:border-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        placeholder="What happened, how it felt, what you want the room to hear"
        data-testid="input-ai-share"
      />
      <ActionButton
        onClick={() => void ask()}
        busy={busy}
        disabled={!share.trim()}
        className="mt-4"
        testId="button-ai-share-suggestions"
      >
        {busy ? 'Finding words' : 'Help me say it'}
      </ActionButton>
      {failed && <Problem testId="ai-share-failed">It did not answer. What you wrote is still here, so try again.</Problem>}

      {suggestions.length > 0 && (
        <section aria-labelledby="ai-share-ways" className="mt-7 border-t border-border/80 pt-4">
          <h3 id="ai-share-ways" className="font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Ways to say it
          </h3>
          <ol className="mt-2 divide-y divide-border/60">
            {suggestions.map((suggestion, index) => (
              <li key={index} className="py-3" data-testid={`ai-share-suggestion-${index}`}>
                <p className="text-[0.9375rem] leading-relaxed text-foreground">{suggestion}</p>
                <button
                  type="button"
                  onClick={() => void copy(suggestion, index)}
                  className="-ml-3 mt-1 flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-testid={`button-ai-share-copy-${index}`}
                >
                  {copied === index ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
                  {copied === index ? 'Copied' : 'Copy'}
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
