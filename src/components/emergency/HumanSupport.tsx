import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, Phone } from 'lucide-react'
import { Link } from 'wouter'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { callName, toCall } from '@/lib/people'
import { dial } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import { Talk } from './Talk'

/** The first two people, beside Close on the page that works before the app has loaded. */
export function FirstPeople() {
  const contacts = useRecoveryStore((s) => s.fellowshipContacts)
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const firstId = useRecoveryStore((s) => s.settings.talkContactId)
  const people = toCall(contacts, firstId)
  if (discreet || !people.length) return <>No answer? Try another number.</>
  return people.slice(0, 2).map((person) => (
    <a key={person.id} href={`tel:${dial(person.phone)}`}>
      <span>Call {callName(person, people)}</span>
    </a>
  ))
}

const SupportDialog = createContext<{ open: () => void }>({ open: () => {} })

function tryAgain() {
  try { sessionStorage.setItem('support-resume-once', '1') } catch { /* ordinary reload still retries */ }
  window.location.reload()
}

const Unreadable = (
  <div className="space-y-3">
    <p>Your saved people didn’t open. They haven’t been deleted.</p>
    <button
      type="button"
      className="flex min-h-12 w-full items-center justify-center rounded-full bg-foreground px-5 font-semibold text-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      onClick={tryAgain}
      data-testid="support-retry-read"
    >
      Try again
    </button>
  </div>
)

/** One owner above navigation, landing and retry so profile changes cannot unmount an open support dialog. */
export function HumanSupportProvider({ children }: { children: ReactNode }) {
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
        {/* At the bottom edge and there at once: no entrance, so a number is never moving under a thumb. It still leaves gently. */}
        <DialogContent
          overlayClassName="data-[state=open]:!animate-none"
          id="support-dialog"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            const target = returnFocus.current && returnFocus.current.isConnected
              ? returnFocus.current
              : [...document.querySelectorAll<HTMLElement>('[aria-controls="support-dialog"]')].find((el) => el.getClientRects().length > 0)
            if (!target) return
            event.preventDefault()
            target.focus({ preventScroll: true })
          }}
          className="bottom-0 top-auto flex max-h-[94dvh] translate-y-0 flex-col gap-0 overflow-hidden rounded-t-[1.75rem] border-border/80 p-0 pb-[env(safe-area-inset-bottom)] text-foreground data-[state=closed]:![--tw-exit-scale:1] data-[state=closed]:![--tw-exit-translate-y:2rem] data-[state=open]:!animate-none !transition-none sm:bottom-4 sm:rounded-[1.75rem] [&>button]:right-2 [&>button]:top-2 [&>button]:grid [&>button]:size-12 [&>button]:place-items-center"
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            document.querySelector<HTMLElement>('[data-talk-heading]')?.focus()
          }}
        >
          <DialogTitle data-talk-heading tabIndex={-1} className="shrink-0 px-5 pb-3 pr-16 pt-5 font-serif text-2xl font-medium leading-tight focus:outline-none">Talk to someone</DialogTitle>
          <Talk close={() => setOpen(false)} unreadable={Unreadable} />
        </DialogContent>
      </Dialog>
    </SupportDialog.Provider>
  )
}

const TRIGGER = {
  /** The same as the other tabs beside it. */
  tab: 'min-h-[44px] min-w-[44px] flex-1 flex-col gap-1 rounded-xl px-0.5 py-2.5 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-2 [@media(max-height:500px)]:py-1 text-[clamp(12px,min(0.75rem,3.7vw),16px)] font-medium text-muted-foreground transition-all duration-200 hover:text-foreground active-elevate-2',
  strong: 'min-h-[52px] w-full gap-2 rounded-full bg-foreground px-5 font-semibold text-background focus-visible:outline-offset-2',
  plain: 'min-h-11 shrink-0 gap-2 whitespace-nowrap rounded-full px-3 text-[0.9375rem] font-semibold text-foreground',
}

interface HumanSupportProps {
  look?: keyof typeof TRIGGER
  label?: string
  testId?: string
}

/** Opens Talk. */
export function HumanSupport({ look = 'plain', label = 'Talk to someone', testId = 'nav-emergency' }: HumanSupportProps) {
  const support = useContext(SupportDialog)
  return (
    <button
      type="button"
      onClick={support.open}
      data-testid={testId}
      aria-label={label}
      aria-controls="support-dialog"
      aria-haspopup="dialog"
      className={cn('flex items-center justify-center focus-visible:outline-2 focus-visible:outline-ring', TRIGGER[look])}
    >
      <Phone className={look === 'tab' ? 'h-5 w-5' : 'h-4 w-4'} strokeWidth={2} aria-hidden="true" />
      {look === 'tab' ? 'Talk' : label}
    </button>
  )
}

/** The same thing as a page. Existing bookmarks and the home-screen shortcut open it, even before setup. */
export function SupportPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col pb-[env(safe-area-inset-bottom)] pt-[calc(0.5rem+env(safe-area-inset-top))]">
      <Link className="mx-3 flex min-h-11 items-center gap-1.5 self-start rounded-full px-2 text-[0.9375rem] font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring" href="/">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to the app
      </Link>
      <h1 className="px-5 pb-3 pt-2 font-serif text-3xl">Talk to someone</h1>
      <Talk unreadable={Unreadable} />
    </main>
  )
}
