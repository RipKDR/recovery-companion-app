# Recovery Companion release and recovery

**Stop if a member might lose writing, lose access to Talk or share something they did not choose.** Preserve the original record. Never ask a member to clear app data, uninstall, send a backup, forward a sponsor link or paste text from their journal.

## Prepare a candidate

1. Name one release owner and one reviewer. Confirm `git status --short --branch`, `git rev-parse HEAD` and `git worktree list`. Keep feature work separate. Record the baseline and each candidate head. A dirty checkout is local evidence, not an exact release.
2. With Node 24 and pnpm 10, run `pnpm check:fast` at the root. It installs the frozen lockfile, checks types, lint and self-checks, and builds `dist`. If it fails, **do not** test leftover `dist`. Run affected suites, e.g. `node scripts/run-browser.mjs talk-load resilience sponsor-privacy`.
3. Once changes settle, run `pnpm check:full`. Use installed Chrome or install `pnpm exec playwright-core install chromium-headless-shell` and set `RC_BROWSER=chromium-headless-shell`. For a release candidate set `RC_WORKERS=2`, which is what hosted CI uses; the runner only picks 3 on an off-CI machine with at least 8 processors and 10 GiB free. Keep the printed evidence directory private. Check `gate.json` and `browser.json`: full scope, all expected names once, zero failures, current revision and matching build. Never use a filtered run as a release gate.
4. Require independent review, green CI on the exact head and the relevant device checks below. If anything changes, repeat. Only the owner authorises a merge: `master` deploys the live Vercel site. Never deploy a trial integration or publish screenshots as evidence.

## Check the release and respond

- **Web:** match the Vercel deployment commit to the approved head. An entry filename alone is not proof. Check the root and `pnpm check:live-headers` (read-only; no live API). Check a fresh visit, the previous version opening after update and an offline restart. Talk must work while the store is loading or unreadable. Use synthetic records in isolated profiles only.
- **Phones:** use a test API via `VITE_API_BASE` before building; native defaults to production. Rebuild then sync the relevant Capacitor shells. On Android and iOS test first open after update, offline writing, a failed save and retry, encrypted restore onto existing data, large text and a blank-recipient draft. With consenting testers only, check Talk after returning from a call and sponsor pairing, preview, send and Stop sharing on two devices. Never call a helpline to test it.
- **Incident:** stop releases. Record revision, platform, symptom category and first failed check, never personal content. Reproduce locally. Prefer a fix forward. Before reverting, exercise the previous client with a synthetic record saved by the new client. If it refuses or loses fields, **do not roll back**. Never remove reviewed-link consent enforcement or change `/api/sponsor-link` to return a catch-all 404: a 404 unpairs the sponsor. If compatible and owner-approved, restore the last known-good Vercel deployment, reconcile source and repeat web and device checks. Native installs need a compatible replacement build.

## Services and failure boundaries

| Service | What to check | Cost / fallback |
| --- | --- | --- |
| GitHub Actions, `.github/workflows/ci.yml` | Exact SHA, failing step and command; download the `gate-evidence` artifact for `gate.json` and `browser.json`. Reproduce locally; preserve the original failure. | Hosted runner minutes depend on plan. Local results do not replace CI. |
| Vercel `recovery-companion-app`, `vercel.json` | Deployment, SPA routes, security headers, real 404s for missing assets. | Hosting, function and traffic usage; check billing before scaling. Keep cached shell and user storage intact. |
| Private Vercel Blob, `api/sponsor-link.ts` | Store binding and availability; `SPONSOR_LINK_IDS` if configured. Preserve `X-Sponsor-Consent` and stopped-link policy. Never log IDs, tokens, keys or payloads. | Storage, operations and transfer. On failures keep local work; never auto-retry a reviewed send. |
| OpenCode, `api/ai-sponsor/chat.ts` | `OPENCODE_API_KEY`, `AI_MODELS`, Blob budget and provider status. 429 can be a shared limit; 503 can be configuration or storage. | Model usage plus Blob operations. `AI_DAILY_REQUEST_LIMIT` defaults to 500 requests, not a currency cap. Owner can disable with `0`. Keep writing and Talk available. |
| NA Australia, Virtual NA and BMLT daily files | Run `pnpm check:upkeep` manually from a maintainer machine, or let `.github/workflows/upkeep.yml` run it weekly on the default branch (`rehearse_failure` input for the red path; exit 2 is a summary warning, any other non-zero code fails). Feed HTTP errors and network failures are FAIL; a blocked help page is REVIEW. Investigate unavailable pages manually. Check phone details against the official source before updating dates. All eight entries were last checked on 25 Dec 2026 and reach 90 days together on 25 March 2027: re-check two entries per quarter to spread the dates. | No paid feed assumed. Keep last known listings and name the source. Never use the restricted live aggregator API. |

Exact prices and remaining quotas are account-specific. Check provider dashboards; keep credentials in their original secret stores. Keep one redacted verification record per attempt: outcome, build, reviewer, suite coverage, wall time, remaining device or owner decisions and rollback compatibility.
