import { Phone } from 'lucide-react'
import { Link } from 'wouter'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { useRecoveryStore } from '@/store'
import { danger, firstWords, lines, nextPerson } from './support-lines'

const action = 'flex min-h-[52px] items-center justify-between gap-3 rounded-2xl bg-card border border-border px-4 py-3 text-foreground focus-visible:outline-2 focus-visible:outline-ring'

export function SavedPeople({ quick = false }: { quick?: boolean }) {
  const contacts = useRecoveryStore((s) => s.fellowshipContacts)
  const people = Object.values(contacts || {})
    .filter((person) => person.isEmergencyContact || person.relationshipType === 'sponsor')
    .map((person) => ({ name: typeof person.name === 'string' ? person.name.trim().split(/\s+/)[0] : '', phone: typeof person.phone === 'string' ? person.phone.replace(/[ ().-]/g, '') : undefined }))
    .filter(({ phone }) => phone && /^\+?\d{3,15}$/.test(phone))

  if (quick && !people.length) return <>No answer? Try another number.</>
  return people.slice(0, 2).map(({ name, phone }, index) => (
    <a className={quick ? undefined : action} key={index} href={`tel:${phone}`}>
      <span>Call {name || 'a saved contact'}</span>
      {!quick && <Phone aria-hidden="true" size={20} />}
    </a>
  ))
}

function Options() {
  const contacts = useRecoveryStore((s) => s.fellowshipContacts)
  const onboarded = useRecoveryStore((s) => s.onboardingComplete)
  return (
    <div className="space-y-3 [overflow-wrap:anywhere]">
      <SavedPeople />
      <p>{nextPerson}</p>
      {onboarded && (
        <div className="flex flex-wrap gap-2">
          {Object.keys(contacts || {}).length > 0 && <Link className={action} href="/contacts">Other contacts</Link>}
          <Link className={action} href="/meetings">Find a meeting</Link>
        </div>
      )}
      <h2 className="pt-1 font-semibold">Call where you are now</h2>
      {lines.map(([label, number]) => (
        <a key={number} className={`${action} flex-col !items-start !gap-1`} href={`tel:${number.replaceAll(' ', '')}`}>
          <span>{label}</span>
          <strong className="tabular-nums">{number}</strong>
        </a>
      ))}
      <p>Not sure what to say? <span className="block font-serif text-xl">{firstWords}</span></p>
      <p>Calls may appear in your phone history. No signal? Ask someone nearby to help you make a call.</p>
      <p>Independent of NA and the services listed.</p>
    </div>
  )
}

export function HumanSupport({ compact = false, strong = false, testId = 'nav-emergency' }: { compact?: boolean; strong?: boolean; testId?: string }) {
  return (
    <Dialog>
      <DialogTrigger
        type="button"
        data-testid={testId}
        aria-label="Talk to someone"
        className={`flex min-h-[52px] min-w-[44px] items-center justify-center font-semibold focus-visible:outline-2 focus-visible:outline-ring ${compact ? 'flex-1 flex-col gap-1 rounded-xl border border-foreground bg-card text-foreground text-[clamp(12px,0.75rem,16px)]' : strong ? 'w-full gap-2 rounded-full bg-foreground px-5 text-background focus-visible:outline-offset-2' : 'gap-2 rounded-full border border-border bg-card px-5 text-foreground'}`}
      >
        <Phone size={20} aria-hidden="true" />
        {compact ? 'Talk' : 'Talk to someone'}
      </DialogTrigger>
      <DialogContent
        className="max-h-[90dvh] w-[94vw] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-3xl p-4 text-foreground [&>button]:right-2 [&>button]:top-2 [&>button]:grid [&>button]:size-12 [&>button]:place-items-center"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          document.querySelector<HTMLElement>('[data-talk-heading]')?.focus()
        }}
      >
        <DialogTitle data-talk-heading tabIndex={-1} className="pr-12 font-serif text-3xl leading-tight">Talk to someone</DialogTitle>
        <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain p-1">
          <DialogDescription className="text-base text-foreground">{danger}</DialogDescription>
          <Options />
        </div>
      </DialogContent>
    </Dialog>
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
