import { useRef, useState } from 'react'
import { Wrench } from 'lucide-react'
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'
import { RowButton, RowGlyph, Section } from '@/components/ui/section'
import { problemReport } from '@/lib/problem-report'
import { copyText } from '@/lib/sponsor-link/share'

const ACTION = 'flex min-h-12 w-full items-center justify-center rounded-full px-[min(1rem,4vw)] py-2 text-center font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export function ProblemReport() {
  const heading = useRef<HTMLHeadingElement>(null)
  return (
    <Section card id="settings-help" label="Help">
      <Drawer>
        <DrawerTrigger asChild>
          <RowButton
            leading={<RowGlyph><Wrench className="size-[1.125rem]" aria-hidden="true" /></RowGlyph>}
            title="Something’s broken"
            detail="Review a report before sharing it."
            testId="problem-report"
          />
        </DrawerTrigger>
        {/* Let someone see the report without seeing the Settings page behind it. */}
        <DrawerContent
          className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background ring-[100vmax] ring-muted"
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            heading.current?.focus({ preventScroll: true })
          }}
        >
          <div className="overflow-y-auto overscroll-contain scroll-py-3 px-[min(1.5rem,6vw)] pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5 [overflow-wrap:anywhere]">
            <div className="mx-auto max-w-md">
              <DrawerTitle ref={heading} tabIndex={-1} className="font-serif text-3xl font-medium leading-tight focus:outline-none">Problem report</DrawerTitle>
              <DrawerDescription className="mt-2 text-base text-muted-foreground">
                This is the whole report. It leaves out your name and anything you wrote.
              </DrawerDescription>
              <Preview />
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </Section>
  )
}

function Preview() {
  // One snapshot per open. An error after preview must not change the draft or clipboard.
  const [text] = useState(problemReport)
  const body = encodeURIComponent(text.replaceAll('\n', '\r\n'))
  const [message, setMessage] = useState('')
  const copy = async () => {
    try {
      if (await copyText(text)) return setMessage('Report copied.')
    } catch {
      // On some phones even accessing the clipboard can throw.
    }
    setMessage('Select the text above to copy it manually.')
  }
  return (
    <>
      <p data-vaul-no-drag="" data-testid="report-preview" className="my-5 select-text whitespace-pre-wrap rounded-2xl bg-foreground/[0.06] p-4 text-base leading-relaxed">{text}</p>
      <p className="mb-4 text-sm text-muted-foreground">You choose who gets it. Your email app may save a draft.</p>
      <div className="space-y-2">
        <a className={`${ACTION} bg-foreground text-background`} href={`mailto:?body=${body}`}>Open email draft</a>
        <button type="button" className={`${ACTION} border border-foreground/50 bg-foreground/[0.07]`} onClick={() => void copy()}>Copy report</button>
        <p role="status" className="text-center text-sm">{message}</p>
        <DrawerClose className={`${ACTION} text-muted-foreground`}>Cancel</DrawerClose>
      </div>
    </>
  )
}
