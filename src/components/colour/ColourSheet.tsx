import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { WritingStatus } from '@/components/WritingStatus'
import { waitForSave } from '@/store'
import { ColourChooser } from './ColourChooser'

/** The chooser on its own, as Settings opens it. */
export default function ColourSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="colour-sheet">
        <div className="mx-auto min-h-0 w-full max-w-lg overflow-y-auto overscroll-contain px-[min(1.25rem,5vw)] pb-5 pt-5">
          <DrawerTitle className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">
            Colour
          </DrawerTitle>
          <DrawerDescription className="mb-6 mt-1 text-base text-muted-foreground">
            The app takes the colour of your newest keytag, or any colour you like.
          </DrawerDescription>
          <ColourChooser titled />
        </div>
        <div className="mx-auto flex w-full max-w-lg shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border px-[min(1.25rem,5vw)] pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <WritingStatus />
          <button
            type="button"
            onClick={async () => {
              if (await waitForSave()) onOpenChange(false)
            }}
            data-testid="button-colour-done"
            className="ml-auto min-h-12 rounded-full bg-primary px-6 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Done
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
