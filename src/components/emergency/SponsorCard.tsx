import { MessageCircle, Phone, UserPlus } from 'lucide-react'
import { haptics } from '@/lib/haptics'
import { RowButton, RowGlyph } from '@/components/ui/section'

interface SponsorCardProps {
  sponsorName?: string
  sponsorPhone?: string
  onEdit: () => void
  testId?: string
}

/**
 * The first thing on the crisis screen: the member's sponsor, one tap from a call. With no sponsor saved, a row to
 * add one, so the slot is never empty.
 */
export function SponsorCard({ sponsorName, sponsorPhone, onEdit, testId = 'sponsor-card' }: SponsorCardProps) {
  if (!sponsorName || !sponsorPhone) {
    return (
      <div data-testid={testId}>
        <RowButton
          onClick={onEdit}
          testId={`${testId}-add-button`}
          leading={
            <RowGlyph>
              <UserPlus className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
            </RowGlyph>
          }
          title="Add your sponsor"
          detail="Their number, one tap away when you need it"
        />
      </div>
    )
  }

  // Dialers accept spaces, but not every one: keep digits and a leading +.
  const dial = sponsorPhone.replace(/[^\d+]/g, '')

  return (
    <div className="pb-2 pt-1" data-testid={testId}>
      <div className="flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xl font-bold tracking-[-0.01em] text-foreground" data-testid={`${testId}-name`}>
            {sponsorName}
          </p>
          <p className="font-mono text-[0.8125rem] tracking-[0.04em] text-muted-foreground" data-testid={`${testId}-phone`}>
            {sponsorPhone}
          </p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="flex min-h-11 shrink-0 items-center rounded-full px-3 text-[0.8125rem] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Edit sponsor details"
          data-testid={`${testId}-edit-button`}
        >
          Edit
        </button>
      </div>
      <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
        <a
          href={`tel:${dial}`}
          onClick={() => haptics.success()}
          className="flex min-h-14 min-w-0 items-center justify-center gap-2 rounded-full bg-foreground px-6 text-base font-semibold text-background transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          data-testid={`${testId}-call-button`}
        >
          <Phone className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="truncate">Call {sponsorName}</span>
        </a>
        <a
          href={`sms:${dial}`}
          onClick={() => haptics.success()}
          className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-foreground/[0.07] px-5 text-base font-semibold text-foreground transition-colors hover:bg-foreground/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Text ${sponsorName}`}
          data-testid={`${testId}-text-button`}
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          Text
        </a>
      </div>
    </div>
  )
}
