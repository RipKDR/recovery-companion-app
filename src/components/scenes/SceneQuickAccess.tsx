import { useCallback, useMemo, useState } from 'react'
import { Clock, Play, Sparkles } from 'lucide-react'
import { RowButton, RowGlyph } from '@/components/home/HomeSection'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useRecoveryStore } from '@/store'
import { SceneEditor } from './SceneEditor'
import { ScenePlayer } from './ScenePlayer'
import { toSceneView, type SceneView } from './scene-data'

function TriggerChips({ scene }: { scene: SceneView }) {
  return (
    <div className="flex flex-wrap gap-1 mb-2">
      {scene.triggers.slice(0, 3).map((trigger, index) => (
        <Badge key={index} variant="outline" className="text-xs">
          {trigger}
        </Badge>
      ))}
    </div>
  )
}

interface SceneQuickAccessProps {
  /** "row" is a Home row among the other ways to reach for support; "inline" is a plain button. */
  variant?: 'inline' | 'row'
}

/** "I'm in a scene": opens the scenes sheet, then the scene player or the scene editor. */
export function SceneQuickAccess({ variant = 'inline' }: SceneQuickAccessProps) {
  const [playingSceneId, setPlayingSceneId] = useState<string | null>(null)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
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

  // The original also called activateScene here, so every use logged two usages. The player activates once.
  const openScene = useCallback((sceneId: string) => {
    setPlayingSceneId(sceneId)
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
            <Button>
              <Sparkles className="h-5 w-5 mr-2" />
              I'm in a scene
            </Button>
          )}
        </SheetTrigger>
        <SheetContent side="bottom" className="h-[80vh]">
          <SheetHeader>
            <SheetTitle>Recovery Scenes</SheetTitle>
            <SheetDescription>Select a scene that matches your current situation</SheetDescription>
          </SheetHeader>
          <div className="mt-6 space-y-6 overflow-y-auto">
            {suggestedScenes.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="h-4 w-4 text-primary" />
                  <h3 className="font-semibold">Suggested for Right Now</h3>
                </div>
                <div className="space-y-2">
                  {suggestedScenes.map((scene) => (
                    <Card
                      key={scene.id}
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => openScene(scene.id)}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <CardTitle className="text-base">{scene.label}</CardTitle>
                          <Badge variant="default">Suggested</Badge>
                        </div>
                        {scene.description && <CardDescription className="text-sm">{scene.description}</CardDescription>}
                      </CardHeader>
                      <CardContent>
                        <TriggerChips scene={scene} />
                        <Button variant="default" size="sm" className="w-full">
                          <Play className="h-4 w-4 mr-2" />
                          Use This Scene
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {activeScenes.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3">All Active Scenes</h3>
                <div className="space-y-2">
                  {activeScenes
                    .filter((scene) => !suggestedScenes.find((suggested) => suggested.id === scene.id))
                    .map((scene) => (
                      <Card
                        key={scene.id}
                        className="cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => openScene(scene.id)}
                      >
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base">{scene.label}</CardTitle>
                          {scene.description && <CardDescription className="text-sm">{scene.description}</CardDescription>}
                        </CardHeader>
                        <CardContent>
                          <TriggerChips scene={scene} />
                          <div className="text-xs text-muted-foreground mb-2">
                            {scene.actions.length} action{scene.actions.length !== 1 ? 's' : ''} • Used {scene.usageCount}{' '}
                            time{scene.usageCount !== 1 ? 's' : ''}
                          </div>
                          <Button variant="outline" size="sm" className="w-full">
                            <Play className="h-4 w-4 mr-2" />
                            Use This Scene
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                </div>
              </div>
            )}

            {activeScenes.length === 0 && (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground mb-4">
                    No active scenes yet. Create your first recovery scene to get started!
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsSheetOpen(false)
                      setIsEditorOpen(true)
                    }}
                  >
                    Create Scene
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </SheetContent>
      </Sheet>
      {playingSceneId && (
        <ScenePlayer
          sceneId={playingSceneId}
          open={Boolean(playingSceneId)}
          onOpenChange={(isOpen) => !isOpen && setPlayingSceneId(null)}
        />
      )}
      <SceneEditor open={isEditorOpen} onOpenChange={setIsEditorOpen} />
    </>
  )
}

export default SceneQuickAccess
