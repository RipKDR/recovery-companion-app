import { useCallback, useMemo, useState } from 'react'
import { Plus, Sparkles } from 'lucide-react'
import { RowButton, RowGlyph } from '@/components/ui/section'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useRecoveryStore } from '@/store'
import { SceneEditor } from './SceneEditor'
import { ScenePlayer } from './ScenePlayer'
import { toSceneView, type SceneView } from './scene-data'

const LABEL = 'font-mono text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground'

const sceneDetail = (scene: SceneView) => {
  const parts = [scene.description, scene.triggers.slice(0, 3).join(', ')].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : `${scene.actions.length} ${scene.actions.length === 1 ? 'step' : 'steps'}`
}

/** One scene, one tap to start it. A row, so there is no button inside a clickable card. */
function SceneRow({ scene, now, onOpen }: { scene: SceneView; now?: boolean; onOpen: (id: string) => void }) {
  return (
    <RowButton
      onClick={() => onOpen(scene.id)}
      testId={`scene-row-${scene.id}`}
      leading={
        <RowGlyph strong={now}>
          <Sparkles className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
        </RowGlyph>
      }
      title={scene.label}
      detail={sceneDetail(scene)}
      trailing={
        <span className="shrink-0 font-mono text-[0.6875rem] tracking-[0.06em] text-muted-foreground">
          {now ? 'now' : scene.usageCount > 0 ? `used ${scene.usageCount}×` : 'start'}
        </span>
      }
    />
  )
}

interface SceneQuickAccessProps {
  /** "row" is a Home row among the other ways to reach for support; "inline" is a plain button. */
  variant?: 'inline' | 'row'
}

/** "I'm in a scene": opens the scenes sheet, then the scene player or the scene editor. */
export function SceneQuickAccess({ variant = 'inline' }: SceneQuickAccessProps) {
  const [playingSceneId, setPlayingSceneId] = useState<string | null>(null)
  const [isPlayerOpen, setIsPlayerOpen] = useState(false)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  // Each change gets its own session, so the editor reads the scene fresh every time.
  const [editing, setEditing] = useState<{ id: string; session: number } | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const recoveryScenes = useRecoveryStore((state) => state.recoveryScenes)
  const getActiveRecoveryScenes = useRecoveryStore((state) => state.getActiveRecoveryScenes)
  const getScenesForTime = useRecoveryStore((state) => state.getScenesForTime)

  // recoveryScenes is a dependency so the lists refresh when a scene is created or used.
  const activeScenes = useMemo(() => getActiveRecoveryScenes().map(toSceneView), [getActiveRecoveryScenes, recoveryScenes])
  const suggestedScenes = useMemo(
    () => getScenesForTime(new Date()).map(toSceneView),
    // isSheetOpen re-evaluates the time match each time the sheet opens.
    [getScenesForTime, recoveryScenes, isSheetOpen],
  )

  const editingScene = useMemo(() => {
    const stored = editing ? recoveryScenes?.[editing.id] : undefined
    return stored ? toSceneView(stored) : undefined
  }, [editing, recoveryScenes])

  const startEdit = useCallback((sceneId: string) => {
    setEditing((current) => ({ id: sceneId, session: (current?.session ?? 0) + 1 }))
    setIsEditOpen(true)
  }, [])

  // After saving, the list comes back with the scene in it.
  const showList = useCallback(() => setIsSheetOpen(true), [])

  const otherScenes = useMemo(
    () => activeScenes.filter((scene) => !suggestedScenes.some((suggested) => suggested.id === scene.id)),
    [activeScenes, suggestedScenes],
  )

  // The original also called activateScene here, so every use logged two usages. The player activates once.
  const openScene = useCallback((sceneId: string) => {
    setPlayingSceneId(sceneId)
    setIsPlayerOpen(true)
    setIsSheetOpen(false)
  }, [])

  return (
    <>
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetTrigger asChild>
          {variant === 'row' ? (
            <RowButton
              leading={
                <RowGlyph>
                  <Sparkles className="h-[1.125rem] w-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
                </RowGlyph>
              }
              title="I'm in a scene"
              detail="A plan for the moment you're in"
              testId="home-scene"
            />
          ) : (
            <button
              type="button"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-foreground px-5 text-[0.9375rem] font-semibold text-background transition-transform duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              data-testid="button-scene"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              I'm in a scene
            </button>
          )}
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="flex max-h-[88dvh] flex-col rounded-t-[1.75rem] border-border/80 bg-background px-0 pb-0 pt-0"
        >
          <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-6">
            <p className={LABEL}>Scenes</p>
            <SheetTitle className="mt-1 text-2xl font-bold tracking-[-0.02em] text-foreground">Which one are you in?</SheetTitle>
            <SheetDescription className="mt-1 text-base text-muted-foreground">
              Pick the closest. It walks you through the steps you set up.
            </SheetDescription>

            {suggestedScenes.length > 0 && (
              <section className="mt-6" aria-labelledby="scenes-now">
                <h3 id="scenes-now" className={LABEL}>
                  Likely right now
                </h3>
                <ul className="mt-1">
                  {suggestedScenes.map((scene) => (
                    <li key={scene.id}>
                      <SceneRow scene={scene} now onOpen={openScene} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {otherScenes.length > 0 && (
              <section className="mt-6" aria-labelledby="scenes-all">
                <h3 id="scenes-all" className={LABEL}>
                  {suggestedScenes.length > 0 ? 'Your other scenes' : 'Your scenes'}
                </h3>
                <ul className="mt-1">
                  {otherScenes.map((scene) => (
                    <li key={scene.id}>
                      <SceneRow scene={scene} onOpen={openScene} />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {activeScenes.length === 0 && (
              <p className="mt-6 max-w-sm text-[0.9375rem] leading-relaxed text-muted-foreground">
                No scenes yet. A scene is a plan for one situation you know is risky for you, made on a steady day.
              </p>
            )}

            <div className="mt-6 border-t border-border/80 pt-2">
              <RowButton
                onClick={() => {
                  setIsSheetOpen(false)
                  setIsEditorOpen(true)
                }}
                testId="button-create-scene"
                leading={
                  <RowGlyph>
                    <Plus className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                  </RowGlyph>
                }
                title={activeScenes.length === 0 ? 'Set up your first scene' : 'Set up another scene'}
              />
            </div>
          </div>
        </SheetContent>
      </Sheet>
      {playingSceneId && (
        // Stays mounted after closing, so the sheet can slide away; the last scene id is kept until the next one.
        <ScenePlayer sceneId={playingSceneId} open={isPlayerOpen} onOpenChange={setIsPlayerOpen} onEdit={startEdit} />
      )}
      <SceneEditor open={isEditorOpen} onOpenChange={setIsEditorOpen} onSaved={showList} />
      {editing && editingScene && (
        <SceneEditor
          key={`${editing.id}-${editing.session}`}
          scene={editingScene}
          open={isEditOpen}
          onOpenChange={setIsEditOpen}
          onSaved={showList}
        />
      )}
    </>
  )
}

export default SceneQuickAccess
