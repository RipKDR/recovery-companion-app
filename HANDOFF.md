# Recovery Companion handoff

Start with [current progress](docs/overhaul/PROGRESS.md) and [release and recovery](docs/RUNBOOK.md). Use `pnpm check:fast` for local feedback and `pnpm check:full` for the complete local gate. A local pass is not a deployment or a real-phone result.

Before merging any unmerged branch: the 26 Dec rehearsal fixes (`mergeBooks` in integration/books/voices, the colours and motion checks) are applied uncommitted in the branch worktrees and the combined rehearsal is now 22/22 PASS; details and remaining cautions are in `docs/audits/2026-12-26-strategy-swot-workflow.md` §9.6.

New sponsor links require a preview and a **new confirmation per send**. Reconnect, retry timers and backgrounding must never publish a reviewed answer. Only labelled legacy links update automatically. Keep the server-side consent policy in place across upgrades. A 404 from the sponsor API unpairs a sponsor; do not use it as an outage fallback.

The previous sponsor implementation notes below are historical. Do not follow their deployment or automatic-publishing instructions for current clients.

## Archive: December 12 sponsor link and clean-time fix (`docs/mvp/sponsor-link.a.md`)

### Completed then
- **Sponsor link (`docs/mvp/sponsor-link.a.md` design A1):**
  - Member side (`src/lib/sponsor-link/publisher.ts`, `SponsorConnection.tsx`): encrypted AES-GCM snapshot uploads with hydration guard, 20 s debounce, 5 min minimum gap, 30 s / 2 min / 10 min retry, 40/day auto-cap, persisted `tooLargeFingerprint` guard, hidden QR reveal, and confirm-before-revoke.
  - Sponsor side (`SponsorView.tsx`, `src/components/sponsor-view/`): `/sponsor` route above member gate, fragment key stripped on load, IndexedDB link/snapshot/notes storage, step accordion, per-question & per-step private notes, **My notes** tab, backup/restore/copy, and spec 11.2 error/in-app-browser states.
  - Legacy fake sponsor connection removed (6 files, 4 store collections, 17 actions, `ShareBadge`, digest share button); Store Migration 11 rekeys step answers (`<step>:<questionId>`) and cleans old fields; `public/privacy.html` updated.
- **Clean-time bug fixed (`src/lib/time.ts`, `CleanTimeCard.tsx`, `Onboarding.tsx`, `EditProfileDialog.tsx`, `achievements.ts`, `metrics.ts`, Store Migration 12):**
  - Root cause: `<input type="date">` accepted keyboard-typed far-future years (e.g. `2928-07-23` -> `-329307` days) and UTC `max` / literal `Z` concatenation shifted local `Australia/Melbourne` dates into the future, while `daysSince` / `metrics` used `Math.abs` (turning future dates into huge positive sobriety milestones).
  - Added timezone-accurate validation (`buildCleanDateISO`), non-negative/null-safe `getCleanDays`, Migration 12 to sanitize stored future/invalid `profile.cleanDate` and clear false `sobriety-*` milestones, and `scripts/clean-time-self-check.ts` (`pnpm check:clean-time`).
- **GitHub & Vercel deployment:**
  - Private repo `RipKDR/recovery-companion-app` created and connected to Vercel project `recovery-companion-app` (`https://recovery-companion-app-omega.vercel.app`).
  - Added `.github/workflows/ci.yml` (`tsc -b`, `api` tsc, `lint`, `check:sponsor`, `check:clean-time`, `build`).
  - Private Vercel Blob store (`store_O8eKj2Z3JVGiJPTQ`) connected across Production, Preview, and Development (`BLOB_STORE_ID`) and verified end-to-end via OIDC (`PUT 204` -> `GET 200` -> `DELETE 204` -> immediate `GET 404` with `useCache: false`); `OPENCODE_API_KEY` configured in Vercel.

### Original follow-ups, not current instructions
1. **Run the manual two-phone test** (member Android build/PWA + sponsor phone camera/browser) per spec sections 14.11 and 16: pairing, edit + auto-publish, offline -> reconnect upload, backgrounding (`pause`), sponsor notes + JSON backup download, in-app browser warning, and Stop sharing -> immediate unpair.
2. **Optional allowlist hardening (spec 13.7):** Once paired, copy the member's 22-char link ID from **Sponsor link -> Details**, set `SPONSOR_LINK_IDS` in Vercel Environment Variables, and redeploy (remember to update on re-pair).
3. **Rebuild native Android APK/AAB** (`pnpm build && npx cap sync android`) so the device shell includes the sponsor link and clean-time fixes.
4. **GitHub Actions quota check:** Unblock GitHub account Actions billing/spending limit if green hosted CI runs on private repos are wanted (current runs hit GitHub `BuildFailed` `startup_failure` with 0 jobs started).

### Original risks
- **404 unpairs sponsor by design:** `/sponsor` deletes its stored link when `/api/sponsor-link` returns HTTP `404`; never deploy a rewrite or broken route that 404s `/api/sponsor-link`.
- **iOS Safari / PWA storage quirks (spec 16.7–16.8):** Plain iOS Safari may evict IndexedDB after 7 days of inactivity if `navigator.storage.persist()` is denied, and "Add to Home Screen" uses isolated storage from Safari — sponsors should keep JSON backups of notes (`My notes -> Back up notes`).
- **Android background uploads (spec 16.10):** Publisher uses `visibilitychange`; if Android WebView suspends in-flight uploads on backgrounding and delays until next resume, wire `@capacitor/app` `pause`/`resume` listeners.
- **Deferred polish cuts:** Export dialog sponsor-link wording (spec 8.4) and fifth-note backup reminder (spec 9.4.5) remain intentionally deferred.
- **GitHub Free private-repo limits:** Secret scanning / push protection returned HTTP `422` (requires GitHub Advanced Security / eligible plan on private repos).
