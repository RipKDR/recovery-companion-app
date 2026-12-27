/** What a member has not been shown yet. Pure: the self-check loads this in plain node. */
import { unlockedScenes, yearKey, sceneKey } from './scenes.ts'

export type UnlockItem =
  | { kind: 'keytag'; id: string }
  | { kind: 'scene'; id: string }
  | { kind: 'year'; id: string }
  | { kind: 'achievement'; id: string }

/**
 * Where moments count from. What was already reached is not news: on the first run with moments, after a restore, and
 * after the clean date is edited, everything reached is recorded silently. A moment is for time passing and things done.
 */
export const BASELINE = 'seen-baseline'
export const baselined = (records: Record<string, unknown>, cleanDate: string | undefined) => {
  const record = records[BASELINE] as { cleanDate?: string } | undefined
  return record !== undefined && record.cleanDate === cleanDate
}
export const seenKey = ({ kind, id }: UnlockItem) => `seen-${kind}-${id}`

interface Reached {
  /** The newest keytag earned, if any. The ones under it are already on the ring. */
  keytag: string | undefined
  records: Record<string, unknown>
  achievements: Record<string, unknown>
}

export function reachedItems({ keytag, records, achievements }: Reached): UnlockItem[] {
  const years = Object.keys(records).filter((key) => key.startsWith(yearKey(0).slice(0, -1)))
  return [
    ...(keytag ? [{ kind: 'keytag' as const, id: keytag }] : []),
    // Newest first: it is the one shown large.
    ...unlockedScenes(records).map((scene) => ({ kind: 'scene' as const, id: scene.id as string })).reverse(),
    ...years.map((key) => ({ kind: 'year' as const, id: key.slice(sceneKey('year-').length) })),
    ...Object.keys(achievements).map((id) => ({ kind: 'achievement' as const, id })),
  ]
}

export function freshItems(reached: Reached): UnlockItem[] {
  const { records } = reached
  return reachedItems(reached).filter(
    // A keytag picked up off the ring before this existed has been seen too.
    (item) => !records[seenKey(item)] && !(item.kind === 'keytag' && records[`keytag-${item.id}`]),
  )
}
