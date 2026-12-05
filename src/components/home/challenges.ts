// Daily challenges from /content/challenges.json, picked by weekday theme.
export interface Challenge {
  id: string
  theme: string
  [key: string]: unknown
}

export interface ChallengeTheme {
  name: string
  icon: string
  color: string
  description: string
}

let challengesCache: Challenge[] | undefined
let themesCache: Record<string, ChallengeTheme> | undefined

function isChallenge(value: unknown): value is Challenge {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'theme' in value &&
    typeof value.theme === 'string'
  )
}

function isTheme(value: unknown): value is ChallengeTheme {
  return typeof value === 'object' && value !== null && 'name' in value && typeof value.name === 'string'
}

async function loadChallenges() {
  if (!challengesCache || !themesCache) {
    try {
      const data: unknown = await (await fetch('/content/challenges.json')).json()
      const challenges = typeof data === 'object' && data !== null && 'challenges' in data ? data.challenges : []
      const themes = typeof data === 'object' && data !== null && 'themes' in data ? data.themes : {}
      challengesCache = Array.isArray(challenges) ? challenges.filter(isChallenge) : []
      themesCache = {}
      if (typeof themes === 'object' && themes !== null) {
        for (const [key, theme] of Object.entries(themes)) if (isTheme(theme)) themesCache[key] = theme
      }
    } catch (error) {
      console.error('Failed to load challenges:', error)
      challengesCache = []
      themesCache = {}
    }
  }
  return { challenges: challengesCache ?? [], themes: themesCache ?? {} }
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

/** Today's challenge: the weekday's theme, rotated by day of year. */
export async function getTodaysChallenge(date = new Date()): Promise<Challenge | null> {
  const { challenges } = await loadChallenges()
  const themed = challenges.filter((challenge) => challenge.theme === WEEKDAYS[date.getDay()])
  if (themed.length === 0) return null
  const startOfYear = new Date(date.getFullYear(), 0, 0)
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24))
  return themed[dayOfYear % themed.length]
}

export async function getChallengeTheme(theme: string): Promise<ChallengeTheme | null> {
  const { themes } = await loadChallenges()
  return themes[theme] || null
}
