import { useLocation } from 'wouter'
import { OFF_LIMITS } from '@/components/colour/ink'
import { sceneToShow, yearsAdded } from '@/lib/scenes'
import { useRecoveryStore } from '@/store'
import { SceneArt } from './SceneArt'

/** Pages that stay plain: help in a crisis, a phone in a meeting, and the garden, which is its own picture. */
const PLAIN = /^\/(emergency|room|garden)(\/|$)/

/** The scene behind the app, or null when there is none to show. */
export function useScene() {
  const choice = useRecoveryStore((s) => s.settings.scene)
  const discreet = useRecoveryStore((s) => s.settings.discreetMode)
  const onboarded = useRecoveryStore((s) => s.onboardingComplete)
  const records = useRecoveryStore((s) => s.celebratedMilestones)
  const [location] = useLocation()
  if (discreet || !onboarded || OFF_LIMITS.test(location) || PLAIN.test(location)) return null
  const id = sceneToShow(choice, records ?? {})
  return id ? { id, years: yearsAdded(records ?? {}) } : null
}

/** Behind everything and still, so it costs one paint. Cards and buttons stay solid on top of it. */
export function Backdrop() {
  const scene = useScene()
  if (!scene) return null
  return (
    // Placed by its own style: if the stylesheet never arrives it must still stay behind the page, not push it down.
    <div style={{ position: 'fixed', zIndex: -10, pointerEvents: 'none', willChange: 'transform' }} className="scene-behind inset-x-0 top-0 h-[100lvh]" data-testid="backdrop">
      <SceneArt id={scene.id} years={scene.years} className="size-full" />
    </div>
  )
}
