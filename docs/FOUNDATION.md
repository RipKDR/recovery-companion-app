# Foundation

## Store (`@/store`)
`useRecoveryStore` is a zustand store persisted under `recovery-companion-storage`. `STORE_NAME` and `STORE_VERSION` are in `store/state.ts`; read the version there, not here.
- Storage: **IndexedDB** (idb-keyval), through `lib/storage.ts`. localStorage is used only where IndexedDB does not exist. A failed read is not an empty account: the app shows a retry screen and writes nothing.
- `version` is also a state field. `migrateState` (`store/migrations.ts`) runs every migration after it. A malformed or newer record is refused and left untouched.
- A change counts as saved only when the storage transaction completes. `saveOrRevert` in `store/index.ts` waits for it and puts the change back if it fails.
- Files: types in `store/types.ts`; every field, default and action signature in `store/state.ts`; actions in `store/slices/*`. Those files are the list. None is kept here, because the last one went stale.
- Some saved fields have no screen left (`safetyPlan`, `recoveryScenes`, `recoveryPoints` and others). They stay so older records and backups still open.
- A sponsor's saved link, the answers they received and their private notes are in `lib/sponsor-link/sponsor-storage.ts`, outside the store and outside member backups. The notes exist nowhere else unless the sponsor exports them, so never drop them in a change.
- A few more things live outside the store and outside backups: the two games, the light or dark choice, Writing Helper consent, NA's downloaded meeting lists and voice-link recovery.

## UI (`@/components/ui/*`)
accordion, button (`buttonVariants`; every click vibrates), command (cmdk), dialog, drawer (vaul), dropdown-menu, select, sheet, skeleton (`variant`), slider, switch, tabs, toast, toaster, tooltip. Made for this app: close-on-back, confirm-sheet, fact-list, field-styles, flip-list, form-sheet, page-title, section (the grouped rows on More and Settings), undo-bar. Text inputs are native elements styled with `field-styles`.
- Toasts: `useToast()` / `toast()` from `@/hooks/use-toast` (at most 1 toast at a time).
- Shared component: `@/components/MilestoneDialog`.

## Helpers (`@/lib/*`)
- `utils` (`cn`), `haptics`
- `time`: `formatDateTime`, `getTodayDateKey`, `detectTimezone`
- `export`: `exportEncrypted` (AES-GCM backup), `decryptData`, `downloadBlob`
- `content-loader`: steps and worksheets from `/content`
- `achievements`: milestones, `loadAchievements`, `checkNewAchievements`, `getAchievementProgress`
- `points`: `DEFAULT_REWARDS`
- `streaks`, `risk-signals` (`getRiskSignalExplanation`, detection), `coping-tools`
- `voice`: speech recognition and recording
- `location`: geolocation and distance
- `storage`, `service-worker`, `theme`, `native` (auth query removed: App gates on store hydration)

## Conventions for pages
1. A screen is `src/pages/<Name>.tsx` with its parts under `src/components/<feature>/`. Keep `export default`.
2. Read the store with a selector per field or action: `useRecoveryStore((s) => s.addJournalEntry)`. Never call `setState` from pages.
   Never return a fresh array or object from a selector (`(s) => s.getJournalEntries()` loops forever in zustand 5).
   Select the getter and call it in render, derive from raw fields with `useMemo`, or use `useShallow`.
3. Match the nearest existing screen and `design.md`. The old app's captured bundles and screenshots were removed from the tree; find them in git history before `f59f66b` if ever needed. Keep `data-testid`s: the browser suites use them.
4. Use the ui primitives and `@/lib` helpers listed above rather than re-implementing them. Icons come from `lucide-react`; 1.x aliases such as `CircleAlert` and `BookMarked` exist.
5. Types: you may add optional fields to `store/types.ts`. Don't rename fields or change the persisted shape.
6. No `any`, no `as` casts, `import type` for types. Before handing back, run `pnpm check:fast` and the browser suites the change affects.
7. The page wrapper adds no padding. Each page sets its own, with room at the bottom for the bar. The bottom nav is fixed, and its bottom padding uses `env(safe-area-inset-bottom)`.
