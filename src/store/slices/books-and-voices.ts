import { recordStreakActivity } from '@/lib/streaks'
import type { Slice } from '../slice-types'
import { longIdSuffix } from '../state'
import { stepAnswerKey } from '../step-answer-key'
import { blankBook } from '../step-books'
import type { StepAnswer } from '../types'

/** Step books on the shelf, and the voices people have left on the member's keytags. The recordings themselves are in lib/media. */
export const createBooksAndVoicesSlice: Slice<
  | 'setBookCover'
  | 'startNewBook'
  | 'saveBookAnswer'
  | 'deleteBook'
  | 'setStepSignoff'
  | 'recordQuestionTexts'
  | 'addVoiceNote'
  | 'updateVoiceNote'
  | 'removeVoiceNote'
  | 'setVoiceLink'
  | 'removeVoiceLink'
> = (set, get) => ({
  setBookCover: (id, cover) =>
    set((state) => ({
      stepBooks: {
        ...state.stepBooks,
        [id]: { ...(state.stepBooks[id] ?? blankBook(id)), cover, updatedAtISO: new Date().toISOString() },
      },
    })),

  startNewBook: (cover) => {
    const id = `book_${Date.now()}_${longIdSuffix()}`
    const nowISO = new Date().toISOString()
    // One update: the finished book reaches the shelf in the same write that opens the empty one.
    set((state) => ({
      stepBooks: {
        ...state.stepBooks,
        [state.openBookId]: {
          ...(state.stepBooks[state.openBookId] ?? blankBook(state.openBookId)),
          answers: state.stepAnswers,
          lastStepQuestion: state.lastStepQuestion,
          updatedAtISO: nowISO,
        },
        [id]: { ...blankBook(id, cover), startedAtISO: nowISO, updatedAtISO: nowISO },
      },
      openBookId: id,
      stepAnswers: {},
      lastStepQuestion: {},
      // Those keys named answers in the book just closed. Nothing in the new one has been shared.
      sponsorLink: state.sponsorLink?.reviewedOnly ? { ...state.sponsorLink, sharedAnswerKeys: [] } : state.sponsorLink,
    }))
    return id
  },

  saveBookAnswer: (id, answer) => {
    if (id === get().openBookId) return get().saveStepAnswer(answer)
    set((state) => {
      const book = state.stepBooks[id]
      if (!book) return state
      return {
        stepBooks: {
          ...state.stepBooks,
          [id]: {
            ...book,
            answers: { ...book.answers, [stepAnswerKey(answer.stepNumber, answer.questionId, answer.round ?? 1)]: answer },
            lastStepQuestion: { ...book.lastStepQuestion, [answer.stepNumber]: answer.questionId },
          },
        },
        streaks: { ...state.streaks, stepWork: recordStreakActivity(state.streaks.stepWork, new Date().toISOString()) },
      }
    })
  },

  deleteBook: (id) =>
    set((state) => {
      // The book being written cannot be taken off the shelf.
      if (id === state.openBookId) return state
      const { [id]: _removed, ...stepBooks } = state.stepBooks
      return { stepBooks }
    }),

  setStepSignoff: (id, stepNumber, signoff) => {
    const state = get()
    const book = state.stepBooks[id] ?? (id === state.openBookId ? blankBook(id) : undefined)
    if (!book) return
    const current = book.signoffs?.[stepNumber]
    if (!signoff && !current) return
    if (signoff && current?.name === signoff.name && current.dateISO === signoff.dateISO) return
    const signoffs = { ...book.signoffs }
    if (signoff) signoffs[stepNumber] = signoff
    else delete signoffs[stepNumber]
    set({
      stepBooks: {
        ...state.stepBooks,
        [id]: {
          ...book,
          signoffs: Object.keys(signoffs).length > 0 ? signoffs : undefined,
          updatedAtISO: new Date().toISOString(),
        },
      },
    })
  },

  recordQuestionTexts: (id, stepNumber, prompts) => {
    const state = get()
    // Stored with each answer, not in a migration: questions load separately from saved data.
    const filled = (answers: Record<string, StepAnswer>): Record<string, StepAnswer> | null => {
      let changed = false
      const next = { ...answers }
      for (const [key, answer] of Object.entries(answers)) {
        if (answer.stepNumber !== stepNumber || answer.questionText) continue
        const text = prompts[answer.questionId]
        if (!text) continue
        next[key] = { ...answer, questionText: text }
        changed = true
      }
      return changed ? next : null
    }
    if (id === state.openBookId) {
      const next = filled(state.stepAnswers)
      if (next) set({ stepAnswers: next })
      return
    }
    const book = state.stepBooks[id]
    if (!book) return
    const next = filled(book.answers)
    if (next) set({ stepBooks: { ...state.stepBooks, [id]: { ...book, answers: next } } })
  },

  addVoiceNote: (note) => {
    const id = `voice_${Date.now()}_${longIdSuffix()}`
    const nowISO = new Date().toISOString()
    set((state) => ({ voiceNotes: { ...state.voiceNotes, [id]: { ...note, id, receivedAtISO: nowISO, updatedAtISO: nowISO } } }))
    return id
  },

  updateVoiceNote: (id, updates) => {
    const note = get().voiceNotes[id]
    if (!note) return
    set((state) => ({ voiceNotes: { ...state.voiceNotes, [id]: { ...note, ...updates, updatedAtISO: new Date().toISOString() } } }))
  },

  removeVoiceNote: (id) =>
    set((state) => {
      const { [id]: _removed, ...voiceNotes } = state.voiceNotes
      return { voiceNotes }
    }),

  setVoiceLink: (link) => set((state) => ({ voiceLinks: { ...state.voiceLinks, [link.id]: link } })),

  removeVoiceLink: (id) =>
    set((state) => {
      const { [id]: _removed, ...voiceLinks } = state.voiceLinks
      return { voiceLinks }
    }),
})
