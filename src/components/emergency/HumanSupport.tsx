import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import { MessageCircle, Phone } from 'lucide-react'
import { Link } from 'wouter'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { canReach } from '@/components/home/one-to-call'
import { dial, firstName, smsHref } from '@/lib/phone'
import { useRecoveryStore, useStorageStatus } from '@/store'
import { danger, firstWords, lines, nextPerson } from './support-lines'

const action = 'flex min-h-[52px] items-center justify-between gap-3 rounded-2xl bg-card border border-border px-4 py-3 text-foreground focus-visible:outline-2 focus-visible:outline-ring'

export function SavedPeople({ quick = false }: { quick?: boolean }) {
  const contacts = useRecoveryStore((s) => s.fellowshipContacts)
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const preferred = useRecoveryStore((s) => s.settings.talkContactId)
  const [revealed, setRevealed] = useState(false)
  const people = Object.values(contacts || {}).filter(canReach)
    .filter((person) => person.id === preferred || person.isEmergencyContact || person.relationshipType === 'sponsor')
    .sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred))
  const unique = people.filter((person, i) => people.findIndex((p) => dial(p.phone) === dial(person.phone)) === i).slice(0, 2)

  if (quick && (discreet || !unique.length)) return <>No answer? Try another number.</>
  if (discreet && !revealed && unique.length) {
    return <button type="button" className={`${action} w-full`} onClick={() => setRevealed(true)}>Show saved numbers</button>
  }
  return unique.map(({ id, name, phone }) => {
    const who = firstName(name) || 'a saved contact'
    const call = (
      <a key={id} className={quick ? undefined : `${action} min-w-0 flex-1 font-semibold`} href={`tel:${dial(phone)}`}>
        <span>Call {who}</span>
        {!quick && <Phone aria-hidden="true" size={20} className="shrink-0" />}
      </a>
    )
    if (quick) return call
    return (
      <div key={id} className="flex gap-2" data-testid="talk-contact">
        {call}
        <a href={smsHref(phone)} className={`${action} justify-center`} aria-label={`Text ${who}`}>
          <MessageCircle size={19} aria-hidden="true" />
          Text
        </a>
      </div>
    )
  })
}

function Options({ close }: { close?: () => void }) {
  const contacts = useRecoveryStore((s) => s.fellowshipContacts)
  const onboarded = useRecoveryStore((s) => s.onboardingComplete)
  const { discreetMode, talkWords } = useRecoveryStore((s) => s.settings)
  // Freeze region ordering at open. A profile read arriving later must not move a number under a finger.
  const [talkRegion] = useState(() => useRecoveryStore.getState().settings.talkRegion)
  const words = !discreetMode && typeof talkWords === 'string' ? talkWords.trim() : ''
  const preferred = (label: string) => Number(!discreetMode && !!talkRegion && label.startsWith(`${talkRegion} · `))
  const ordered = [...lines].sort(([a], [b]) => preferred(b) - preferred(a))
  return (
    <div className="space-y-3 [overflow-wrap:anywhere]">
      <h2 className="pt-1 font-semibold">Call where you are now</h2>
      {ordered.map(([label, number]) => (
        <a key={number} className={`${action} flex-col !items-start !gap-1`} href={`tel:${number.replaceAll(' ', '')}`}>
          <span>{label}</span>
          <strong className="tabular-nums">{number}</strong>
        </a>
      ))}
      <SavedPeople />
      {words && <blockquote data-testid="talk-cue" className="whitespace-pre-line py-1 font-serif text-xl leading-snug">{words}</blockquote>}
      <p>{nextPerson}</p>
      {onboarded && (
        <div className="flex flex-wrap gap-2">
          {Object.keys(contacts || {}).length > 0 && <Link onClick={close} className={action} href="/contacts">Other contacts</Link>}
          <Link onClick={close} className={action} href="/meetings">Find a meeting</Link>
        </div>
      )}
      {!words && <p>Not sure what to say? <span className="block font-serif text-xl">{firstWords}</span></p>}
      <p>Calls and texts may appear in your phone history. No signal? Ask someone nearby to help you make a call.</p>
      <p>Independent of NA and the services listed.</p>
    </div>
  )
}

const SupportDialog = createContext<{ open: () => void }>({ open: () => {} })

/** One owner above navigation, landing and retry so profile changes cannot unmount an open support dialog. */
export function HumanSupportProvider({ children }: { children: ReactNode }) {
  const unreadable = useStorageStatus((status) => status === 'unreadable')
  const returnFocus = useRef<HTMLElement | null>(null)
  const [open, setOpen] = useState(() => {
    try {
      if (sessionStorage.getItem('support-resume-once') !== '1') return false
      sessionStorage.removeItem('support-resume-once')
      return true
    } catch { return false }
  })
  return (
    <SupportDialog.Provider value={{ open: () => {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
      setOpen(true)
    } }}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent id="support-dialog"
        onCloseAutoFocus={(event) => {
          const target = returnFocus.current && returnFocus.current.isConnected
            ? returnFocus.current
            : [...document.querySelectorAll<HTMLElement>('[aria-controls="support-dialog"]')].find((el) => el.getClientRects().length > 0)
          if (!target) return
          event.preventDefault()
          target.focus({ preventScroll: true })
        }}
        className="max-h-[90dvh] w-[94vw] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-3xl p-4 text-foreground [&>button]:right-2 [&>button]:top-2 [&>button]:grid [&>button]:size-12 [&>button]:place-items-center"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          document.querySelector<HTMLElement>('[data-talk-heading]')?.focus()
        }}
      >
        <DialogTitle data-talk-heading tabIndex={-1} className="pr-12 font-serif text-3xl leading-tight">Talk to someone</DialogTitle>
        <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain p-1">
          <DialogDescription className="text-base text-foreground">{danger}</DialogDescription>
          <Options close={() => setOpen(false)} />
          {unreadable && (
            <button
              type="button"
              className="mt-3 flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-5 font-semibold text-background focus-visible:outline-2 focus-visible:outline-ring"
              onClick={() => {
                try { sessionStorage.setItem('support-resume-once', '1') } catch { /* ordinary reload still retries */ }
                window.location.reload()
              }}
              data-testid="support-retry-read"
            >
              Try again
            </button>
          )}
        </div>
      </DialogContent>
      </Dialog>
    </SupportDialog.Provider>
  )
}

export function HumanSupport({ compact = false, strong = false, testId = 'nav-emergency' }: { compact?: boolean; strong?: boolean; testId?: string }) {
  const support = useContext(SupportDialog)
  return (
    <button
      type="button"
      onClick={support.open}
      data-testid={testId}
      aria-label="Talk to someone"
      aria-controls="support-dialog"
      aria-haspopup="dialog"
      className={`flex min-h-[52px] min-w-[44px] items-center justify-center font-semibold focus-visible:outline-2 focus-visible:outline-ring ${compact ? 'flex-1 flex-col gap-1 rounded-xl border border-foreground bg-card text-foreground text-[clamp(12px,min(0.75rem,3.7vw),16px)]' : strong ? 'w-full gap-2 rounded-full bg-foreground px-5 text-background focus-visible:outline-offset-2' : 'gap-2 rounded-full border border-border bg-card px-5 text-foreground'}`}
    >
      <Phone size={20} aria-hidden="true" />
      {compact ? 'Talk' : 'Talk to someone'}
    </button>
  )
}

/** Existing bookmarks work even before setup. */
export function SupportPage() {
  return (
    <main className="mx-auto max-w-md space-y-4 px-4 pb-12 pt-[calc(1rem+env(safe-area-inset-top))]">
      <h1 className="font-serif text-3xl">Talk to someone</h1>
      <p>{danger}</p>
      <Options />
      <Link className={action} href="/">Back to the app</Link>
    </main>
  )
}