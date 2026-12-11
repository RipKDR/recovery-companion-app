# Handoff: sponsor link (design A1, `docs/mvp/sponsor-link.a.md`)

## Done (checklist items 1 to 10, code only, nothing committed)
- Member: `src/lib/sponsor-link/publisher.ts` auto-sends (20 s debounce, 5 min gap, 30 s/2 min/10 min retry, 40-a-day cap). `SponsorConnection.tsx` has status line, hidden QR, confirm on Stop sharing.
- Sponsor: `/sponsor` (`SponsorView.tsx`, `components/sponsor-view/`) stores link and last snapshot in IndexedDB, strips the key from the address, shows all states in spec 11.2, step overview, notes, My notes tab, backup, restore, copy.
- Fake sponsor connection removed: 6 files, 4 store fields, 17 actions, `ShareBadge`, fake "Share with Sponsor" digest button. Migration 11 deletes the old fields.
- `public/privacy.html` has the sponsor link paragraph. Clear-all already revokes (store, best effort).
- Checks: `pnpm exec tsc -b`, `npx tsc -p api/tsconfig.json --noEmit`, `pnpm lint` (warnings only), `pnpm check:sponsor`, `pnpm build`.

## Next
1. Vercel dashboard setup, spec section 13 (private Blob store `sponsor-link`), then deploy.
2. Two-phone test, spec sections 14.11 and 16. Nothing here has run against a real server or phone.
3. Commit.
4. Bug, not investigated: Home `CleanTimeCard` shows "-329307 DAYS CLEAN". Negative and huge, so suspect a bad or far-future clean date in the day maths. Seen 2026-12-12 in browser preview.

## Risks and cuts
- Not built: export dialog wording (8.4); fifth-note backup reminder (9.4.5); `updateSponsorLink` action (uses `setSponsorLink`).
- Publisher uses `visibilitychange`, not `@capacitor/app` pause/resume. If Android misses uploads on backgrounding, add those listeners.
- A 404 on the sponsor page deletes the stored link (spec behaviour). A wrong deploy that 404s the API would unpair the sponsor.
- Step screen is an accordion, not a separate screen. Notes are keyed `<step>:<questionId>` because question ids repeat across steps.
- Empty folders `src/components/sponsor-connection`, `src/components/share-badge` may remain on disk (delete was refused); git ignores them.
