import type { HomeSectionPref } from '@/store/types'

export type HomeSectionId = 'words' | 'jft' | 'meetings' | 'garden' | 'today' | 'people' | 'steps'

export const HOME_SECTIONS: Record<HomeSectionId, string> = {
  words: 'Your words',
  jft: 'Just for Today',
  meetings: 'Meetings',
  garden: 'Your garden',
  today: 'Check-ins',
  people: 'People',
  steps: 'Step work',
}

export type HomeLayout = (HomeSectionPref & { id: HomeSectionId })[]

const DEFAULT_ORDER: readonly HomeSectionId[] = ['words', 'jft', 'meetings', 'garden', 'today', 'people', 'steps']

/** Never on Home on a shared phone, so not offered there either. */
export const NOT_WHEN_DISCREET: readonly HomeSectionId[] = ['words', 'jft', 'garden']

const isSection = (id: unknown): id is HomeSectionId => typeof id === 'string' && Object.hasOwn(HOME_SECTIONS, id)

/** The saved arrangement, repaired: unknown and repeated parts go, and a part added in a later version sits after its usual neighbour. */
export function homeLayout(saved: unknown): HomeLayout {
  const layout: HomeLayout = []
  for (const item of Array.isArray(saved) ? saved : []) {
    if (isSection(item?.id) && !layout.some(({ id }) => id === item.id)) layout.push({ id: item.id, shown: item.shown !== false })
  }
  DEFAULT_ORDER.forEach((id, index) => {
    if (layout.some((item) => item.id === id)) return
    const after = layout.findIndex((item) => item.id === DEFAULT_ORDER[index - 1])
    layout.splice(after < 0 ? layout.length : after + 1, 0, { id, shown: id !== 'words' })
  })
  return layout
}

export function moveSection(layout: HomeLayout, id: HomeSectionId, by: -1 | 1): HomeLayout {
  const from = layout.findIndex((item) => item.id === id)
  const to = from + by
  if (from < 0 || to < 0 || to >= layout.length) return layout
  const next = [...layout]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

export const HOME_PRESETS: readonly { id: string; label: string; order: readonly HomeSectionId[] }[] = [
  { id: 'everything', label: 'Everything', order: ['jft', 'meetings', 'garden', 'today', 'people', 'steps'] },
  { id: 'new', label: 'New here', order: ['people', 'meetings', 'jft', 'garden', 'today'] },
  { id: 'steps', label: 'Working my steps', order: ['steps', 'today', 'jft', 'people', 'meetings', 'garden'] },
  { id: 'simple', label: 'Keep it simple', order: ['jft', 'meetings', 'people'] },
]

/** Puts the preset's parts first and hides the rest. The member's own words stay as they had them, at the top. */
export function applyPreset(layout: HomeLayout, order: readonly HomeSectionId[]): HomeLayout {
  const words = layout.find((item) => item.id === 'words') ?? { id: 'words' as const, shown: false }
  const rest = layout.filter((item) => item.id !== 'words' && !order.includes(item.id))
  return [words, ...order.map((id) => ({ id, shown: true })), ...rest.map(({ id }) => ({ id, shown: false }))]
}
