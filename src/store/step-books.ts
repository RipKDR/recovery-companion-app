import type { RecoveryData } from './state'
import { rekeyStepAnswers } from './step-answer-key'
import type { BookCover, StepAnswer, StepBook } from './types'

/** The book every member already has. Fixed, so answers from before there were books, or an old backup, belong to it. */
export const FIRST_BOOK = 'book-1'

type Books = Pick<RecoveryData, 'stepAnswers' | 'lastStepQuestion' | 'stepBooks' | 'openBookId'>

export const DEFAULT_COVER: BookCover = { title: 'My step work', colour: 'graphite' }

export function blankBook(id: string, cover: BookCover = DEFAULT_COVER): StepBook {
  return { id, cover, startedAtISO: '', answers: {}, lastStepQuestion: {}, updatedAtISO: '' }
}

/**
 * Every book, oldest first, each with its own answers. The book being written lives in `stepAnswers`, where the rest of
 * the app reads it; the others keep theirs in `stepBooks`. Read books through here and that never shows.
 */
export function allBooks(state: Books): StepBook[] {
  const current: StepBook = {
    ...(state.stepBooks[state.openBookId] ?? blankBook(state.openBookId)),
    answers: state.stepAnswers,
    lastStepQuestion: state.lastStepQuestion,
  }
  const others = Object.values(state.stepBooks).filter((book) => book.id !== state.openBookId)
  // The first book has no start date of its own when it was begun before books existed, and sorts first.
  return [...others, current].sort((a, b) => a.startedAtISO.localeCompare(b.startedAtISO))
}

/** Every answer in every book, for things that only ever grow: a new book must never take anything back. */
export function everyStepAnswer(state: Pick<Books, 'stepAnswers' | 'stepBooks'>): StepAnswer[] {
  return [state.stepAnswers, ...Object.values(state.stepBooks).map((book) => book.answers)].flatMap((answers) => Object.values(answers))
}

function mergeAnswers(local: StepBook['answers'], incoming: StepBook['answers'], conflicts: StepBook['answers']): StepBook['answers'] {
  const merged = { ...rekeyStepAnswers(local) }
  for (const [key, answer] of Object.entries(rekeyStepAnswers(incoming))) {
    const mine = merged[key]
    const incomingWins = !mine || Date.parse(answer.updatedAtISO) > Date.parse(mine.updatedAtISO)
    // Legacy answers have no round history and retain the existing newer-edit-wins restore rule.
    if (mine && (answer.round || (answer.questionText && mine.questionText)) && mine.answer !== answer.answer) {
      const other = incomingWins ? mine : answer
      if (other.answer.trim()) conflicts[key] = other
    }
    if (incomingWins) merged[key] = answer
  }
  return merged
}

function mergeSignoffs(
  mine: StepBook['signoffs'],
  theirs: StepBook['signoffs'],
): StepBook['signoffs'] {
  // This phone's own mark for a step wins; a restore only fills steps not yet marked here.
  const merged = { ...theirs, ...mine }
  return Object.keys(merged).length > 0 ? merged : undefined
}

/** Book by book, so an old backup's answers go back to the book they were written in, never into a newer one. */
export function mergeBooks(local: Books, data: Partial<RecoveryData>): Books {
  if (!data.stepAnswers && !data.stepBooks) {
    // Callers hand us the whole store; return only the books keys so spreading this never clobbers their other fields.
    const { stepAnswers, lastStepQuestion, stepBooks, openBookId } = local
    return { stepAnswers, lastStepQuestion, stepBooks, openBookId }
  }
  const incomingOpen = data.openBookId ?? FIRST_BOOK
  const incoming: Record<string, StepBook> = { ...data.stepBooks }
  incoming[incomingOpen] = {
    ...(incoming[incomingOpen] ?? blankBook(incomingOpen)),
    answers: data.stepAnswers ?? {},
    lastStepQuestion: data.lastStepQuestion ?? {},
  }
  const untouched = Object.keys(local.stepAnswers).length === 0 && Object.keys(local.stepBooks).length === 0
  const openBookId = untouched ? incomingOpen : local.openBookId

  const merged: Record<string, StepBook> = Object.fromEntries(allBooks(local).map((book) => [book.id, book]))
  const conflicts = new Map<string, StepBook['answers']>()
  if (untouched && openBookId !== local.openBookId) delete merged[local.openBookId]
  for (const book of Object.values(incoming)) {
    const mine = merged[book.id]
    if (!mine) {
      merged[book.id] = { ...book, answers: rekeyStepAnswers(book.answers) }
      continue
    }
    const newer = book.updatedAtISO > mine.updatedAtISO ? book : mine
    const otherAnswers: StepBook['answers'] = {}
    merged[book.id] = {
      ...newer,
      startedAtISO: mine.startedAtISO || book.startedAtISO,
      answers: mergeAnswers(mine.answers, book.answers, otherAnswers),
      lastStepQuestion: { ...book.lastStepQuestion, ...mine.lastStepQuestion },
      signoffs: mergeSignoffs(mine.signoffs, book.signoffs),
    }
    if (Object.keys(otherAnswers).length) conflicts.set(book.id, otherAnswers)
  }
  // A different answer at the same key must not become a new round on an automatic sponsor link.
  for (const [bookId, answers] of conflicts) {
    for (const [key, answer] of Object.entries(answers)) {
      for (let n = 1; ; n++) {
        const id = `${bookId}:restored:${n}`
        if (id === openBookId) continue
        const saved = merged[id]?.answers[key]
        if (saved && saved.answer === answer.answer && saved.updatedAtISO === answer.updatedAtISO) break
        if (saved) continue
        const book = merged[id] ?? blankBook(id, { ...DEFAULT_COVER, title: 'Restored answers' })
        merged[id] = { ...book, answers: { ...book.answers, [key]: answer } }
        break
      }
    }
  }
  const open = merged[openBookId] ?? blankBook(openBookId)
  const stepBooks = { ...merged }
  // A first book nobody has dressed or added to stays implicit, as it was before.
  if (Object.keys(stepBooks).length === 1 && !open.updatedAtISO && !open.signoffs) delete stepBooks[openBookId]
  else stepBooks[openBookId] = { ...open, answers: {}, lastStepQuestion: {} }
  return { stepAnswers: open.answers, lastStepQuestion: open.lastStepQuestion, stepBooks, openBookId }
}
