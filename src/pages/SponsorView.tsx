import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { format } from 'date-fns'
import { NotesReview } from '@/components/sponsor-view/NotesReview'
import { StepWork } from '@/components/sponsor-view/StepWork'
import { answeredCount, itemKey, type SponsorStep } from '@/components/sponsor-view/shared'
import { STEP_SHORT_TITLES, isStepData } from '@/components/steps/types'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { loadAllSteps } from '@/lib/content-loader'
import { downloadBlob } from '@/lib/export'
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
  clearSnapshot,
  loadLastBackupISO,
  loadLink,
  loadNotes,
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
  | { kind: 'no-link' }
  | { kind: 'bad-link' }
  | { kind: 'revoked' }
  | { kind: 'undecryptable' }
  | { kind: 'outdated-page' }
  | { kind: 'unavailable'; reason: 'offline' | 'server' }
  | { kind: 'ready'; snapshot: SnapshotV1; stale: StaleReason | null; olderThanISO?: string }

const REFETCH_GAP_MS = 60_000
const NOTE_SAVE_DELAY_MS = 400
const NO_ANSWERS: ReadonlyMap<string, SnapshotAnswer> = new Map()

function when(iso: string): string {
  return format(new Date(iso), 'd MMM, h:mm a')
}

function staleText(reason: StaleReason, snapshot: SnapshotV1): string {
  const copy = `Showing the copy from ${when(snapshot.publishedAtISO)}.`
  if (reason === 'offline') return `You're offline. ${copy}`
  if (reason === 'server') return `Couldn't check for new answers. ${copy}`
  return `Couldn't read the latest update. ${copy}`
}

function Message({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="space-y-4">
      <p role="status" className="text-base">
        {title}
      </p>
      {children}
    </div>
  )
}

export default function SponsorView() {
  const { toast } = useToast()
  const [view, setView] = useState<SponsorViewState>(() =>
    globalThis.crypto?.subtle ? { kind: 'loading' } : { kind: 'unsupported' },
  )
  const [refreshing, setRefreshing] = useState(false)
  const [storageBlocked, setStorageBlocked] = useState(false)
  const [steps, setSteps] = useState<SponsorStep[]>([])
  const [notes, setNotes] = useState<SponsorNotes>({})
  const [lastBackupISO, setLastBackupISO] = useState<string | undefined>()
  const [tab, setTab] = useState('work')
  const [hintDismissed, setHintDismissed] = useState(false)

  const linkRef = useRef<ParsedLink | undefined>(undefined)
  const lastFetchRef = useRef(0)
  const notesRef = useRef<SponsorNotes>({})
  const notesDirtyRef = useRef(false)
  const noteTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const askedPersistRef = useRef(false)

  const fetchUpdate = useCallback(async (link: ParsedLink) => {
    lastFetchRef.current = Date.now()
    setRefreshing(true)
    const cached = await loadSnapshot().catch(() => undefined)
    const fallback = (reason: StaleReason): SponsorViewState => {
      if (cached) return { kind: 'ready', snapshot: cached, stale: reason }
      return reason === 'undecryptable' ? { kind: 'undecryptable' } : { kind: 'unavailable', reason }
    }
    try {
      const res = await fetch(`/api/sponsor-link?id=${encodeURIComponent(link.id)}`, { cache: 'no-store' })
      if (res.status === 404) {
        // Revoked or replaced. Drop the dead link and its copy. Notes stay.
        await clearLinkAndSnapshot().catch(() => {})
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
      if (!opened?.ok) {
        setView(opened?.reason === 'version' ? { kind: 'outdated-page' } : fallback('undecryptable'))
        return
      }
      // A host could serve an old blob. Keep the newest copy seen and say so.
      const olderThanISO =
        cached && opened.snapshot.publishedAtISO < cached.publishedAtISO ? cached.publishedAtISO : undefined
      if (!olderThanISO) await saveSnapshot(opened.snapshot).catch(() => setStorageBlocked(true))
      setView({ kind: 'ready', snapshot: opened.snapshot, stale: null, olderThanISO })
    } catch {
      setView(fallback(navigator.onLine ? 'server' : 'offline'))
    } finally {
      setRefreshing(false)
    }
  }, [])

  const start = useCallback(
    async (allowInAppBrowser: boolean) => {
      if (!globalThis.crypto?.subtle) return
      const hash = window.location.hash
      const parsed = parseLinkFragment(hash)
      let stored: ParsedLink | undefined
      try {
        stored = await loadLink()
      } catch {
        setStorageBlocked(true)
      }
      if (parsed && !allowInAppBrowser && isInAppBrowser(navigator.userAgent)) {
        setView({ kind: 'in-app-browser' })
        return
      }
      if (parsed) {
        try {
          if (stored && stored.id !== parsed.id) await clearSnapshot()
          await saveLink(parsed)
          // Key leaves the address bar and history only once it is safely stored.
          window.history.replaceState(null, '', window.location.pathname)
        } catch {
          setStorageBlocked(true)
        }
      }
      const link = parsed ?? stored
      if (!link) {
        setView({ kind: hash.length > 1 ? 'bad-link' : 'no-link' })
        return
      }
      linkRef.current = link
      await fetchUpdate(link)
    },
    [fetchUpdate],
  )

  const flushNotes = useCallback(() => {
    clearTimeout(noteTimerRef.current)
    if (!notesDirtyRef.current) return
    notesDirtyRef.current = false
    saveNotes(notesRef.current).catch(() => {
      toast({ title: "Couldn't save that note. Copy it somewhere safe.", variant: 'destructive' })
    })
  }, [toast])

  const replaceNotes = useCallback(
    (next: SponsorNotes, saveNow: boolean) => {
      notesRef.current = next
      notesDirtyRef.current = true
      setNotes(next)
      if (!askedPersistRef.current) {
        askedPersistRef.current = true
        // Lowers the chance the browser evicts the notes. The answer does not matter.
        void navigator.storage?.persist?.().catch(() => {})
      }
      clearTimeout(noteTimerRef.current)
      if (saveNow) flushNotes()
      else noteTimerRef.current = setTimeout(flushNotes, NOTE_SAVE_DELAY_MS)
    },
    [flushNotes],
  )

  const setNote = useCallback(
    (key: string, text: string) => {
      const next = { ...notesRef.current }
      if (text.trim()) next[key] = { text, updatedAtISO: new Date().toISOString() }
      else delete next[key]
      replaceNotes(next, false)
    },
    [replaceNotes],
  )

  useEffect(() => {
    void start(false)
    void loadNotes()
      .then((loaded) => {
        // Notes typed before the load finished win.
        notesRef.current = mergeNotes(loaded, notesRef.current)
        setNotes(notesRef.current)
      })
      .catch(() => setStorageBlocked(true))
    void loadLastBackupISO()
      .then(setLastBackupISO)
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
      if (window.location.hash.length > 1) void start(false)
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') return flushNotes()
      const link = linkRef.current
      if (link && Date.now() - lastFetchRef.current >= REFETCH_GAP_MS) void fetchUpdate(link)
    }
    window.addEventListener('hashchange', onHashChange)
    window.addEventListener('pagehide', flushNotes)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      flushNotes()
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener('pagehide', flushNotes)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [start, fetchUpdate, flushNotes])

  const snapshot = view.kind === 'ready' ? view.snapshot : undefined
  const answers = useMemo(
    () => (snapshot ? new Map(snapshot.answers.map((answer) => [itemKey(answer.stepNumber, answer.questionId), answer])) : NO_ANSWERS),
    [snapshot],
  )

  const retry = () => {
    const link = linkRef.current
    if (link) void fetchUpdate(link)
    else void start(false)
  }

  const backUp = () => {
    const nowISO = new Date().toISOString()
    const backup: NotesBackupV1 = { v: 1, kind: 'sponsor-notes', exportedAtISO: nowISO, notes: notesRef.current }
    downloadBlob(
      new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }),
      `sponsor-notes-${nowISO.slice(0, 10)}.json`,
    )
    setLastBackupISO(nowISO)
    void saveLastBackupISO(nowISO).catch(() => {})
  }

  const restore = async (file: File) => {
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!isNotesBackupV1(parsed)) throw new Error('not a backup')
      replaceNotes(mergeNotes(notesRef.current, parsed.notes), true)
      toast({ title: 'Notes restored' })
    } catch {
      toast({ title: "That file isn't a notes backup.", variant: 'destructive' })
    }
  }

  const stepOne = steps.find((step) => step.number === 1)
  const stepOneDone = Boolean(stepOne && stepOne.questions.length > 0 && answeredCount(stepOne, answers) === stepOne.questions.length)
  const currentStep =
    steps.find((step) => step.questions.length === 0 || answeredCount(step, answers) < step.questions.length)?.number ?? 1

  const notesPanel = (
    <NotesReview
      steps={steps}
      answers={answers}
      notes={notes}
      setNote={setNote}
      defaultStep={stepOneDone ? 1 : currentStep}
      lastBackupISO={lastBackupISO}
      onBackup={backUp}
      onRestore={(file) => void restore(file)}
    />
  )
  const tryAgain = (
    <Button className="min-h-[44px]" disabled={refreshing} onClick={retry}>
      Try again
    </Button>
  )

  const body = (): ReactNode => {
    switch (view.kind) {
      case 'loading':
        return <Message title="Loading…" />
      case 'unsupported':
        return <Message title="This browser can't open the link. Try Safari or Chrome." />
      case 'in-app-browser':
        return (
          <Message title="Open this in your browser. This page was opened inside another app, which can lose your notes. Tap Copy link, then paste it into Safari or Chrome.">
            <div className="flex flex-wrap gap-2">
              <Button
                className="min-h-[44px]"
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href).then(
                    () => toast({ title: 'Link copied' }),
                    () => toast({ title: "Couldn't copy the link", variant: 'destructive' }),
                  )
                }}
              >
                Copy link
              </Button>
              <Button variant="outline" className="min-h-[44px]" onClick={() => void start(true)}>
                Continue here anyway
              </Button>
            </div>
          </Message>
        )
      case 'no-link':
        return (
          <Message title="No step work is linked on this phone. Ask your sponsee to send you their link, or to show you their code so you can scan it with your camera.">
            {notesPanel}
          </Message>
        )
      case 'bad-link':
        return (
          <Message title="That link is incomplete. Ask your sponsee to send it again, or scan their code with your camera. Don't type the address by hand." />
        )
      case 'revoked':
        return (
          <Message title="This link is no longer active. Your sponsee has stopped sharing or made a new link. Ask them to send the new link, or show you the new code. Your notes are still here.">
            {notesPanel}
          </Message>
        )
      case 'undecryptable':
        return (
          <Message title="Couldn't unlock the step work. The saved link doesn't match what the server holds. Ask your sponsee to send the link again, or show you their code.">
            {tryAgain}
            {notesPanel}
          </Message>
        )
      case 'outdated-page':
        return (
          <Message title="This page is out of date. Reload to get the new version.">
            <Button className="min-h-[44px]" onClick={() => window.location.reload()}>
              Reload
            </Button>
          </Message>
        )
      case 'unavailable':
        return (
          <Message
            title={
              view.reason === 'offline'
                ? "You're offline. Connect to the internet, then tap Try again."
                : "The server isn't answering. Try again in a minute."
            }
          >
            {tryAgain}
          </Message>
        )
      case 'ready':
        return (
          <>
            <h1 className="text-2xl font-bold">
              {view.snapshot.memberName ? `${view.snapshot.memberName}'s step work` : 'Step work'}
            </h1>
            {view.stale && (
              <Alert>
                <AlertDescription>{staleText(view.stale, view.snapshot)}</AlertDescription>
              </Alert>
            )}
            {view.olderThanISO && (
              <Alert>
                <AlertDescription>This copy is older than the one you saw on {when(view.olderThanISO)}.</AlertDescription>
              </Alert>
            )}
            {!hintDismissed && !storageBlocked && (
              <Alert>
                <AlertDescription className="space-y-2">
                  <p>Bookmark this page so you can come back. Your notes are saved on this phone only.</p>
                  <Button variant="outline" className="min-h-[44px]" onClick={() => setHintDismissed(true)}>
                    Got it
                  </Button>
                </AlertDescription>
              </Alert>
            )}
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList>
                <TabsTrigger value="work">Step work</TabsTrigger>
                <TabsTrigger value="notes">My notes</TabsTrigger>
              </TabsList>
              <TabsContent value="work">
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
              <TabsContent value="notes">{notesPanel}</TabsContent>
            </Tabs>
          </>
        )
      default: {
        const unhandled: never = view
        return unhandled
      }
    }
  }

  return (
    <main className="max-w-xl mx-auto px-6 py-6 space-y-4">
      {storageBlocked && (
        <Alert variant="destructive">
          <AlertDescription>
            This browser can't save anything, so notes are off. Open the link in a normal tab to take notes.
          </AlertDescription>
        </Alert>
      )}
      {body()}
    </main>
  )
}
