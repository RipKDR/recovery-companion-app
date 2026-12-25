import { longIdSuffix } from '../state'
import type { Slice } from '../slice-types'
import type { DailyNote, FoundKeepsake, Reflection } from '../types'

const trimmed = (text: string | undefined) => text?.trim() || undefined

/** What a member keeps for themselves: reflections, daily notes, their figure and its keepsakes. Nothing here touches the network. */
export const createKeepingSlice: Slice<
  | 'setReflectionDraft'
  | 'saveReflection'
  | 'deleteReflection'
  | 'setDailyNote'
  | 'deleteDailyNote'
  | 'setAvatar'
  | 'findKeepsakes'
  | 'markKeepsakesSeen'
  | 'addToGarden'
  | 'plant'
  | 'removeStandingTree'
  | 'markReadingOpened'
  | 'setRoom'
> = (set, get) => ({
  setReflectionDraft: (key, draft) =>
    set((state) => {
      const reflectionDrafts = { ...state.reflectionDrafts }
      if (draft) reflectionDrafts[key] = draft
      else delete reflectionDrafts[key]
      return { reflectionDrafts }
    }),

  saveReflection: (key) => {
    const { reflectionDrafts, reflections } = get()
    const draft = reflectionDrafts[key]
    const spoke = trimmed(draft?.spoke)
    if (!draft || !spoke) return null
    const editingId = key.startsWith('edit:') ? key.slice(5) : undefined
    const nowISO = new Date().toISOString()
    const id = editingId ?? `reflection_${Date.now()}_${longIdSuffix()}`
    const saved: Reflection = {
      id,
      date: draft.date,
      spoke,
      share: trimmed(draft.share),
      label: trimmed(draft.label),
      meetingId: draft.meetingId,
      meetingName: draft.meetingName,
      createdAtISO: reflections[id]?.createdAtISO ?? nowISO,
      updatedAtISO: nowISO,
    }
    // One update, so the saved words and the cleared draft reach storage together.
    set((state) => {
      const { [key]: _finished, ...drafts } = state.reflectionDrafts
      return { reflections: { ...state.reflections, [id]: saved }, reflectionDrafts: drafts }
    })
    return id
  },

  deleteReflection: (id) =>
    set((state) => {
      const { [id]: _removed, ...reflections } = state.reflections
      const { [`edit:${id}`]: _draft, ...reflectionDrafts } = state.reflectionDrafts
      return { reflections, reflectionDrafts }
    }),

  setDailyNote: (date, updates) =>
    set((state) => {
      const note: DailyNote = { ...state.dailyNotes[date], ...updates, date, updatedAtISO: new Date().toISOString() }
      const { [date]: _previous, ...others } = state.dailyNotes
      const written = [note.readingTitle, note.share, note.reflection].some(trimmed)
      return { dailyNotes: written ? { ...others, [date]: note } : others }
    }),

  deleteDailyNote: (date) =>
    set((state) => {
      const { [date]: _removed, ...dailyNotes } = state.dailyNotes
      return { dailyNotes }
    }),

  setAvatar: (avatar) => set({ avatar }),

  // These two run by themselves, so they call set only when something changed. Every set writes the whole store, even one
  // that returns the same state, and an idle window would put its old copy over what another window saved.
  findKeepsakes: (ids) => {
    const { keepsakes } = get()
    const fresh = ids.filter((id) => !Object.hasOwn(keepsakes, id))
    if (fresh.length === 0) return
    const foundAtISO = new Date().toISOString()
    const found: Record<string, FoundKeepsake> = Object.fromEntries(fresh.map((id) => [id, { id, foundAtISO }]))
    set({ keepsakes: { ...keepsakes, ...found } })
  },

  markKeepsakesSeen: () => {
    const all = Object.values(get().keepsakes)
    if (all.every((item) => item.seenAtISO)) return
    const seenAtISO = new Date().toISOString()
    set({ keepsakes: Object.fromEntries(all.map((item) => [item.id, item.seenAtISO ? item : { ...item, seenAtISO }])) })
  },

  addToGarden: ({ seeds = [], visitors = [] }) => {
    const { garden } = get()
    const newSeeds = seeds.filter((id) => !Object.hasOwn(garden.seeds, id))
    const newVisitors = visitors.filter((id) => !Object.hasOwn(garden.visitors, id))
    if (newSeeds.length === 0 && newVisitors.length === 0) return
    const now = new Date().toISOString()
    const dated = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, now]))
    set({ garden: { ...garden, seeds: { ...garden.seeds, ...dated(newSeeds) }, visitors: { ...garden.visitors, ...dated(newVisitors) } } })
  },

  plant: (plot, seed) =>
    set(({ garden }) => {
      const plots = Object.fromEntries(Object.entries(garden.plots).filter(([at, id]) => at !== String(plot) && id !== seed))
      if (seed) plots[plot] = seed
      return { garden: { ...garden, plots } }
    }),

  removeStandingTree: (id) => set(({ garden }) => ({ garden: { ...garden, standing: garden.standing.filter((tree) => tree.id !== id) } })),

  markReadingOpened: (date) => {
    const { readingDays } = get()
    if (!readingDays.includes(date)) set({ readingDays: [...readingDays, date] })
  },

  setRoom: (room) => set({ room }),
})
