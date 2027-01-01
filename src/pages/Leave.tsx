// The page behind a private voice link. Its visitor is not the member: it reads no app data, names no one and says
// nothing about what the app is for.
import { useCallback, useEffect, useId, useRef, useState, type ComponentType } from 'react'
import { AudioLines, Check } from 'lucide-react'
import { Recorder } from '@/components/voices/Recorder'
import { PRIMARY, QUIET, microphoneAvailable } from '@/components/voices/shared'
import { prepareAudioFile, type Prepared } from '@/components/voices/audio'
import { TakePlayer } from '@/components/voices/TakePlayer'
import { useBackCloses } from '@/components/voices/useBackCloses'
import type LookScreen from '@/components/avatar/LookScreen'
import { isInAppBrowser } from '@/lib/sponsor-link/format'
import { haptics } from '@/lib/haptics'
import { formatDuration } from '@/lib/voice'
import { sendNote, type SendResult } from '@/lib/voice-link/client'
import type { Look } from '@/store/types'
import { LINK_PAGE_SECONDS, MAX_AUDIO_BYTES, buildLeaveUrl, parseLeaveFragment } from '@/lib/voice-link/format'

const KEPT = 'rc-leave'

/** Takes the key out of the address bar and history, and keeps it for a reload of this tab only. */
function takeLink() {
  const given = window.location.hash
  const fresh = parseLeaveFragment(given)
  if (given) window.history.replaceState(window.history.state, '', window.location.pathname)
  try {
    if (fresh) sessionStorage.setItem(KEPT, `1.${fresh.id}.${fresh.key}`)
    // A damaged link must not quietly fall back to whoever an earlier one was for.
    else if (given) sessionStorage.removeItem(KEPT)
    return fresh ?? parseLeaveFragment(sessionStorage.getItem(KEPT) ?? '')
  } catch {
    return fresh
  }
}

const PROBLEMS: Record<Exclude<SendResult, 'sent' | 'gone'>, string> = {
  offline: 'You’re offline. Your recording is still here, so try again when you’re back.',
  server: 'That didn’t send. Your recording is still here.',
  busy: 'It can’t take any more just now. Your recording is still here, so try again later.',
  full: 'They have five waiting already. Try again once they’ve collected them.',
  'too-big': 'That recording is too big to send. Try a shorter one.',
}

const TITLE = 'text-balance font-serif text-[min(2.75rem,13vw)] font-medium leading-[1.05] tracking-[-0.025em] text-foreground [font-optical-sizing:auto]'

function FileFallback({ busy, sendLabel, onSend, onReady }: { busy: boolean; sendLabel: string; onSend: (recording: Blob, seconds: number) => void; onReady: (ready: boolean) => void }) {
  const [prepared, setPrepared] = useState<Prepared | null>(null)
  const ready = prepared?.ok === true
  const [checking, setChecking] = useState(false)
  // With a file in hand there is one thing to do, so the notice about the microphone steps aside. A file still being
  // checked counts too, so a take recorded earlier can't come back and be sent in place of the file just chosen.
  useEffect(() => onReady(ready || checking), [ready, checking, onReady])
  // Each choice gets a number, so a slow check of an earlier file can never land after a later one.
  const choice = useRef(0)
  const id = useId()
  return (
    <div className="mt-6 flex flex-col gap-3">
      <input
        id={id}
        type="file"
        accept="audio/*,video/mp4,.opus,.ogg,.m4a,.mp3,.aac,.amr,.wav,.3gp,.caf"
        className="peer sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          // A new file replaces the one before straight away, so the old recording can't be sent while this one is checked.
          const mine = ++choice.current
          setPrepared(null)
          if (file.size > MAX_AUDIO_BYTES) {
            setChecking(false)
            setPrepared({ ok: false, problem: PROBLEMS['too-big'] })
            return
          }
          setChecking(true)
          void prepareAudioFile(file).then((result) => {
            if (mine !== choice.current) return
            setPrepared(result)
            setChecking(false)
          })
        }}
        data-testid="input-leave-file"
      />
      <label htmlFor={id} className={`${ready ? `${QUIET} order-last flex items-center justify-center` : PRIMARY} cursor-pointer peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring`}>
        {checking ? 'Checking it…' : ready ? 'Choose another recording' : 'Add a recording from your phone'}
      </label>
      {prepared && !prepared.ok && <p role="alert" className="text-base text-foreground">{prepared.problem}</p>}
      {prepared?.ok && (
        <>
          <p role="status" className="sr-only">Ready, {formatDuration(prepared.seconds)} long.</p>
          <TakePlayer blob={prepared.blob} seconds={prepared.seconds} />
          <button type="button" disabled={busy || checking} onClick={() => onSend(prepared.blob, prepared.seconds)} className={PRIMARY} data-testid="button-send-file">
            {sendLabel}
          </button>
        </>
      )}
    </div>
  )
}

type LookPage = ComponentType<Parameters<typeof LookScreen>[0]>

export default function Leave() {
  const [link] = useState(takeLink)
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'gone'>('idle')
  const [problem, setProblem] = useState('')
  const [round, setRound] = useState(0)
  const [refused, setRefused] = useState(() => !microphoneAvailable())
  const [stay, setStay] = useState(false)
  const [fileReady, setFileReady] = useState(false)
  const [copied, setCopied] = useState('')
  // Fetched while they talk. Without it the voice is sent as it always was: a look is never worth a lost message.
  const [lookPage, setLookPage] = useState<{ Page: LookPage } | null>(null)
  const [look, setLook] = useState<Look>()
  const [take, setTake] = useState<{ recording: Blob; seconds: number } | null>(null)
  const [undressed, setUndressed] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const inApp = isInAppBrowser(navigator.userAgent)

  useEffect(() => {
    document.title = 'Leave a voice message'
    // Another link opened in this same tab only changes the fragment. Start again with that one.
    const reload = () => window.location.reload()
    window.addEventListener('hashchange', reload)
    return () => window.removeEventListener('hashchange', reload)
  }, [])

  useEffect(() => {
    if (state === 'sent' || state === 'gone' || round > 0) heading.current?.focus()
  }, [state, round])

  const fetchLookPage = useCallback((wanted: boolean) => {
    if (wanted) void import('@/components/avatar/LookScreen').then(({ default: Page }) => setLookPage({ Page }), () => {})
  }, [])
  const dressing = lookPage !== null && take !== null && (state === 'idle' || state === 'sending')
  // One step back is their recording, still in hand. While it is on its way there is nothing to go back to.
  const undress = () => {
    setTake(null)
    setProblem('')
    setUndressed((n) => n + 1)
  }
  useBackCloses(dressing, () => {
    if (state === 'sending') return true
    undress()
  })
  // The recording page is in view again by the time this runs, so it can take the focus.
  useEffect(() => {
    if (undressed > 0) heading.current?.focus()
  }, [undressed])

  const send = async (recording: Blob, seconds: number, look?: Look) => {
    if (!link) return
    setState('sending')
    setProblem('')
    const result = await sendNote(link, recording, seconds, look && { ...look })
    if (result === 'sent') {
      haptics.success()
      setState('sent')
    } else if (result === 'gone') {
      setState('gone')
    } else {
      setProblem(PROBLEMS[result])
      setState('idle')
    }
  }
  const unavailable = useCallback(() => setRefused(true), [])
  const fileChosen = useCallback((ready: boolean) => {
    setFileReady(ready)
    fetchLookPage(ready)
  }, [fetchLookPage])
  const sendLabel = state === 'sending' ? 'Sending…' : problem ? 'Try again' : lookPage ? 'Next' : 'Send it'
  const finish = (recording: Blob, seconds: number) => {
    // Try again means send, even if the look page has arrived since.
    if (!lookPage || problem) return void send(recording, seconds)
    heading.current?.closest('main')?.querySelector('audio')?.pause()
    setTake({ recording, seconds })
  }

  return (
    <>
    {dressing && (
      <lookPage.Page
        look={look}
        onLook={setLook}
        onBack={undress}
        onSend={(chosen) => void send(take.recording, take.seconds, chosen)}
        sending={state === 'sending'}
        problem={problem}
      />
    )}
    {/* Hidden, not gone: the recording is in here. */}
    <main className={`mx-auto min-h-dvh w-full max-w-md ${dressing ? 'hidden' : 'flex'} flex-col px-[min(1.5rem,6vw)] pb-[calc(min(2.5rem,6dvh)+env(safe-area-inset-bottom))] pt-[calc(min(3.5rem,8dvh)+env(safe-area-inset-top))] [overflow-wrap:anywhere]`} data-testid="leave-page">
      {!link || state === 'gone' ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <AudioLines aria-hidden="true" className="mb-6 size-9 text-muted-foreground" strokeWidth={1.5} />
          <h1 ref={heading} tabIndex={-1} className={TITLE}>
            {state === 'gone' ? 'This link is off' : 'This link isn’t complete'}
          </h1>
          <p className="mt-3 text-balance text-base text-muted-foreground">
            {state === 'gone' ? 'Your voice message didn’t send.' : 'You need the full link to leave a voice message.'}
          </p>
          <p className="mt-6 max-w-[18rem] border-t border-border pt-5 text-balance text-lg font-medium">Ask the person who sent it for a new one.</p>
        </div>
      ) : state === 'sent' ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center" data-testid="leave-sent">
          <span aria-hidden="true" className="relative mb-16 flex size-[min(6rem,28vw)] items-center justify-center">
            <span className="absolute inset-0 scale-[1.35] rounded-full border border-foreground/15 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-50 motion-safe:duration-700" />
            <span className="absolute inset-0 scale-[1.75] rounded-full border border-foreground/10 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-50 motion-safe:duration-1000" />
            <span className="flex size-full items-center justify-center rounded-full bg-foreground text-background motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-90 motion-safe:duration-300">
              <Check className="h-10 w-10" />
            </span>
          </span>
          <h1 ref={heading} tabIndex={-1} className={TITLE}>Sent</h1>
          <p className="mt-4 max-w-[18rem] text-lg leading-relaxed text-muted-foreground">
            It’s waiting for them. They’ll be able to play it whenever they want to hear you.
          </p>
          <button
            type="button"
            onClick={() => {
              setState('idle')
              setTake(null)
              setRound((n) => n + 1)
            }}
            className={`${QUIET} mt-10`}
            data-testid="button-leave-another"
          >
            Leave another
          </button>
        </div>
      ) : (
        <>
          <h1 ref={heading} tabIndex={-1} className={TITLE}>Leave a voice message</h1>
          <p className="mt-4 text-pretty text-lg leading-relaxed text-foreground">
            Only the person who sent you this link can hear it.
          </p>
          <p className="mt-2 text-pretty text-base text-muted-foreground">You can listen back before you send.</p>

          {inApp && !stay ? (
            <div className="flex flex-1 flex-col justify-end gap-3 pt-8" data-testid="leave-in-app">
              <p className="border-l-2 border-foreground/25 pl-4 text-base text-foreground">
                You’re inside another app, where recording often doesn’t work. Open the link in your phone’s browser.
              </p>
              <button
                type="button"
                className={PRIMARY}
                onClick={() =>
                  void navigator.clipboard.writeText(buildLeaveUrl(window.location.origin, link.id, link.key)).then(
                    () => setCopied('Copied. Paste it into your browser.'),
                    () => setCopied('Couldn’t copy. Use the menu to open this page in your browser.'),
                  )
                }
              >
                Copy the link
              </button>
              <button type="button" className={QUIET} onClick={() => setStay(true)}>
                Carry on here
              </button>
              <p role="status" className="text-center text-sm text-foreground">{copied}</p>
            </div>
          ) : (
            // At the foot of the screen, where the thumb is.
            <div className="flex flex-1 flex-col justify-end pt-8">
              {problem && <p role="alert" className="mb-4 text-center text-base text-foreground" data-testid="leave-problem">{problem}</p>}
              <div className={fileReady ? 'hidden' : undefined}>
                <Recorder
                key={round}
                maxSeconds={LINK_PAGE_SECONDS}
                doneLabel={sendLabel}
                busy={state === 'sending'}
                onDone={finish}
                onUnavailable={unavailable}
                onHolding={fetchLookPage}
                />
              </div>
              {refused && <FileFallback key={`file-${round}`} busy={state === 'sending'} sendLabel={sendLabel} onReady={fileChosen} onSend={finish} />}
            </div>
          )}
        </>
      )}
    </main>
    </>
  )
}
