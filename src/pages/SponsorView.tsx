import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { format } from 'date-fns'
import { NotesReview, OlderNotes, type RestoreResult } from '@/components/sponsor-view/NotesReview'
import { StepWork } from '@/components/sponsor-view/StepWork'
import {
  LABEL,
  PRIMARY,
  QUIET,
  TEXT_LINK,
  answeredCount,
  answerMapKey,
  type SponsorStep,
} from '@/components/sponsor-view/shared'
import { STEP_SHORT_TITLES, isStepData } from '@/components/steps/types'
import { PAGE_TITLE } from '@/components/ui/page-title'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { API_BASE } from '@/lib/api-base'
import { loadAllSteps } from '@/lib/content-loader'
import { decryptData, downloadBlob, encryptData } from '@/lib/export'
import { open } from '@/lib/sponsor-link/crypto'
import {
  base64UrlToBytes,
  isInAppBrowser,
  isNotesBackupV1,
  mergeNotes,
  parseLinkFragment,
  type NotesBackupV1,
  type ParsedLink,
  type SnapshotAnswer,
  type SnapshotV1,
  type SponsorNotes,
} from '@/lib/sponsor-link/format'
import {
  clearLinkAndSnapshot,
  loadLastBackupISO,
  loadLegacyNotes,
  loadLink,
  loadNotes,
  loadRevokedId,
  loadSnapshot,
  saveLastBackupISO,
  saveLink,
  saveNotes,
  saveSnapshot,
} from '@/lib/sponsor-link/sponsor-storage'

type StaleReason = 'offline' | 'server' | 'undecryptable'

type SponsorViewState =
  | { kind: 'loading' }
  | { kind: 'unsupported' }
  | { kind: 'in-app-browser' }
  | { kind: 'no-link'; hasNotes: boolean }
  | { kind: 'bad-link' }
  | { kind: 'revoked' }
  | { kind: 'undecryptable' }
  | { kind: 'outdated-page' }
  | { kind: 'unavailable'; reason: 'offline' | 'server' }
  | { kind: 'ready'; snapshot: SnapshotV1; stale: StaleReason | null; olderThanISO?: string }

const REFETCH_GAP_MS = 60_000
const NO_ANSWERS: ReadonlyMap<string, SnapshotAnswer> = new Map()

const TAB_TRIGGER =
  'min-h-11 min-w-0 whitespace-normal rounded-full px-[min(1rem,3vw)] text-[0.9375rem] font-semibold text-muted-foreground transition-colors duration-200 data-[state=active]:bg-foreground data-[state=active]:text-background data-[state=active]:shadow-none'

function when(iso: string): string {
  return format(new Date(iso), 'd MMM, h:mm a')
}

function staleText(reason: StaleReason, snapshot: SnapshotV1): string {
  const copy = `Showing the copy from ${when(snapshot.publishedAtISO)}.`
  if (reason === 'offline') return `You're offline. ${copy}`
  if (reason === 'server') return `Couldn't check for new answers. ${copy}`
  return `Couldn't read the latest update. ${copy}`
}

/** A line of news about the page itself, set off by a rule rather than a box. */
function Notice({
  tone = 'plain',
  children,
  testId,
}: {
  tone?: 'plain' | 'urgent'
  children: ReactNode
  testId?: string
}) {
  return (
    <div
      role={tone === 'urgent' ? 'alert' : undefined}
      data-testid={testId}
      className={
        tone === 'urgent'
          ? 'border-l-2 border-destructive pl-4 text-[0.9375rem] font-medium leading-snug text-foreground'
          : 'border-l-2 border-foreground/25 pl-4 text-[0.9375rem] leading-snug text-foreground'
      }
    >
      {children}
    </div>
  )
}

/** Every state but the step work itself: what happened, what to do, and the sponsor's notes when they matter. */
function Message({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <section className="space-y-6" data-testid="sponsor-message">
      <div className="space-y-3">
        <h1 className={PAGE_TITLE}>{title}</h1>
        <p className="max-w-prose text-pretty text-base leading-relaxed text-muted-foreground">{body}</p>
      </div>
      {children}
    </section>
  )
}

function SavedNotes({ children }: { children: ReactNode }) {
  return (
    <section aria-label="Your notes" className="border-t border-border/80 pt-6">
      <h2 className={LABEL}>Your notes</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

export default function SponsorView() {
  const [view, setView] = useState<SponsorViewState>(() =>
    globalThis.crypto?.subtle ? { kind: 'loading' } : { kind: 'unsupported' },
  )
  const [refreshing, setRefreshing] = useState(false)
  const [storageBlocked, setStorageBlocked] = useState(false)
  const [noteSaveFailed, setNoteSaveFailed] = useState(false)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [steps, setSteps] = useState<SponsorStep[]>([])
  const [notes, setNotes] = useState<SponsorNotes>({})
  const [lastBackupISO, setLastBackupISO] = useState<string | undefined>()
  const [legacyNotes, setLegacyNotes] = useState<SponsorNotes>({})
  const [tab, setTab] = useState('work')
  const [hintDismissed, setHintDismissed] = useState(false)

  const linkRef = useRef<ParsedLink | undefined>(undefined)
  const lastFetchRef = useRef(0)
  /** Counts link openings, and fetches. Work that finishes after a newer one started is dropped. */
  const sessionRef = useRef(0)
  const fetchRef = useRef(0)
  /** The link the notes in memory belong to. Unset until they have loaded, so nothing is saved under the wrong one. */
  const notesIdRef = useRef<string | undefined>(undefined)
  const notesRef = useRef<SponsorNotes>({})
  const askedPersistRef = useRef(false)

  const fetchUpdate = useCallback(async (link: ParsedLink) => {
    const request = ++fetchRef.current
    const superseded = () => request !== fetchRef.current
    lastFetchRef.current = Date.now()
    setRefreshing(true)
    const cached = await loadSnapshot(link.id).catch(() => undefined)
    const fallback = (reason: StaleReason): SponsorViewState => {
      if (cached) return { kind: 'ready', snapshot: cached, stale: reason }
      return reason === 'undecryptable' ? { kind: 'undecryptable' } : { kind: 'unavailable', reason }
    }
    try {
      if (superseded()) return
      const res = await fetch(`${API_BASE}/api/sponsor-link?id=${encodeURIComponent(link.id)}`, {
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer',
      })
      if (superseded()) return
      if (res.status === 404) {
        // Revoked or replaced. Drop the dead key and its copy. Notes stay.
        await clearLinkAndSnapshot(link.id).catch(() => {})
        if (superseded()) return
        linkRef.current = undefined
        setView({ kind: 'revoked' })
        return
      }
      if (!res.ok) {
        setView(fallback('server'))
        return
      }
      const key = base64UrlToBytes(link.key)
      const opened = key ? await open(key, link.id, new Uint8Array(await res.arrayBuffer())) : null
      if (superseded()) return
      if (!opened?.ok) {
        setView(opened?.reason === 'version' ? { kind: 'outdated-page' } : fallback('undecryptable'))
        return
      }
      // A host could serve an old blob. Keep the newest copy seen and say so.
      const olderThanISO =
        cached && opened.snapshot.publishedAtISO < cached.publishedAtISO ? cached.publishedAtISO : undefined
      if (!olderThanISO) await saveSnapshot(link.id, opened.snapshot).catch(() => setStorageBlocked(true))
      if (superseded()) return
      setView({ kind: 'ready', snapshot: opened.snapshot, stale: null, olderThanISO })
    } catch {
      if (!superseded()) setView(fallback(navigator.onLine ? 'server' : 'offline'))
    } finally {
      if (!superseded()) setRefreshing(false)
    }
  }, [])

  const openNotes = useCallback(async (id: string, session: number) => {
    try {
      const [loaded, backupISO] = await Promise.all([loadNotes(id), loadLastBackupISO(id).catch(() => undefined)])
      if (session !== sessionRef.current) return
      notesIdRef.current = id
      notesRef.current = loaded
      setNotes(loaded)
      setLastBackupISO(backupISO)
    } catch {
      setStorageBlocked(true)
    }
  }, [])

  const start = useCallback(
    async (allowInAppBrowser: boolean) => {
      if (!globalThis.crypto?.subtle) return
      const session = ++sessionRef.current
      const superseded = () => session !== sessionRef.current
      fetchRef.current++
      const hash = window.location.hash
      const parsed = parseLinkFragment(hash)
      let stored: ParsedLink | undefined
      try {
        stored = await loadLink()
      } catch {
        setStorageBlocked(true)
      }
      if (superseded()) return
      // A broken link never falls back to the saved one: it may have been meant for someone else's.
      if (!parsed && hash.length > 1) {
        setView({ kind: 'bad-link' })
        return
      }
      if (parsed && !allowInAppBrowser && isInAppBrowser(navigator.userAgent)) {
        setView({ kind: 'in-app-browser' })
        return
      }
      if (parsed) {
        try {
          await saveLink(parsed)
          if (superseded()) return
          // Key leaves the address bar and history only once it is safely stored.
          window.history.replaceState(null, '', window.location.pathname)
        } catch {
          setStorageBlocked(true)
        }
      }
      const link = parsed ?? stored
      const notesId = link?.id ?? (await loadRevokedId().catch(() => undefined))
      if (notesId) await openNotes(notesId, session)
      if (superseded()) return
      if (!link) {
        setView({ kind: 'no-link', hasNotes: Boolean(notesId) })
        return
      }
      linkRef.current = link
      await fetchUpdate(link)
    },
    [fetchUpdate, openNotes],
  )

  /** Takes everything of the old link's off the screen. Its notes were saved as they were typed. */
  const reset = useCallback(() => {
    linkRef.current = undefined
    notesIdRef.current = undefined
    notesRef.current = {}
    setNotes({})
    setLastBackupISO(undefined)
    setNoteSaveFailed(false)
    setRefreshing(false)
    setTab('work')
    setView({ kind: 'loading' })
  }, [])

  /** Saved on every change: a browser drops a save that only starts as the page is reloaded or left. */
  const replaceNotes = useCallback((next: SponsorNotes) => {
    notesRef.current = next
    setNotes(next)
    if (!askedPersistRef.current) {
      askedPersistRef.current = true
      // Lowers the chance the browser evicts the notes. The answer does not matter.
      void navigator.storage?.persist?.().catch(() => {})
    }
    const id = notesIdRef.current
    if (!id) return
    saveNotes(id, next).then(
      () => setNoteSaveFailed(false),
      () => setNoteSaveFailed(true),
    )
  }, [])

  useEffect(() => {
    // start awaits storage before updating; the activation slice sets no state synchronously.
    // eslint-disable-next-line react/set-state-in-effect
    void start(false)
    void loadLegacyNotes()
      .then(setLegacyNotes)
      .catch(() => {})
    void loadAllSteps().then((loaded) => {
      setSteps(
        Array.from({ length: 12 }, (_, index) => {
          const number = index + 1
          const data = loaded.get(number)
          const title = STEP_SHORT_TITLES[number] ?? ''
          return isStepData(data) ? { number, title, questions: data.questions } : { number, title, questions: [] }
        }),
      )
    })

    const onHashChange = () => {
      if (window.location.hash.length <= 1) return
      reset()
      void start(false)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') return
      const link = linkRef.current
      if (link && Date.now() - lastFetchRef.current >= REFETCH_GAP_MS) void fetchUpdate(link)
    }
    window.addEventListener('hashchange', onHashChange)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('hashchange', onHashChange)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [start, reset, fetchUpdate])

  const snapshot = view.kind === 'ready' ? view.snapshot : undefined
  const answers = useMemo(
    () =>
      snapshot
        ? new Map(snapshot.answers.map((answer) => [answerMapKey(answer), answer]))
        : NO_ANSWERS,
    [snapshot],
  )

  const setNote = useCallback(
    (key: string, text: string) => {
      const next = { ...notesRef.current }
      // A later send may omit this round. Keep its question with the private note, never the member's answer.
      const questionText = next[key]?.questionText ?? answers.get(key)?.questionText
      if (text.trim()) next[key] = { text, updatedAtISO: new Date().toISOString(), ...(questionText ? { questionText } : {}) }
      else delete next[key]
      replaceNotes(next)
    },
    [answers, replaceNotes],
  )

  const retry = () => {
    const link = linkRef.current
    if (link) void fetchUpdate(link)
    else void start(false)
  }

  /** Resolves with the file's date, or undefined if another link was opened before it could be saved. */
  const saveNotesFile = async (source: SponsorNotes, passphrase: string): Promise<string | undefined> => {
    const session = sessionRef.current
    const nowISO = new Date().toISOString()
    const backup: NotesBackupV1 = { v: 1, kind: 'sponsor-notes', exportedAtISO: nowISO, notes: source }
    const encrypted = await encryptData(JSON.stringify(backup), passphrase)
    if (session !== sessionRef.current) return undefined
    await downloadBlob(
      new Blob([encrypted], { type: 'application/octet-stream' }),
      `sponsor-notes-${new Date(nowISO).toLocaleDateString('en-CA')}.enc`,
    )
    return session === sessionRef.current ? nowISO : undefined
  }

  const backUp = async (passphrase: string) => {
    const id = notesIdRef.current
    const nowISO = await saveNotesFile(notesRef.current, passphrase)
    if (!nowISO) return
    setLastBackupISO(nowISO)
    if (id) void saveLastBackupISO(id, nowISO).catch(() => {})
  }

  const restore = async (file: File, passphrase: string, allowPlain: boolean): Promise<RestoreResult> => {
    const session = sessionRef.current
    try {
      const text = await file.text()
      let parsed: unknown = JSON.parse(text)
      if (isNotesBackupV1(parsed)) {
        if (!allowPlain) return 'plain'
      } else {
        if (!passphrase) return 'locked'
        try {
          parsed = JSON.parse(await decryptData(text, passphrase))
        } catch {
          return 'locked'
        }
        if (!isNotesBackupV1(parsed)) return 'invalid'
      }
      // Never merge a file into a link that was opened after it was chosen.
      if (session !== sessionRef.current) return 'invalid'
      replaceNotes(mergeNotes(notesRef.current, parsed.notes))
      return 'restored'
    } catch {
      return 'invalid'
    }
  }

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(
      () => setCopyState('copied'),
      () => setCopyState('failed'),
    )
  }

  const stepOne = steps.find((step) => step.number === 1)
  const stepOneDone = Boolean(
    stepOne && stepOne.questions.length > 0 && answeredCount(stepOne, answers) === stepOne.questions.length,
  )
  const currentStep =
    steps.find((step) => step.questions.length === 0 || answeredCount(step, answers) < step.questions.length)?.number ??
    1

  const olderNotes = Object.keys(legacyNotes).length > 0 && (
    <OlderNotes onSave={async (passphrase) => void (await saveNotesFile(legacyNotes, passphrase))} />
  )
  const notesPanel = (
    <div className="space-y-6">
      <NotesReview
        steps={steps}
        answers={answers}
        notes={notes}
        setNote={setNote}
        defaultStep={stepOneDone ? 1 : currentStep}
        lastBackupISO={lastBackupISO}
        onBackup={backUp}
        onRestore={restore}
        answersShown={Boolean(snapshot)}
      />
      {olderNotes}
    </div>
  )
  const tryAgain = (
    <button type="button" className={PRIMARY} disabled={refreshing} onClick={retry} data-testid="button-sponsor-retry">
      {refreshing ? 'Trying…' : 'Try again'}
    </button>
  )

  const body = (): ReactNode => {
    switch (view.kind) {
      case 'loading':
        return (
          <div role="status" className="space-y-3" data-testid="sponsor-loading">
            <p className={PAGE_TITLE}>Opening the step work</p>
            <p className="text-base text-muted-foreground">Unlocking it on this phone.</p>
          </div>
        )
      case 'unsupported':
        return <Message title="This browser can't open the link" body="Try Safari or Chrome." />
      case 'in-app-browser':
        return (
          <Message
            title="Open this in your browser"
            body="This page was opened inside another app, which can lose your notes. Copy the link, then paste it into Safari or Chrome."
          >
            <div className="space-y-2">
              <button type="button" className={PRIMARY} onClick={copyLink} data-testid="button-sponsor-copy-link">
                Copy link
              </button>
              <button
                type="button"
                className={QUIET}
                onClick={() => void start(true)}
                data-testid="button-sponsor-continue-here"
              >
                Continue here anyway
              </button>
            </div>
            <p className="min-h-5 text-sm text-muted-foreground" role="status" data-testid="text-sponsor-copy-link">
              {copyState === 'copied' && 'Link copied. Paste it into Safari or Chrome.'}
              {copyState === 'failed' && "Couldn't copy the link. Press and hold the address bar to copy it."}
            </p>
          </Message>
        )
      case 'no-link':
        return (
          <Message
            title="No step work linked yet"
            body="Ask your sponsee for their link or code."
          >
            <dl className="divide-y divide-border border-y border-border text-pretty">
              <div className="py-4">
                <dt className="font-semibold">By message</dt>
                <dd className="mt-1 text-muted-foreground">Open the full link they send you in your phone’s browser.</dd>
              </div>
              <div className="py-4">
                <dt className="font-semibold">In person</dt>
                <dd className="mt-1 text-muted-foreground">Scan the code on their screen with your phone’s camera.</dd>
              </div>
            </dl>
            <p className="text-pretty text-[0.9375rem]">Keep the link private. Anyone with it can read the answers they share.</p>
            {view.hasNotes ? <SavedNotes>{notesPanel}</SavedNotes> : olderNotes}
          </Message>
        )
      case 'bad-link':
        return (
          <Message
            title="That link is incomplete"
            body="Typing the address by hand rarely works."
          >
            <p className="border-t border-border pt-4 text-pretty font-medium">Ask your sponsee to send it again, or scan their code with your camera.</p>
          </Message>
        )
      case 'revoked':
        return (
          <Message
            title="This link has stopped working"
            body="Your sponsee has stopped sharing or made a new link. Ask them to send the new one, or show you the new code."
          >
            <Notice>Your notes are still here: back them up, then restore them under the new link.</Notice>
            <SavedNotes>{notesPanel}</SavedNotes>
          </Message>
        )
      case 'undecryptable':
        return (
          <Message
            title="Couldn't unlock the step work"
            body="The saved link doesn't match what the server holds. Ask your sponsee to send the link again, or show you their code."
          >
            {tryAgain}
            <SavedNotes>{notesPanel}</SavedNotes>
          </Message>
        )
      case 'outdated-page':
        return (
          <Message title="This page is out of date" body="Reload to get the new version.">
            <button
              type="button"
              className={PRIMARY}
              onClick={() => window.location.reload()}
              data-testid="button-sponsor-reload"
            >
              Reload
            </button>
          </Message>
        )
      case 'unavailable':
        return view.reason === 'offline' ? (
          <Message title="You're offline" body="Connect to the internet, then try again.">
            {tryAgain}
          </Message>
        ) : (
          <Message title="The server isn't answering" body="Try again in a minute.">
            {tryAgain}
          </Message>
        )
      case 'ready':
        return (
          <div className="space-y-6">
            <h1 className={PAGE_TITLE} data-testid="text-sponsor-title">
              {view.snapshot.memberName ? `${view.snapshot.memberName}'s step work` : 'Step work'}
            </h1>
            {view.stale && <Notice testId="text-sponsor-stale">{staleText(view.stale, view.snapshot)}</Notice>}
            {view.olderThanISO && (
              <Notice>This copy is older than the one you saw on {when(view.olderThanISO)}.</Notice>
            )}
            {!hintDismissed && !storageBlocked && (
              <Notice testId="sponsor-bookmark-hint">
                <p>Bookmark this page so you can come back. Your notes are saved on this phone only.</p>
                <button
                  type="button"
                  className={TEXT_LINK}
                  onClick={() => setHintDismissed(true)}
                  data-testid="button-sponsor-hint-dismiss"
                >
                  Got it
                </button>
              </Notice>
            )}
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="grid h-auto w-full grid-cols-2 rounded-full bg-foreground/[0.06] p-1">
                <TabsTrigger value="work" className={TAB_TRIGGER} data-testid="tab-sponsor-work">
                  Step work
                </TabsTrigger>
                <TabsTrigger value="notes" className={TAB_TRIGGER} data-testid="tab-sponsor-notes">
                  My notes
                </TabsTrigger>
              </TabsList>
              <TabsContent value="work" className="mt-8">
                <StepWork
                  snapshot={view.snapshot}
                  steps={steps}
                  answers={answers}
                  notes={notes}
                  setNote={setNote}
                  refreshing={refreshing}
                  onRefresh={retry}
                  onOpenNotes={() => setTab('notes')}
                />
              </TabsContent>
              <TabsContent value="notes" className="mt-8">
                {notesPanel}
              </TabsContent>
            </Tabs>
          </div>
        )
      default: {
        const unhandled: never = view
        return unhandled
      }
    }
  }

  return (
    <main
      className="mx-auto w-full max-w-xl space-y-5 px-[min(1.5rem,6vw)] pb-[calc(3rem+env(safe-area-inset-bottom))] pt-[calc(2rem+env(safe-area-inset-top))] [overflow-wrap:anywhere]"
      data-testid="sponsor-view"
    >
      <p className={LABEL}>Sponsor view</p>
      {storageBlocked && (
        <Notice tone="urgent" testId="text-sponsor-storage-blocked">
          This browser can't save anything, so notes are off. Open the link in a normal tab to take notes.
        </Notice>
      )}
      {noteSaveFailed && (
        <Notice tone="urgent" testId="text-sponsor-note-save-failed">
          Couldn't save your last note on this phone. Copy it somewhere safe.
        </Notice>
      )}
      {body()}
    </main>
  )
}
