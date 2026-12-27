/** Calm backgrounds earned by clean time. Pure: the self-check loads this in plain node. */
export const SCENES = [
  { id: 'first-light', days: 1, name: 'First light' },
  { id: 'still-water', days: 7, name: 'Still water' },
  { id: 'low-hills', days: 30, name: 'Low hills' },
  { id: 'clear-night', days: 60, name: 'Clear night' },
  { id: 'gum-trees', days: 90, name: 'Gum trees' },
  { id: 'headland', days: 180, name: 'Headland' },
  { id: 'red-ranges', days: 270, name: 'Red ranges' },
  { id: 'blue-mountains', days: 365, name: 'Blue mountains' },
  { id: 'wattle', days: 548, name: 'Wattle' },
  { id: 'salt-lake', days: 730, name: 'Salt lake' },
  { id: 'river-of-stars', days: 1095, name: 'River of stars' },
] as const

export type SceneId = (typeof SCENES)[number]['id']

/** A record of something unlocked, kept in `celebratedMilestones`. Only ever added to, so a new clean date takes nothing. */
export const sceneKey = (id: string) => `scene-${id}`
export const yearKey = (year: number) => `scene-year-${year}`

/** Every key this many clean days have reached: the scenes, then a small addition each year after the third. */
export function sceneKeysReached(days: number): string[] {
  const keys: string[] = SCENES.filter((scene) => days >= scene.days).map((scene) => sceneKey(scene.id))
  for (let year = 4; days >= Math.floor(year * 365.25); year++) keys.push(yearKey(year))
  return keys
}

export const unlockedScenes = (records: Record<string, unknown>) => SCENES.filter((scene) => records[sceneKey(scene.id)])

export const yearsAdded = (records: Record<string, unknown>) =>
  Object.keys(records).filter((key) => key.startsWith('scene-year-')).length

/** The scene behind the app: the one kept if it is unlocked, none, or else the newest. */
export function sceneToShow(choice: unknown, records: Record<string, unknown>): SceneId | null {
  if (choice === 'none') return null
  const unlocked = unlockedScenes(records)
  return (unlocked.find((scene) => scene.id === choice) ?? unlocked.at(-1))?.id ?? null
}
