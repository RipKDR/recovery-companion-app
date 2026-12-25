import { useId, useState } from 'react'
import { ChevronDown, MessageCircle } from 'lucide-react'
import { meetingLine } from '@/components/emergency/support-lines'
import { haptics } from '@/lib/haptics'
import { smsHref } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { RowButton, RowGlyph } from '@/components/ui/section'
import { Choice, Question } from '@/components/home/check-in-kit'

const STATES = ['NSW', 'VIC', 'QLD', 'SA', 'WA', 'TAS', 'NT', 'ACT']

const PRIMARY =
  'flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 text-base font-semibold text-background transition-[opacity,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

/**
 * NA Australia's SMS meeting lookup: texting "<postcode> <state>" to its meeting line gets a list of meetings back. Opens in
 * place, so it works with no data and no location.
 */
export function SmsMeetingLookup() {
  const [open, setOpen] = useState(false)
  const [postcode, setPostcode] = useState('')
  const [state, setState] = useState('')
  const panelId = useId()
  const postcodeId = useId()
  const stateLabelId = useId()
  const isReady = /^\d{4}$/.test(postcode) && !!state
  const body = `${postcode} ${state}`

  return (
    <div>
      <RowButton
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        leading={
          <RowGlyph>
            <MessageCircle className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
          </RowGlyph>
        }
        title="Text for meetings near a postcode"
        detail="NA Australia texts back a list. No data needed."
        trailing={
          <ChevronDown
            aria-hidden="true"
            className={cn('h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200', open && 'rotate-180')}
          />
        }
        testId="button-sms-lookup-toggle"
      />

      {open && (
        <div id={panelId} className="space-y-5 pb-2 pl-[3.875rem] pt-2">
          <div className="space-y-2.5">
            <Question htmlFor={postcodeId}>Postcode</Question>
            <input
              id={postcodeId}
              value={postcode}
              onChange={(event) => setPostcode(event.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="2000"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={4}
              className="h-12 w-32 rounded-2xl border-0 bg-foreground/[0.06] px-4 font-mono text-base tabular-nums tracking-[0.08em] text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
              data-testid="input-postcode"
            />
          </div>

          <div className="space-y-2.5">
            <Question id={stateLabelId}>State or territory</Question>
            <div className="flex flex-wrap gap-2" role="group" aria-labelledby={stateLabelId} data-testid="select-state">
              {STATES.map((code) => (
                <Choice key={code} shape="chip" pressed={state === code} onPress={() => setState(code)} testId={`state-${code}`}>
                  {code}
                </Choice>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {isReady ? (
              <a
                href={smsHref(meetingLine.number, body)}
                onClick={() => haptics.success()}
                aria-label={`Text ${body} to ${meetingLine.number}`}
                className={PRIMARY}
                data-testid="button-sms-lookup"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Text “{body}”
              </a>
            ) : (
              <button type="button" disabled className={cn(PRIMARY, 'opacity-35')} data-testid="button-sms-lookup">
                Add a postcode and state
              </button>
            )}
            <p className="text-center text-[0.8125rem] text-muted-foreground">
              Goes to NA Australia on <span className="font-mono tabular-nums">{meetingLine.number}</span>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
