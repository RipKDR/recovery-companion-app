import { useId } from 'react'
import { WritingStatus } from '@/components/WritingStatus'
import { regions } from '@/components/emergency/support-lines'
import { Question, Submit } from '@/components/home/check-in-kit'
import { canReach } from '@/components/home/one-to-call'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { FIELD, FIELD_MULTILINE } from '@/components/ui/field-styles'
import { dial, firstName } from '@/lib/phone'
import { useRecoveryStore, waitForSave } from '@/store'
import type { FellowshipContact } from '@/store/types'

interface TalkCardProps {
  contacts: FellowshipContact[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Nothing here initiates a call or becomes part of a text. The words are for reading aloud. */
export function TalkCard({ contacts, open, onOpenChange }: TalkCardProps) {
  const { talkContactId, talkRegion, talkWords } = useRecoveryStore((s) => s.settings)
  const update = useRecoveryStore((s) => s.updateSettings)
  const id = useId()
  const people = contacts.filter(canReach)
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] bg-background" data-testid="talk-card">
        <div className="mx-auto min-h-0 w-full max-w-lg overflow-y-auto px-[min(1.5rem,5vw)] pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <DrawerTitle className="font-serif text-3xl font-medium">My Talk card</DrawerTitle>
          <DrawerDescription className="mt-1 text-base">
            Decide now what you want to see when you tap Talk. These choices stay on this device unless you back it up.
          </DrawerDescription>
          <div className="mt-6 space-y-6">
            <div className="space-y-2">
              <Question htmlFor={`${id}-person`}>Who comes first?</Question>
              {people.length ? (
                <select
                  id={`${id}-person`}
                  className={FIELD}
                  value={people.some((person) => person.id === talkContactId) ? talkContactId : ''}
                  onChange={(e) => update({ talkContactId: e.target.value || undefined })}
                  data-testid="talk-person"
                >
                  <option value="">Usual contacts</option>
                  {people.map((person) => (
                    <option key={person.id} value={person.id}>{firstName(person.name)} · …{dial(person.phone).slice(-3)}</option>
                  ))}
                </select>
              ) : <p className="text-sm text-muted-foreground">Add a contact with a phone number to put them first.</p>}
            </div>
            <div className="space-y-2">
              <Question htmlFor={`${id}-words`}>What could I say?</Question>
              <textarea
                id={`${id}-words`}
                className={FIELD_MULTILINE}
                maxLength={160}
                rows={3}
                value={talkWords ?? ''}
                autoComplete="off"
                onChange={(e) => update({ talkWords: e.target.value })}
                placeholder="I don’t know where to start. Can we talk for a bit?"
                data-testid="talk-words"
              />
              <p className="text-sm text-muted-foreground">A line to read aloud. It’s never sent. Clear it to use the suggested words.</p>
            </div>
            <div className="space-y-2">
              <Question htmlFor={`${id}-region`}>Show these helplines first</Question>
              <select id={`${id}-region`} className={FIELD} value={talkRegion ?? ''} onChange={(e) => update({ talkRegion: e.target.value || undefined })} data-testid="talk-region">
                <option value="">No preference</option>
                {regions.map((region) => <option key={region}>{region}</option>)}
              </select>
              <p className="text-sm text-muted-foreground">All numbers stay available. No location access needed.</p>
            </div>
            <WritingStatus />
            <Submit onPress={async () => { if (await waitForSave()) onOpenChange(false) }} testId="talk-done">Done</Submit>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}