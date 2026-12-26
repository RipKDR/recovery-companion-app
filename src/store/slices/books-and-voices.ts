import { recordStreakActivity } from '@/lib/streaks'
import type { Slice } from '../slice-types'
import { longIdSuffix } from '../state'
import { stepAnswerKey } from '../step-answer-key'
import { blankBook } from '../step-books'

/** Step books on the shelf, and the voices people have left on the member's keytags. The recordings themselves are in lib/media. */
export const createBooksAndVoicesSlice: Slice<
  | 'setBookCover'
  | 'startNewBook'
  | 'saveBookAnswer'
  | 'deleteBook'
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
            answers: { ...book.answers, [stepAnswerKey(answer.stepNumber, answer.questionId)]: answer },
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
