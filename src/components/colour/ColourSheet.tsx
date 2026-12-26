import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { ColourChooser } from './ColourChooser'

/** The chooser on its own, as Settings and Arrange Home open it. */
export default function ColourSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      {/* One height, so the preview holds still while what is under it changes. */}
      <DrawerContent className="h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="colour-sheet">
        <DrawerTitle className="mx-auto w-full max-w-lg shrink-0 px-[min(1.25rem,5vw)] pb-3 pt-3 font-serif text-[min(1.875rem,12vw)] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">
          Colour
        </DrawerTitle>
        <DrawerDescription className="sr-only">
          The app takes the colour of your newest keytag, or any colour you like.
        </DrawerDescription>
        <ColourChooser onDone={() => onOpenChange(false)} />
      </DrawerContent>
    </Drawer>
  )
}
