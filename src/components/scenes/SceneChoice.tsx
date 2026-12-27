import { Check } from 'lucide-react'
import { SCENES, sceneToShow, unlockedScenes, yearsAdded } from '@/lib/scenes'
import { cn } from '@/lib/utils'
import { useRecoveryStore } from '@/store'
import { SceneArt } from './SceneArt'

const TILE = 'relative flex min-w-0 flex-col items-center gap-1 rounded-2xl p-1 text-center text-[0.8125rem] font-medium leading-tight [overflow-wrap:anywhere]'
const PICK = 'border-2 border-transparent transition-transform duration-150 active:scale-[0.97] aria-pressed:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const FRAME = 'grid aspect-[3/4] w-full place-items-center overflow-hidden rounded-xl border border-border bg-background'

/** The background: the newest one unlocked, any one kept, or none. What isn't reached yet shows only when it opens. */
export function SceneChoice({ onPick, autoFocus }: { onPick: (scene: string | undefined) => void; autoFocus?: boolean }) {
  const choice = useRecoveryStore((s) => s.settings.scene)
  const records = useRecoveryStore((s) => s.celebratedMilestones) ?? {}
  const unlocked = unlockedScenes(records)
  const newest = sceneToShow(undefined, records)
  const years = yearsAdded(records)
  // A kept scene that isn't here (from another phone's settings) reads as following, which is what shows.
  const chosen = choice === 'none' || unlocked.some((scene) => scene.id === choice) ? choice : undefined

  const tile = (value: string | undefined, name: string, picture: typeof newest) => {
    const on = chosen === value
    return (
      <button key={value ?? 'newest'} type="button" aria-pressed={on} autoFocus={autoFocus && on} onClick={() => onPick(value)} data-testid={`scene-${value ?? 'newest'}`} className={cn(TILE, PICK)}>
        <span className={`${FRAME} [content-visibility:auto]`}>{picture && <SceneArt id={picture} years={years} className="scene-bold size-full" />}</span>
        {name}
        {on && (
          <span aria-hidden="true" className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-foreground text-background">
            <Check className="size-3.5" strokeWidth={3} />
          </span>
        )}
      </button>
    )
  }

  return (
    <div role="group" aria-label="Background" data-testid="scene-choice">
      <p className="mb-2 text-[0.9375rem] font-semibold text-foreground/85">Background</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,6rem),1fr))] gap-2">
        {tile(undefined, 'Newest', newest)}
        {tile('none', 'None', null)}
        {[...unlocked].reverse().map((scene) => tile(scene.id, scene.name, scene.id))}
        {SCENES.filter((scene) => !records[`scene-${scene.id}`]).map((scene) => (
          <div key={scene.id} className={cn(TILE, 'border-2 border-transparent text-muted-foreground')} data-testid={`scene-locked-${scene.id}`}>
            <span className={cn(FRAME, 'border-2 border-dashed px-1')}>Opens at {scene.days} {scene.days === 1 ? 'day' : 'days'}</span>
            {scene.name}
          </div>
        ))}
      </div>
    </div>
  )
}
