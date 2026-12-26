import { version } from '../../package.json'

// Never take an Error, its name, a URL or text from the member. This set dies on reload.
type Problem = 'Screen stopped' | 'App error' | 'Background task failed'
const problems = new Set<Problem>()

export function noteProblem(problem: Problem) {
  problems.add(problem)
}

export function problemReport() {
  return `App version: ${version}\nThis session: ${[...problems].join(', ') || 'No errors recorded'}`
}
