import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { ColourChooser } from './ColourChooser'

/** The chooser on its own, as Settings and Arrange Home open it. */
export default function ColourSheet({ open, onOpenChange, toScene }: { open: boolean; onOpenChange: (open: boolean) => void; toScene?: boolean }) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      {/* One height, so the preview holds still while what is under it changes. */}
      <DrawerContent className="h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="colour-sheet">
        <DrawerTitle className="mx-auto w-full max-w-lg shrink-0 px-[min(1.25rem,5vw)] pb-3 pt-3 font-serif text-[min(1.875rem,12vw)] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">
          Colour and background
        </DrawerTitle>
        <DrawerDescription className="sr-only">
          The app takes the colour of your newest keytag, or any colour you like, with a background you have unlocked behind it.
        </DrawerDescription>
        <ColourChooser toScene={toScene} onDone={() => onOpenChange(false)} />
      </DrawerContent>
    </Drawer>
  )
}
