import { useRef, useState, type ReactNode } from 'react'
import type { VoiceNote } from '@/store'
import type { KeytagSpec } from '@/components/home/keytags'
import type { Recording, VoicePlayer } from './useVoices'
import { VoiceList } from './VoiceList'

interface KeytagVoicesProps {
  id: string
  /** Hidden when there is nothing to list, so an empty tag shows only the way to ask. */
  title: string
  groups: { key: string; label?: string; notes: VoiceNote[] }[]
  player: VoicePlayer
  recordings: ReadonlyMap<string, Recording>
  tags: KeytagSpec[]
  stageId?: string | null
  children?: ReactNode
}

/** A titled run of voices in the keytag sheet. Holds focus when a row it had is moved or removed. */
export function KeytagVoices({ id, title, groups, player, recordings, tags, stageId, children }: KeytagVoicesProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [status, setStatus] = useState('')
  const listed = groups.some((group) => group.notes.length > 0)
  const gone = (message: string) => {
    setStatus(message)
    heading.current?.focus({ preventScroll: true })
  }
  return (
    <section aria-labelledby={id} data-testid={id}>
      <h2
        ref={heading}
        id={id}
        tabIndex={-1}
        className={listed || status ? 'text-[0.9375rem] font-semibold text-foreground focus:outline-none' : 'sr-only'}
      >
        {title}
      </h2>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">{status}</p>
      {groups.map((group) => (
        <div key={group.key}>
          {group.label && group.notes.length > 0 && <p className="mt-2 text-[0.8125rem] font-semibold text-muted-foreground">{group.label}</p>}
          <VoiceList notes={group.notes} player={player} recordings={recordings} tags={tags} stageId={stageId} onGone={gone} />
        </div>
      ))}
      {children}
    </section>
  )
}
