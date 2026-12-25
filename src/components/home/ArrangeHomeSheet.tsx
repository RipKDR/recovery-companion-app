import { useId, useState } from 'react'
import { ArrowDown, ArrowUp, Check } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer'
import { Switch } from '@/components/ui/switch'
import { WritingStatus } from '@/components/WritingStatus'
import { haptics } from '@/lib/haptics'
import { useRecoveryStore, waitForSave } from '@/store'
import type { Settings } from '@/store/types'
import { Choice, Question } from './check-in-kit'
import { applyPreset, HOME_PRESETS, HOME_SECTIONS, NOT_WHEN_DISCREET, homeLayout, moveSection, type HomeLayout, type HomeSectionId } from './home-layout'

const COVERS = [
  { id: 'keyring', label: 'Keyring', detail: 'Your whole ring, clean time and the next tag.' },
  { id: 'pocket', label: 'Pocket', detail: 'Small tags and the day count, with more room below.' },
  { id: 'today', label: 'Today', detail: 'Just the date. Your count and keytags are still saved.' },
] as const

const INKS = [
  ['graphite', 'Graphite'], ['jade', 'Jade'], ['berry', 'Berry'], ['ocean', 'Ocean'],
] as const

/** A miniature of the space each cover takes. No member details in the preview. */
function CoverChoice({ settings, update }: { settings: Settings; update: (choice: Partial<Settings>) => void }) {
  const cover = COVERS.find((item) => item.id === settings.homeCover) ?? COVERS[0]
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2 font-semibold">At the top</legend>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,4.8rem),1fr))] gap-2">
          {COVERS.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={cover.id === id} aria-describedby="cover-note"
              onClick={() => update({ homeCover: id })} data-testid={`cover-${id}`}
              className="relative flex min-w-0 flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-0.5 pb-2.5 pt-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:border-primary aria-pressed:bg-primary/10 [overflow-wrap:anywhere]">
              <svg viewBox="0 0 68 56" width="68" height="56" aria-hidden="true" className="max-w-full text-primary">
                <g stroke="currentColor" strokeLinecap="round" fill="none">
                  {id !== 'today' && (
                    <g transform={id === 'pocket' ? 'translate(9 5) scale(.72)' : 'translate(33 0)'}>
                      <path strokeWidth="4" d="M0 1v7" />
                      <circle cy="10" r="5" strokeWidth="2" />
                      {[-32, 5, 36].map((angle, i) => <rect key={angle} x="-6" y="14" width="12" height="18" rx="4" transform={`rotate(${angle} 0 14)`} fill="currentColor" stroke="none" opacity={0.45 + i * 0.27} />)}
                    </g>
                  )}
                  <path strokeWidth="5" d={id === 'keyring' ? 'M6 40h18' : id === 'pocket' ? 'M29 16h20' : 'M6 12h30'} />
                  <path strokeWidth="3" opacity=".5" d={id === 'keyring' ? 'M6 50h44' : 'M6 34h46M6 44h36M6 54h52'} />
                </g>
              </svg>
              {label}
              {cover.id === id && <Check className="absolute right-1.5 top-1.5 size-4 text-primary" aria-hidden="true" />}
            </button>
          ))}
        </div>
        <p id="cover-note" className="mt-2 text-sm text-muted-foreground" role="status">{cover.detail}</p>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold">Ink</legend>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7.5rem),1fr))] gap-2">
          {INKS.map(([id, label]) => (
            <button key={id} type="button" data-ink={id} aria-pressed={(settings.ink ?? 'graphite') === id}
              onClick={() => update({ ink: id })} data-testid={`ink-${id}`}
              className="flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-3 text-left text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:border-primary [overflow-wrap:anywhere]">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                {(settings.ink ?? 'graphite') === id ? <Check className="size-3.5" aria-hidden="true" /> : null}
              </span>
              {label}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

const WORDS_MAX = 240

const MOVE =
  'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-foreground/[0.07] focus-visible:outline-2 focus-visible:outline-ring aria-disabled:opacity-30'

interface ArrangeHomeSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** What is on Home and in what order. Buttons rather than dragging, so it works one-handed and with a screen reader. */
export default function ArrangeHomeSheet({ open, onOpenChange }: ArrangeHomeSheetProps) {
  const settings = useRecoveryStore((state) => state.settings)
  const discreet = settings.discreetMode
  const updateSettings = useRecoveryStore((state) => state.updateSettings)
  const words = useRecoveryStore((state) => state.homeWords)
  const setHomeWords = useRecoveryStore((state) => state.setHomeWords)
  const [announcement, setAnnouncement] = useState('')
  const [undo, setUndo] = useState<HomeLayout | null>(null)
  const wordsId = useId()
  const layout = homeLayout(discreet ? settings.discreetSections : settings.homeSections).filter((item) => !discreet || !NOT_WHEN_DISCREET.includes(item.id))
  const wordsShown = !discreet && layout.some((item) => item.id === 'words' && item.shown)
  const save = (next: HomeLayout) => updateSettings(discreet ? { discreetSections: next } : { homeSections: next })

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
        <div className="mx-auto min-h-0 w-full max-w-lg overflow-y-auto overscroll-contain px-[min(1.25rem,5vw)] pb-4 pt-5">
          <DrawerTitle className="font-serif text-[1.875rem] font-medium leading-[1.1] tracking-[-0.02em] text-foreground [font-optical-sizing:auto]">
            Arrange Home
          </DrawerTitle>
          <DrawerDescription className="mt-1 text-base text-muted-foreground">
            {discreet ? 'This layout is just for discreet mode. Your personal layout stays as you left it.' : 'Keep what helps. Talk always stays within reach.'}
          </DrawerDescription>

          <div className="mt-6 space-y-6">
            {!discreet && <CoverChoice settings={settings} update={updateSettings} />}
            {!discreet && <fieldset>
              <legend className="mb-2 font-semibold">Next action at the top</legend>
              <div className="flex flex-wrap gap-2" role="group">
                {(['none', 'meetings', 'contacts'] as const).map((choice) => (
                  <button key={choice} type="button" aria-pressed={(settings.homeAction ?? 'none') === choice}
                    onClick={() => updateSettings({ homeAction: choice })}
                    data-testid={`home-action-${choice}`}
                    className="min-h-11 rounded-full border border-border px-4 text-sm font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring">
                    {choice === 'none' ? 'None' : choice === 'meetings' ? 'Find a meeting' : 'Call a contact'}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">Your choice. Talk stays within reach.</p>
            </fieldset>}
            <div className="space-y-2.5">
              <Question id="home-presets">Start from</Question>
              <div role="group" aria-labelledby="home-presets" className="flex flex-wrap gap-2">
                {HOME_PRESETS.map((preset) => {
                  const next = applyPreset(layout, preset.order).filter((item) => !discreet || !NOT_WHEN_DISCREET.includes(item.id))
                  return (
                    <Choice
                      key={preset.id}
                      shape="chip"
                      pressed={JSON.stringify(next) === JSON.stringify(layout)}
                      onPress={() => {
                        setUndo(layout)
                        save(next)
                        setAnnouncement(`${preset.label} applied`)
                      }}
                      testId={`preset-${preset.id}`}
                    >
                      {preset.label}
                    </Choice>
                  )
                })}
              </div>
              {undo && (
                <button type="button" className="min-h-11 text-sm font-medium text-muted-foreground underline underline-offset-4" data-testid="undo-preset"
                  onClick={() => { save(undo); setUndo(null); setAnnouncement('Previous layout restored') }}>
                  Undo preset
                </button>
              )}
            </div>

            <ol className="rounded-3xl border border-border/80 bg-card px-2.5 py-1 [&>li+li]:border-t [&>li+li]:border-border/60">
              {layout.map((item, index) => (
                <li key={item.id} className="flex min-h-14 flex-wrap items-center gap-1 [@media(max-width:350px)]:justify-end" data-testid={`arrange-${item.id}`}>
                  <label htmlFor={`show-${item.id}`} className="min-w-[4.5rem] flex-1 cursor-pointer py-3 text-[0.9375rem] font-semibold text-foreground [overflow-wrap:anywhere]">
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
                  onChange={(event) => setHomeWords(event.target.value)}
                  placeholder="Why you started. Something someone told you. Anything you want to see first."
                  className="block w-full resize-none rounded-2xl border-0 bg-foreground/[0.06] px-4 py-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring"
                  data-testid="input-home-words"
                />
              </div>
            )}
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-lg shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border px-[min(1.25rem,5vw)] pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <WritingStatus />
          <button type="button" onClick={async () => { if (await waitForSave()) onOpenChange(false) }} data-testid="button-arrange-done"
            className="ml-auto min-h-12 rounded-full bg-primary px-6 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            Done
          </button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}