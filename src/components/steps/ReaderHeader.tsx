import { ArrowLeft } from 'lucide-react'
import type { RefObject } from 'react'
import { HumanSupport } from '@/components/emergency/HumanSupport'

export const ROUND =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors duration-150 hover:bg-foreground/[0.06] active:bg-foreground/[0.1] focus-visible:outline-2 focus-visible:outline-offset-2'

interface ReaderHeaderProps {
  step: number | null
  sharedWithSponsor: boolean
  onClose: () => void
  onBack: () => void
  headingRef?: RefObject<HTMLHeadingElement | null>
}

/** The way out and a person to talk to stay above the paper, including while a step loads or fails. */
export function ReaderHeader({ step, sharedWithSponsor, onClose, onBack, headingRef }: ReaderHeaderProps) {
  const contents = step === null
  const words = contents ? 'Contents' : `Step ${step}`
  return (
    <header className="rc-reader-header -mx-2.5 flex min-h-14 flex-wrap items-center gap-2 px-2.5">
      <button
        type="button"
        onClick={contents ? onClose : onBack}
        className={ROUND}
        aria-label={contents ? 'Close the book' : 'Back to contents'}
        data-testid={contents ? 'button-close-book' : 'button-back'}
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      {contents ? (
        <p className="min-w-[6ch] flex-1 text-[0.8125rem] font-semibold leading-snug text-muted-foreground">
          {words}
          {sharedWithSponsor && <span className="font-normal">, shared with your sponsor</span>}
        </p>
      ) : (
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="min-w-[6ch] flex-1 text-[0.8125rem] font-semibold leading-snug text-muted-foreground focus:outline-none"
        >
          {words}
          {sharedWithSponsor && <span className="font-normal">, shared with your sponsor</span>}
        </h1>
      )}
      <HumanSupport label="Talk" testId="button-reader-talk" />
    </header>
  )
}
