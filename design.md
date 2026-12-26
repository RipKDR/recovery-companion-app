---
version: alpha
name: Recovery Companion
description: A quiet, dark-first recovery app. Graphite surfaces, one serif voice, and colour kept for things that mean something.
colors: {
  primary: "hsl(216 15% 94%)", primary-foreground: "hsl(210 9% 9%)", background: "hsl(210 9% 9%)", foreground: "hsl(216 15% 94%)",
  card: "hsl(213 10% 12%)", popover: "hsl(213 10% 14%)", secondary: "hsl(214 11% 16%)", muted: "hsl(214 11% 14%)", muted-foreground: "hsl(214 9% 64%)",
  border: "hsl(216 10% 19%)", input: "hsl(215 9% 30%)", ring: "hsl(216 15% 75%)", destructive: "hsl(4 64% 46%)", destructive-foreground: "hsl(0 0% 100%)", destructive-text: "hsl(4 76% 68%)",
  day-primary: "hsl(210 9% 11%)", day-primary-foreground: "hsl(0 0% 100%)", day-background: "hsl(60 6% 96%)", day-foreground: "hsl(210 9% 9%)", day-card: "hsl(0 0% 100%)",
  day-secondary: "hsl(60 5% 91%)", day-muted: "hsl(60 5% 93%)", day-muted-foreground: "hsl(214 7% 37%)", day-border: "hsl(60 5% 87%)",
  day-input: "hsl(214 6% 62%)", day-ring: "hsl(210 9% 20%)", day-destructive: "hsl(4 70% 42%)", day-destructive-text: "hsl(4 70% 36%)",
  ink-jade: "hsl(160 53% 73%)", ink-berry: "hsl(336 78% 81%)", ink-ocean: "hsl(204 88% 79%)",
  day-ink-jade: "hsl(165 66% 23%)", day-ink-berry: "hsl(341 50% 34%)", day-ink-ocean: "hsl(207 73% 32%)",
  status-completed: "hsl(146 60% 45%)", status-current: "hsl(217 80% 66%)", status-locked: "hsl(214 10% 30%)" }
typography:
  day-count: { fontFamily: "Newsreader Variable, Georgia, serif", fontSize: 5rem, fontWeight: 500, lineHeight: 0.9, letterSpacing: "-0.035em" }
  page-title: { fontFamily: "Newsreader Variable, Georgia, serif", fontSize: 2.5rem, fontWeight: 500, lineHeight: 1, letterSpacing: "-0.025em" }
  sheet-title: { fontFamily: "Newsreader Variable, Georgia, serif", fontSize: 1.875rem, fontWeight: 500, lineHeight: 1.1, letterSpacing: "-0.02em" }
  section-title: { fontFamily: "Geist Variable, sans-serif", fontSize: 1.0625rem, fontWeight: 600, letterSpacing: "-0.01em" }
  body: { fontFamily: "Geist Variable, sans-serif", fontSize: 1rem, fontWeight: 400, lineHeight: 1.5 }
  action: { fontFamily: "Geist Variable, sans-serif", fontSize: 1rem, fontWeight: 600 }
  quiet-action: { fontFamily: "Geist Variable, sans-serif", fontSize: 0.9375rem, fontWeight: 500 }
  label: { fontFamily: "Geist Variable, sans-serif", fontSize: 0.8125rem, fontWeight: 600 }
  nav-label: { fontFamily: "Geist Variable, sans-serif", fontSize: 0.75rem, fontWeight: 500 }
rounded: { sm: 0.1875rem, md: 0.375rem, lg: 0.5625rem, xl: 0.75rem, 2xl: 1rem, 3xl: 1.5rem, sheet: 1.75rem, full: 9999px }
spacing: { row-gap: 0.875rem, card-x: 1rem, page-x: 1.5rem, page-top: 2rem, section: 2rem, page-bottom: 7rem, target: 44px, target-primary: 48px }
components:
  button-primary: { backgroundColor: "{colors.foreground}", textColor: "{colors.background}", typography: "{typography.action}", rounded: "{rounded.full}", height: 48px, padding: 24px }
  button-quiet: { backgroundColor: "{colors.background}", textColor: "{colors.muted-foreground}", typography: "{typography.quiet-action}", rounded: "{rounded.full}", height: 44px }
  button-destructive: { backgroundColor: "{colors.destructive}", textColor: "{colors.destructive-foreground}", typography: "{typography.action}", rounded: "{rounded.full}", height: 48px, padding: 24px }
  card-section: { backgroundColor: "{colors.card}", textColor: "{colors.foreground}", rounded: "{rounded.3xl}", padding: 16px }
  nav-tab: { backgroundColor: "{colors.card}", textColor: "{colors.muted-foreground}", typography: "{typography.nav-label}", rounded: "{rounded.xl}", height: 44px }
  nav-tab-active: { backgroundColor: "{colors.primary}", textColor: "{colors.primary-foreground}", typography: "{typography.nav-label}", rounded: "{rounded.xl}", height: 44px }
  sheet: { backgroundColor: "{colors.background}", textColor: "{colors.foreground}", rounded: "{rounded.sheet}", padding: 24px }
---

# Recovery Companion design spec

Describes master at `a16d399` plus the uncommitted tree of 26 December 2026; uncommitted items are marked (working tree). If this file and the code disagree, the code wins: fix this file. In the tokens, `day-*` is the light theme, component heights are minimums, and button, card and sheet padding is horizontal.

## Overview

A phone app for members of twelve-step fellowships, NA first. It gets opened one-handed, at 2am, on a cheap Android, sometimes on a phone somebody else checks. It works when the member reaches a person or a meeting, not when they stay longer.

- **Quiet.** Neutral surfaces, few borders, one strong action per view.
- **Bookish, not clinical.** A serif speaks for the app and holds the member's own words. A sans runs the controls.
- **People first.** Talk sits in the bottom bar, and in the header before setup. The meeting Room drops the bar on purpose, so nothing is tapped by accident.
- **Private.** Assume someone is looking over a shoulder.
- **Sources.** Product truth is in `PRODUCT.md`. `docs/VISION.md` is intent and includes features that do not exist.

## Colors

Tokens are HSL triplets in `src/index.css`, exposed through `tailwind.config.js`. Use the classes (`bg-card`, `text-muted-foreground`), not new literals.

**Themes.** Dark Graphite is the default, even on a light phone. Settings offers Light, Dark and System. Day is warm paper with graphite ink.

**What colour may do.** The CSS states the rule: "Colour belongs to the keytags; UI stays quiet."
- Hierarchy comes from `foreground`, `muted-foreground` and faint fills such as `bg-foreground/[0.06]`.
- `destructive` fills removal buttons (white text on it passes AA). For destructive *text* use `destructive-text`: `--destructive` itself is only about 3.2:1 on the dark background, while `destructive-text` (`hsl(4 76% 68%)`) and its Day pair reach 4.5:1. Always with words beside it.
- Keytag colours live in `src/components/home/keytags.ts`: white `#efede7`, orange `#f26b21`, green `#1f9d55`, red `#d6402f`, blue `#2f6fdb`, yellow `#f2c230`, glow `#dcf4b8`, grey `#9ba1a7`, black `#1c1e21`.
- The garden, avatar, JFT card (paper `#f7f4ec`) and Room (warm black `#14110f`) have local palettes. Keep those colours there.
- Charts draw in `foreground`, `border` and `muted-foreground`. The `--chart-*` and `--status-*` tokens exist, but no screen shows them. They are not permission to add colour.

**Ink.** In Arrange Home the member picks Graphite, Jade, Berry or Ocean. Ink replaces `--primary`, so it shows on the active tab, day count and switches. It also tints the page. Main action pills use `foreground` and do not change. Discreet mode turns ink off.

| Ink | Dark background / card | Day background |
| --- | --- | --- |
| Jade | `168 17% 9%` / `165 15% 12%` | `142 19% 95%` |
| Berry | `332 12% 10%` / `333 11% 14%` | `345 28% 96%` |
| Ocean | `212 25% 10%` / `211 20% 14%` | `204 32% 96%` |

**High contrast** (a Settings switch) strengthens four tokens:

| Theme | muted-foreground | border | input | ring |
| --- | --- | --- | --- | --- |
| Dark | `214 12% 82%` | `216 10% 42%` | `215 9% 52%` | `216 15% 90%` |
| Day | `210 9% 26%` | `60 4% 58%` | `60 4% 46%` | `210 9% 20%` |

## Typography

Fonts ship with the app, imported in `src/main.tsx`.

- **Newsreader, 500.** Most page titles, the day count, form sheet titles, Talk, and the member's own words. Pair `font-serif` with `[font-optical-sizing:auto]`.
- **Geist.** Body, controls, labels, section headings and confirmation titles.
- **Geist Mono.** Small functional spots only, such as meeting start times.
- Cap large type by screen width so it survives big text: `min(2.5rem,14vw)` for titles, `clamp(2.75rem,19vw,5rem)` for the day count.
- Figures are tabular everywhere. Use sentence case.

## Layout & Spacing

- One centred column: `max-w-2xl px-6 pt-8`. Home uses `px-[min(1.5rem,6vw)]`; the Room is `max-w-xl px-5`.
- End scrolling pages with `pb-[calc(7rem+env(safe-area-inset-bottom))]` to clear the bar.
- Rows are at least 56px high. Prefer hairlines and space to more boxes.
- Add `min-w-0` and `[overflow-wrap:anywhere]` around names, places and the member's words.

### Elevation and shape

Surfaces step by lightness: background, card, popover. `Section` has no shadow. Floating things use Tailwind's stock shadows: `sm` for the bar, `lg` for dialogs, `xl` for toasts and undo. Overlays are `bg-black/80`. The bar is `z-40`, sheets `z-50`, toasts `z-[100]`.

Use `full` for actions, `2xl` for rows and fields, `3xl` for card sections, `xl` for tabs. Tailwind's `sm`, `md` and `lg` radii are overridden here and smaller than stock.

## Components

`Button`, `Card` and `Badge` exist in `src/components/ui`, but no screen renders them. Build from these:

| Pattern | Source | Rules |
| --- | --- | --- |
| Primary action | `Submit` in `home/check-in-kit.tsx` | Full-width foreground pill, one per view. Disabled is 35% opacity. |
| Quiet action | Cancel in `ui/form-sheet.tsx` | Same width, no fill, muted text, brightens on hover. |
| Section | `ui/section.tsx` | Hairline and heading, or with `card` a small label over a card of rows. |
| Choice | `home/check-in-kit.tsx` | `aria-pressed`. Selected inverts to foreground on background. |
| Field | `ui/field-styles.ts` | 48px, 6% foreground fill, no border. `RULED_PAGE` is for the member's writing. |
| Form sheet | `ui/form-sheet.tsx` | Eyebrow, serif title, what it does, fields, one submit, Cancel. |
| Confirm sheet | `ui/confirm-sheet.tsx` | For what cannot be undone. Safe choice is quieter. Failure keeps it open and says why. |
| Undo bar | `ui/undo-bar.tsx` | For ordinary removals. Hover or keyboard focus pauses the countdown. |

**Bottom bar.** Home, Meetings, Garden, More, Talk. Talk opens over the current screen. The active tab has the primary fill, a heavier icon stroke, semibold text and `aria-current="page"`. Never hide the bar behind a gesture.

**Sheets.** Most bottom sheets are vaul drawers with a grab handle, `max-h-[94dvh]` and a scrolling body. Talk is a Radix dialog and `RiskSuggestionsSheet` uses `ui/sheet`; use the drawer for new ones. Focus returns to the opener on close. Toasts move to the top while a dialog is open.

**States.** Empty: say what will be here and offer one way to start. Loading: a plain line ("Opening your people…") or a skeleton. Error: say what is safe, then the way forward. Offline: keep showing saved data. Pressed: `scale(.98)` on actions, a faint fill on rows.

## Motion

Motion confirms a touch. It never delays one.

| Where | Behaviour on master |
| --- | --- |
| Page change | 150ms, opacity .86 to 1 with a 4px rise, `cubic-bezier(.16,1,.3,1)`. The new page mounts at once. |
| Press | 150ms on colour, opacity or scale. |
| Bar tab and label | 200ms on colour and weight. The fill does not slide. |
| Drawers | vaul's own slide, 500ms, `cubic-bezier(.32,.72,0,1)`. `ui/sheet` slides 500ms in, 300ms out. |
| Talk | A 2rem rise on the shared dialog's 200ms. |
| Undo bar | Spring, stiffness 520, damping 38. |

- System reduced motion cuts every CSS animation and transition to .01ms.
- New JavaScript motion must use `useReduceMotion()` from `src/lib/motion.ts`, which also reads the in-app switch. Swap movement for a fade or nothing.
- Add no entrance motion beyond the shared sheet's own. Charts do not animate.

## Voice & Content

Warm, plain, people-first. Short sentences and contractions. No emoji, exclamation marks, streaks or points. Say "clean date" and "days clean".

| Situation | Say (real strings) | Not |
| --- | --- | --- |
| First day | "Day one" | "0 days" |
| Quiet day in the garden | "Another leaf." | "You missed a day" |
| Saved data will not open | "Your saved people didn’t open. They haven’t been deleted." | "Error loading contacts" |
| Limits of a feature | "This isn’t a lock: other screens still open." | "Your data is secure" |
| After an import | "Anything already on this phone was kept." | "Import successful!" |

- **A new clean date is not a loss.** Writing on old keytags stays under "Written before", the old tree stays standing, and seeds are kept.
- Never describe the member with red, loss or a broken chain. Never mention absence.
- Original wording only: no fellowship literature, logos or claim of affiliation.
- Never present AI as a sponsor, a meeting, medical care or emergency help.

## Accessibility

- Aim for WCAG 2.2 AA in both themes: text at 4.5:1 or better, no meaning by hue alone.
- Targets are at least 44px; the main action in a sheet is at least 48px.
- Layouts hold at 320px wide and at 200% text, with no sideways page scroll.
- Focus shows a 2px `ring` outline, offset 2px. A control that removes it must supply its own ring.
- Move focus into a sheet on open. Use `role="status"` for results and `role="alert"` for problems.

## Privacy & Discretion

**Discreet mode** is a cover for a shared phone, not a lock. When it is on:
- Home drops the day count, own words, JFT, garden, avatar and pinned action, and uses its own layout.
- The keyring shows plain, silent shapes. "Meetings" in the bar reads "Groups".
- Talk waits behind "Show saved numbers" and Journal reflections behind "Show". Contacts loses the Talk card and share code.
- Notifications say "Reminder" and "Something you set for yourself".

Decide what a new screen does here before it ships. Cover private content with a named "Show" control. The app has no blurred previews and no PIN or biometric lock.

**Sending.** Preview first, then an explicit tap. New sponsor links start with nothing ticked and confirm every send. The problem report (working tree) shows its whole text and is never sent by the app. Two exceptions: older sponsor links still send new edits automatically and say so, and meeting lists load by themselves. Use first names in Talk. Keep member writing out of logs, reports and notifications.

## Pending in unmerged branches

Not on master, so do not design against these. The 26 December audit (§9.4) found none ready to merge.

- `feat/books`: step work as books, with a shelf, reader, cover editor and drawing pad.
- `feat/colours`: a keytag-driven palette and Colour chooser, with a 900ms colour wave on change.
- `feat/voices`: voice notes on keytags and a `/leave` page.
- `feat/motion`: mobile fit, system Back and reduced motion. The active-tab fill becomes a sliding mark, which breaks a `feat/colours` check.

## Verification map

`pnpm check:fast` runs build, lint and self-checks; `pnpm check:full` adds the browser suites (both working tree). Names below are `scripts/check-<name>.mjs`.

| Rule | Enforced by |
| --- | --- |
| axe, WCAG 2.0 to 2.2 A/AA | avatar, finder, reflections, together, walk, world; resilience (report only) |
| 44px targets | finder, reflections, together, support, first-contact; resilience (report); avatar allows 43px |
| 200% text | avatar, finder, reflections, together, support (Talk); resilience (report); pocket goes to 150% |
| No sideways overflow | the suites above, plus walk, world, personal, guide-privacy, first-contact |
| 4.5:1 contrast in Talk and the bar | support |
| Talk opens during load; rows stay put | talk-load, support; first-contact covers numbers before the app loads |
| Discreet mode hides private words | personal (and notifications), pocket, reflections, together, avatar |
| A new clean date keeps what was made | personal, together, drafts, avatar |
| No streak, points or unlock wording | avatar only |
| Consent, preview and revocation | sponsor-privacy, sponsor-revocation, sponsor-separation, walk; guide-privacy for AI |

**No check covers** high contrast, contrast of each ink, motion timings, the in-app motion switch, or voice beyond the avatar. Check those by hand.

## Do's and Don'ts

- **Do** start from an existing pattern and view it in dark, Day and discreet mode.
- **Do** say what is saved, what is shared and with whom, where it happens.
- **Don't** add accent colours, gradients or glows to ordinary UI.
- **Don't** use scores, leaderboards, guilt or "come back" prompts.
- **Don't** delay, stage or gate anything on the way to a phone number.
- **Don't** call discreet mode secure or locked.

## Open questions

1. **In-app reduced motion is partial.** CSS transitions and vaul drawers follow only the system setting.
2. **Dead tokens.** `--radius`, `--shadow-*`, `--chart-*` and `--status-*` have no live use. Remove or adopt?
3. **Shared controls fall short.** `RULED_PAGE` shows focus only as a border change, and the close button in `ui/sheet` is a bare 16px icon.
4. **Streak logic remains** in `src/lib/streaks.ts` and achievement triggers. `PRODUCT.md` leaves its retirement undecided.
