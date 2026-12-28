import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'wouter'
import { earnedKeytags, pickupId } from '@/components/home/keytags'
import { useScene } from '@/components/scenes/Backdrop'
import { useLocalClock } from '@/hooks/use-local-clock'
import { useReduceMotion } from '@/lib/motion'
import { parseCleanDate } from '@/lib/time'
import { useRecoveryStore, useStorageStatus } from '@/store'
import { chooseInk, forget, OFF_LIMITS, paint, unpaint } from './ink'
import { ringOrigin, wave } from './wave'

/** Keeps the app in the member's colour: their newest keytag unless they chose otherwise, as it is earned. */
export function InkKeeper() {
  const now = useLocalClock()
  const [location] = useLocation()
  const reduce = useReduceMotion()
  const readable = useStorageStatus((status) => status !== 'loading' && status !== 'unreadable')
  // Until the saved state is back the colours of last time stay as they are.
  const hydrated = readable && useRecoveryStore.persist.hasHydrated()
  const onboarded = useRecoveryStore((s) => s.onboardingComplete)
  const settings = useRecoveryStore((s) => s.settings)
  const cleanDate = useRecoveryStore((s) => s.profile?.cleanDate)
  const celebrated = useRecoveryStore((s) => s.celebratedMilestones)

  const clean = parseCleanDate(cleanDate, now.getTime())
  const specs = clean ? earnedKeytags(clean, now) : []
  const earned = specs.map((spec) => spec.id)
  const newest = specs.at(-1)
  const newestId = newest?.id ?? 'welcome'
  // On Home a new tag falls onto the ring first, and the colour sets out as it catches.
  const falling =
    newest !== undefined &&
    !settings.discreetMode &&
    location === '/' &&
    (settings.homeCover ?? 'keyring') === 'keyring' &&
    !celebrated?.[pickupId(newest)]

  const last = useRef<{ tag: string; location: string } | null>(null)
  // What to repaint with when only the theme changes.
  const repaint = useRef<(() => void) | null>(null)

  const behind = useScene() !== null

  const active = hydrated && onboarded && !OFF_LIMITS.test(location)
  const { discreetMode, highContrast, ink, inkTag, inkColour, inkDepth } = settings

  useLayoutEffect(() => {
    if (!hydrated) return
    if (!active) {
      repaint.current = null
      last.current = null
      unpaint()
      // "Delete everything" lands here: nothing of the colour is left behind.
      if (!onboarded) forget()
      return
    }
    // Held back only while it hasn't been worn yet: one earned on another page is not taken off again on coming Home.
    const tag = (falling && last.current?.tag !== newestId ? earned.at(-2) : undefined) ?? newestId
    const chosen = chooseInk(settings, tag)
    const apply = () => paint(chosen, highContrast, !discreetMode, behind)
    repaint.current = apply
    // Only the arrival of a keytag makes a wave from here; a choice in the picker brings its own. The one followed
    // before is still earned, so this is a step forward: a changed clean date, or another page, is a plain change.
    const before = last.current
    const arrived =
      chosen.source === 'keytag' && before !== null && before.tag !== tag && earned.includes(before.tag) && before.location === location
    last.current = { tag, location }
    if (arrived) wave(apply, ringOrigin(), reduce)
    else apply()
    // The fields of settings that change the paint are listed; `earned` is read at the moment the tag changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, active, onboarded, newestId, falling, location, behind, discreetMode, highContrast, ink, inkTag, inkColour, inkDepth])

  // Light or dark is a class on <html>, set by the theme toggle and by the phone's own setting.
  useEffect(() => {
    const observer = new MutationObserver(() => repaint.current?.())
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => {
      observer.disconnect()
      unpaint()
    }
  }, [])

  return null
}
