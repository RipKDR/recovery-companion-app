import { MessageCircle } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { haptics } from '@/lib/haptics'
import { firstName, smsHref } from '@/lib/phone'
import { useRecoveryStore } from '@/store'

/** Starting the message is the hard part, so these are short, ordinary and true on a good day or a bad one. */
const OPENERS: readonly { id: string; label: string; text: string }[] = [
  { id: 'hello', label: 'Just saying hello', text: 'Just checking in. How are you going?' },
  { id: 'call', label: 'Ask for a call', text: 'Have you got time for a call today?' },
  { id: 'rough', label: 'Having a rough time', text: "I'm having a rough time. Can you call me when you're free?" },
  { id: 'together', label: 'Go somewhere together', text: 'Are you going this week? I would like to come along.' },
]

interface OpenerSheetProps {
  /** Null while closed. */
  person: { name: string; phone: string } | null
  onClose: () => void
}

/** The first line of a text, already written. Each one opens in the phone's messages; the member presses send. */
export function OpenerSheet({ person, onClose }: OpenerSheetProps) {
  const myName = firstName(useRecoveryStore((state) => state.profile?.name) ?? '')
  const theirName = person ? firstName(person.name) : ''
  const greeting = [theirName ? `Hi ${theirName}` : 'Hi', myName && `it's ${myName}`].filter(Boolean).join(', ')

  return (
    <Drawer open={person !== null} onOpenChange={(open) => !open && onClose()}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="opener-sheet">
        {person && (
          <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
            <DrawerTitle className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [font-optical-sizing:auto] [overflow-wrap:anywhere]">
              Text {theirName || 'them'}
            </DrawerTitle>
            <DrawerDescription className="mt-1 text-base text-muted-foreground">
              Pick a first line. It opens in your messages, and nothing goes until you press send.
            </DrawerDescription>
            <ul className="mt-6 space-y-2.5">
              {OPENERS.map((opener) => {
                const body = `${greeting}. ${opener.text}`
                return (
                  <li key={opener.id}>
                    <a
                      href={smsHref(person.phone, body)}
                      onClick={() => haptics.light()}
                      className="block rounded-3xl rounded-bl-md border border-border/80 bg-card px-4 py-3 text-foreground active:bg-foreground/[0.05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      data-testid={`opener-${opener.id}`}
                    >
                      <span className="block text-[0.8125rem] font-semibold text-muted-foreground">{opener.label}</span>
                      <span className="mt-0.5 block text-base leading-snug [overflow-wrap:anywhere]">{body}</span>
                    </a>
                  </li>
                )
              })}
            </ul>
            <a
              href={smsHref(person.phone)}
              onClick={() => haptics.light()}
              className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-full bg-foreground/[0.07] px-5 text-[0.9375rem] font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              data-testid="opener-blank"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Write my own
            </a>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  )
}
