import { useId, useState } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Switch } from '@/components/ui/switch'
import { WritingStatus } from '@/components/WritingStatus'
import { haptics } from '@/lib/haptics'
import { useRecoveryStore } from '@/store'
import { Choice, Question, Submit } from './check-in-kit'
import { applyPreset, HOME_PRESETS, HOME_SECTIONS, homeLayout, moveSection, type HomeLayout, type HomeSectionId } from './home-layout'

const WORDS_MAX = 240

const MOVE =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-foreground/[0.07] focus-visible:outline-2 focus-visible:outline-ring aria-disabled:opacity-30'

interface ArrangeHomeSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** What is on Home and in what order. Buttons rather than dragging, so it works one-handed and with a screen reader. */
export default function ArrangeHomeSheet({ open, onOpenChange }: ArrangeHomeSheetProps) {
  const saved = useRecoveryStore((state) => state.settings.homeSections)
  const updateSettings = useRecoveryStore((state) => state.updateSettings)
  const homeWords = useRecoveryStore((state) => state.homeWords)
  const setHomeWords = useRecoveryStore((state) => state.setHomeWords)
  const [words, setWords] = useState(homeWords)
  const [announcement, setAnnouncement] = useState('')
  const wordsId = useId()
  const layout = homeLayout(saved)
  // Someone else may be holding the phone, so the words stay out of sight here too.
  const discreet = useRecoveryStore((state) => state.settings.discreetMode)
  const wordsShown = !discreet && layout.some((item) => item.id === 'words' && item.shown)

  const save = (homeSections: HomeLayout) => updateSettings({ homeSections })

  const move = (id: HomeSectionId, by: -1 | 1) => {
    const next = moveSection(layout, id, by)
    if (next === layout) return
    haptics.light()
    save(next)
    setAnnouncement(`${HOME_SECTIONS[id]} is now ${next.findIndex((item) => item.id === id) + 1} of ${next.length}`)
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[94dvh] rounded-t-[1.75rem] border-border/80 bg-background" data-testid="arrange-home">
        <div className="overflow-y-auto px-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-5">
          <DrawerTitle className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">
            Arrange Home
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            Keep what helps. Talk always stays at the bottom of the screen.
          </DrawerDescription>

          <div className="mt-6 space-y-6">
            <div className="space-y-2.5">
              <Question id="home-presets">Start from</Question>
              <div role="group" aria-labelledby="home-presets" className="flex flex-wrap gap-2">
                {HOME_PRESETS.map((preset) => {
                  const next = applyPreset(layout, preset.order)
                  return (
                    <Choice
                      key={preset.id}
                      shape="chip"
                      pressed={JSON.stringify(next) === JSON.stringify(layout)}
                      onPress={() => save(next)}
                      testId={`preset-${preset.id}`}
                    >
                      {preset.label}
                    </Choice>
                  )
                })}
              </div>
            </div>

            <ol className="rounded-3xl border border-border/80 bg-card px-4 py-1 [&>li+li]:border-t [&>li+li]:border-border/60">
              {layout.map((item, index) => (
                <li key={item.id} className="flex min-h-14 items-center gap-1" data-testid={`arrange-${item.id}`}>
                  <label htmlFor={`show-${item.id}`} className="min-w-0 flex-1 cursor-pointer py-3 text-[0.9375rem] font-semibold text-foreground">
                    {HOME_SECTIONS[item.id]}
                  </label>
                  {/* aria-disabled keeps focus on the button when a part reaches the end of the list. */}
                  <button type="button" className={MOVE} aria-disabled={index === 0} aria-label={`Move ${HOME_SECTIONS[item.id]} up`} onClick={() => move(item.id, -1)} data-testid={`up-${item.id}`}>
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button type="button" className={MOVE} aria-disabled={index === layout.length - 1} aria-label={`Move ${HOME_SECTIONS[item.id]} down`} onClick={() => move(item.id, 1)} data-testid={`down-${item.id}`}>
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <Switch
                    id={`show-${item.id}`}
                    className="ml-2"
                    checked={item.shown}
                    onCheckedChange={(shown) => save(layout.map((other) => (other.id === item.id ? { ...other, shown } : other)))}
                    data-testid={`show-${item.id}`}
                  />
                </li>
              ))}
            </ol>
            <p className="sr-only" role="status">
              {announcement}
            </p>

            {wordsShown && (
              <div className="space-y-2">
                <Question htmlFor={wordsId}>Your words</Question>
                <textarea
                  id={wordsId}
                  value={words}
                  maxLength={WORDS_MAX}
                  rows={3}
                  onChange={(event) => {
                    setWords(event.target.value)
                    setHomeWords(event.target.value)
                  }}
                  placeholder="Why you started. Something someone told you. Anything you want to see first."
                  className="block w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
                  data-testid="input-home-words"
                />
                {words && <WritingStatus />}
              </div>
            )}

            <Submit onPress={() => onOpenChange(false)} testId="button-arrange-done">
              Done
            </Submit>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
