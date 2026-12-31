import type { ReactNode } from 'react'
import { Mail, MessageCircle, Mic, Phone } from 'lucide-react'
import { RowGlyph } from '@/components/ui/section'
import { haptics } from '@/lib/haptics'
import { relationshipLabel } from '@/lib/people'
import { dial, isDialable } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { LazyHead } from '@/components/avatar/lazy'
import type { FellowshipContact, Look } from '@/store/types'

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

const ACTION =
  'flex h-[max(44px,min(2.75rem,12vw))] w-[max(44px,min(2.75rem,12vw))] shrink-0 items-center justify-center rounded-full transition-[background-color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

/** Their own face once they have sent one. Until then, whatever stands in for it. */
function Face({ look, children }: { look?: Look; children: ReactNode }) {
  return look ? <LazyHead look={look} view="66 -26 300 300" className="face-disc size-full rounded-full" instead={children} /> : children
}

interface ContactCardProps {
  contact: FellowshipContact
  /** How they look, when they have sent that with their voice. */
  look?: Look
  className?: string
  onEdit: (contact: FellowshipContact) => void
  onText: (contact: { name: string; phone: string }) => void
}

/**
 * One person: their name opens their details, and the round buttons at the end reach them. Call is filled, because in
 * this list it is almost always the point.
 */
export function ContactCard({ contact, look, className, onEdit, onText }: ContactCardProps) {
  const detail = [relationshipLabel(contact.relationshipType), contact.notes].filter(Boolean).join(' · ')

  return (
    <div className={cn('-mx-3 flex flex-wrap items-center justify-end gap-x-2 rounded-2xl px-3', className)} data-testid={`contact-${contact.id}`}>
      <button
        type="button"
        onClick={() => onEdit(contact)}
        className="group flex min-h-16 min-w-0 flex-1 basis-32 items-center gap-3.5 rounded-2xl py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2"
        aria-label={`${contact.name}, ${relationshipLabel(contact.relationshipType)}. Edit details`}
        data-testid={`button-edit-contact-${contact.id}`}
      >
        <RowGlyph>
          <Face look={look}>
            <span aria-hidden="true" className="font-serif text-[min(1rem,5vw)] font-medium [font-optical-sizing:auto]">
              {initials(contact.name) || '?'}
            </span>
          </Face>
        </RowGlyph>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.9375rem] font-semibold leading-snug text-foreground group-hover:underline group-hover:underline-offset-4">
            {contact.name}
          </span>
          <span className="mt-0.5 block truncate text-sm leading-snug text-muted-foreground">{detail}</span>
        </span>
      </button>

      {isDialable(contact.phone) ? (
        <>
          <button
            type="button"
            onClick={() => contact.phone && onText({ name: contact.name, phone: contact.phone })}
            className={cn(ACTION, 'bg-foreground/[0.07] text-foreground hover:bg-foreground/[0.11]')}
            aria-label={`Text ${contact.name}`}
            data-testid={`link-sms-${contact.id}`}
          >
            <MessageCircle className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
          </button>
          <a
            href={`tel:${dial(contact.phone)}`}
            onClick={() => haptics.success()}
            className={cn(ACTION, 'bg-foreground text-background')}
            aria-label={`Call ${contact.name}, ${contact.phone}`}
            data-testid={`link-phone-${contact.id}`}
          >
            <Phone className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
          </a>
        </>
      ) : contact.email ? (
        <a
          href={`mailto:${contact.email}`}
          className={cn(ACTION, 'bg-foreground/[0.07] text-foreground hover:bg-foreground/[0.11]')}
          aria-label={`Email ${contact.name}`}
          data-testid={`link-email-${contact.id}`}
        >
          <Mail className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  )
}

const WIDE =
  'flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full text-[0.9375rem] font-semibold transition-[background-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card'

/**
 * The person Talk calls first, lifted out of the list into a card of their own.
 * Call and Text are wide buttons rather than round icons, and the name opens their details as a row does.
 */
export function FeaturedContactCard({ contact, look, onEdit, onText, onVoice }: Omit<ContactCardProps, 'className'> & { onVoice?: (contact: FellowshipContact) => void }) {
  const detail = [relationshipLabel(contact.relationshipType), contact.notes].filter(Boolean).join(', ')

  return (
    <div className="rounded-[1.75rem] border border-border/80 bg-card p-5" data-testid={`contact-${contact.id}`}>
      <button
        type="button"
        onClick={() => onEdit(contact)}
        className="group flex w-full items-center gap-4 rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-offset-4"
        aria-label={`${contact.name}, ${detail}. Edit details`}
        data-testid={`button-edit-contact-${contact.id}`}
      >
        {/* The initials are drawn, not written, so the name above covers every word on the button. */}
        <span className={cn('grid size-14 shrink-0 place-items-center overflow-hidden rounded-full', look ? 'face-disc' : 'bg-foreground')}>
          <Face look={look}>
            <span
              aria-hidden="true"
              data-initials={initials(contact.name) || '?'}
              className={cn('before:content-[attr(data-initials)] font-serif text-[1.375rem] font-medium [font-optical-sizing:auto]', look ? 'text-foreground' : 'text-background')}
            />
          </Face>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-serif text-[1.625rem] font-medium leading-tight tracking-[-0.015em] text-foreground [font-optical-sizing:auto] group-hover:underline group-hover:underline-offset-4">
            {contact.name}
          </span>
          {' '}
          <span className="mt-0.5 block truncate text-sm text-muted-foreground">{detail}</span>
        </span>
      </button>

      {isDialable(contact.phone) ? (
        <div className="mt-5 flex flex-wrap gap-2.5">
          <a
            href={`tel:${dial(contact.phone)}`}
            onClick={() => haptics.success()}
            className={cn(WIDE, 'bg-foreground text-background')}
            aria-label={`Call ${contact.name}, ${contact.phone}`}
            data-testid={`link-phone-${contact.id}`}
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            Call
          </a>
          <button
            type="button"
            onClick={() => contact.phone && onText({ name: contact.name, phone: contact.phone })}
            className={cn(WIDE, 'bg-foreground/[0.07] text-foreground hover:bg-foreground/[0.11]')}
            aria-label={`Text ${contact.name}`}
            data-testid={`link-sms-${contact.id}`}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            Text
          </button>
        </div>
      ) : contact.email ? (
        <div className="mt-5 flex">
          <a
            href={`mailto:${contact.email}`}
            className={cn(WIDE, 'bg-foreground/[0.07] text-foreground hover:bg-foreground/[0.11]')}
            aria-label={`Email ${contact.name}`}
            data-testid={`link-email-${contact.id}`}
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            Email
          </a>
        </div>
      ) : null}
      {onVoice && (
        <button
          type="button"
          onClick={() => onVoice(contact)}
          className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          data-testid={`button-voice-${contact.id}`}
        >
          <Mic className="h-4 w-4" aria-hidden="true" />
          Ask for their voice
        </button>
      )}
    </div>
  )
}