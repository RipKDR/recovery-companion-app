import { useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Drawer, DrawerContent, DrawerDescription, DrawerNested, DrawerTitle } from '@/components/ui/drawer'
import { PRIMARY } from '@/components/voices/shared'
import { useBackCloses } from '@/components/voices/useBackCloses'
import { useLocalClock } from '@/hooks/use-local-clock'
import { downloadBlob } from '@/lib/export'
import { haptics } from '@/lib/haptics'
import { getCleanDays } from '@/lib/time'
import { useRecoveryStore } from '@/store'
import { CARD_COLOUR, cardWords, drawCard } from './share-card'

interface ShareDaysProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Opened over another sheet. */
  nested?: boolean
}

interface Card {
  days: number
  file: File
  url: string
}

/** Mounted afresh each time the sheet opens, so a failure from last time is not still on it. */
function Picture() {
  const now = useLocalClock()
  const days = useRecoveryStore((state) => getCleanDays(state.profile?.cleanDate, now.getTime()))
  const [card, setCard] = useState<Card | null>(null)
  const [problem, setProblem] = useState('')
  const [saveInstead, setSaveInstead] = useState(false)

  // Drawn ahead of the tap: a phone only opens its share sheet straight after one.
  useEffect(() => {
    if (days === null) return
    let cancelled = false
    let url = ''
    drawCard(days).then(
      (file) => {
        if (cancelled) return
        url = URL.createObjectURL(file)
        setCard({ days, file, url })
        setProblem('')
      },
      () => !cancelled && setProblem('The picture couldn’t be made. Close this and try again.'),
    )
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [days])

  // Yesterday's card is never offered while today's is being drawn.
  const ready = days !== null && card?.days === days ? card : null
  const native = Capacitor.isNativePlatform()
  const canShare = native || (ready !== null && 'canShare' in navigator && navigator.canShare({ files: [ready.file] }))
  const save = saveInstead || (ready !== null && !canShare)

  const send = async () => {
    if (!ready) return
    haptics.light()
    setProblem('')
    try {
      if (save || native) await downloadBlob(ready.file, ready.file.name)
      else await navigator.share({ files: [ready.file] })
    } catch (error) {
      const { name, message } = error instanceof Error ? error : { name: '', message: '' }
      // Closing the share sheet, or tapping twice, is not a failure. The second pair is what the native plugin says.
      if (name === 'AbortError' || name === 'InvalidStateError' || /cancell?ed|in progress/i.test(message)) return
      if (save || native) setProblem('That didn’t work. Try again in a moment.')
      else setSaveInstead(true)
    }
  }

  return (
    <>
      <div className="mx-auto mt-5 aspect-square w-[min(100%,48dvh)] overflow-hidden rounded-2xl" style={{ background: CARD_COLOUR }}>
        {ready && <img src={ready.url} alt={`The picture. It says: ${cardWords(ready.days).join(' ')}`} className="h-full w-full" data-testid="share-days-picture" />}
      </div>
      <p role="status" className="mt-3 text-center text-sm text-foreground empty:mt-0" data-testid="share-days-problem">
        {problem || (save && 'This phone can’t share it from here. Save it, then send it from your photos or files.')}
      </p>
      <button type="button" onClick={() => void send()} disabled={!ready} className={`${PRIMARY} mt-5`} data-testid="button-share-days">
        {save ? 'Save the picture' : 'Share'}
      </button>
    </>
  )
}

/** Days clean as a plain picture. What is on screen is the very file that goes, and only the phone's own share sheet sends it. */
export default function ShareDays({ open, onOpenChange, nested }: ShareDaysProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useBackCloses(open, () => onOpenChange(false))

  const Sheet = nested ? DrawerNested : Drawer
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background"
        // vaul cancels the usual focus on open, which would leave it behind the overlay.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          heading.current?.focus({ preventScroll: true })
        }}
        data-testid="share-days-sheet"
      >
        <div className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-3">
          <div className="flex items-start justify-between gap-3">
            <DrawerTitle
              ref={heading}
              tabIndex={-1}
              className="pt-1.5 font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [font-optical-sizing:auto] focus:outline-none"
            >
              Share your days
            </DrawerTitle>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="-mr-3 flex min-h-11 items-center rounded-full px-3 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              data-testid="button-close-share-days"
            >
              Close
            </button>
          </div>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            Your name and this app aren’t on it.
          </DrawerDescription>
          <Picture />
        </div>
      </DrawerContent>
    </Sheet>
  )
}
