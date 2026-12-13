import { useRef } from 'react'
import { Drawer, DrawerContent } from '@/components/ui/drawer'
import { OutcomeQuestion, type OutcomeOption } from '@/components/ui/outcome-question'
import { haptics } from '@/lib/haptics'
import { useRecoveryStore } from '@/store'
import type { ToolOutcome } from '@/store/types'

type OutcomeResult = ToolOutcome['result']

const RESULTS: OutcomeOption[] = [
  { value: 'better', label: 'Better' },
  { value: 'same', label: 'About the same' },
  { value: 'worse', label: 'Worse' },
]

const isResult = (value: string): value is OutcomeResult => value === 'better' || value === 'same' || value === 'worse'

/** The names the tools have on the Emergency screen; anything else is spelled out from its id. */
const TOOL_NAMES: Record<string, string> = {
  timer: 'Wait five minutes',
  breathing: 'Breathe',
  grounding: 'Ground yourself',
  mindfulness: 'Mindfulness',
  'coping-strategies': 'Ways through a craving',
}

function toolTitle(toolName: string): string {
  const known = TOOL_NAMES[toolName]
  if (known) return known
  const words = toolName.replace(/[-_]/g, ' ').trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'A tool'
}

interface ToolFeedbackSheetProps {
  usageId: string
  toolName: string
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** One optional question, ten minutes after a tool was opened: how are you now. Skipping is as easy as answering. */
export function ToolFeedbackSheet({ usageId, toolName, open, onOpenChange }: ToolFeedbackSheetProps) {
  const contentRef = useRef<HTMLDivElement>(null)
  const recordToolOutcome = useRecoveryStore((s) => s.recordToolOutcome)

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        ref={contentRef}
        className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background"
        onOpenAutoFocus={(event) => {
          const title = contentRef.current?.querySelector<HTMLElement>('[data-sheet-title]')
          if (!title) return
          event.preventDefault()
          title.focus({ preventScroll: true })
        }}
        data-testid="tool-feedback-sheet"
      >
        <div className="overflow-y-auto overscroll-contain px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <OutcomeQuestion
            label={toolTitle(toolName)}
            title="How are you now?"
            options={RESULTS}
            description="You opened this a few minutes ago. Only you see this. It helps put what works for you first."
            testPrefix="tool"
            onSave={(result, notes) => {
              if (isResult(result)) {
                recordToolOutcome(usageId, { checkedAtISO: new Date().toISOString(), result, notes })
                haptics.success()
              }
              onOpenChange(false)
            }}
            onSkip={() => onOpenChange(false)}
          />
        </div>
      </DrawerContent>
    </Drawer>
  )
}
