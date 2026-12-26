# Recovery Companion: evidence audit, SWOT, backlog and faster workflow

- Date: 26 December 2026 (Australia/Melbourne)
- Revision audited: `master` @ `a16d399` (same as `origin/master`), repo `RipKDR/recovery-companion-app`
- Production: `https://recovery-companion-app-omega.vercel.app` (read-only GET by me; no live `/api/**` called)
- Prepared by: Hermes Agent for Harry
- Status: strategy deliverable. Nothing committed, pushed or deployed. Browser checks used synthetic data against a local production preview; screenshots and logs live outside Git under `C:/Users/harri/AppData/Local/hermes/cache/scratch/rc/`.

How to read this file: every factual claim is tagged with a ledger row `[Lxx]` defined in section 7. Ledger rows carry a status, the evidence, the revision and the date. If a number is a projection it says ESTIMATE. See section 6 for the marking and verification method.

**Follow-up (26 December 2026, later the same day):** section 9 records the uncommitted implementation that answers several items below (fast/full gate, upgrade checks, private problem report, manual upkeep check, docs) and a scratch rehearsal of the four unmerged feature branches. Sections 1–8 remain the baseline audit of `a16d399`; where they say "planned", check §9 for the current local state.

---

## 1. Bottom line

The product is healthy on the surface and late on the quiet work.

1. Live HTML and the local build of `a16d399` reference the same entry script, `assets/index-wnmuBw3R.js`. That checks the filename, not every deployed asset or API. CI passed on that revision. The local gate passed all fast checks and 18/18 browser suites. `[L01] [L02] [L03] [L04] [L06]`
2. Four feature branches have committed work but no open PR at audit time. Every pair conflicts in test registration. The completed browser run tested `master`, not those branches or their combined behaviour. `[L07] [L08] [L09] [L29]`
3. The declared next slice, 02 "Upkeep net", is mostly unbuilt (no runbook, no CLAUDE.md, no dependency automation, no scheduled checks, no broken-app report). `[L12] [L15]`
4. The project state is written in several places that disagree: FINDINGS has 8 of 140 boxes ticked while PROGRESS claims partial progress in three more slices; HANDOFF.md is a fortnight old and stale. `[L12] [L14] [L28]`
5. The verification loop is slow in CI (7m32s job, 87% of it browser time, 2 hard-coded workers) but fast locally for checks (16.7s). The honest speed opportunity is a two-lane workflow with targeted suites plus CI sharding, not a 100x claim. `[L03] [L04] [L16]`

Highest-impact order I recommend: make state truthful and make the gate one command (small), complete slice 02, then land the four branches serially with a full gate each, then slice 03 remainder, then slice 10 (the sponsor reply loop). Details in section 5.

---

## 2. Evidence run this session

All commands ran from `C:/Users/harri/Documents/repos/recovery-companion-app-rc` on Node v24.18.0, pnpm 10.28.0, git 2.56.1, 14 cores, installed Chrome.

| Check | Result | Time |
| --- | --- | --- |
| `git status --short --branch` | clean, `master...origin/master` | - |
| Production GET + script hash | HTTP 200, `assets/index-wnmuBw3R.js`, title "Recovery Companion" | 0.42-1.09s |
| Local build `dist/index.html` hash | `assets/index-wnmuBw3R.js`, 2.8 MB dist | build 9.14s |
| First `tsc -b` / `pnpm build` before install | FAIL: `TS2307: Cannot find module '@photostructure/tz-lookup'` | - |
| `pnpm install --frozen-lockfile` | added `@photostructure/tz-lookup 11.8.0`, exit 0 | 1.64s |
| `tsc -b` | exit 0 | 1.98s |
| `tsc -p api/tsconfig.json --noEmit` | exit 0 | 0.86s |
| `oxlint` | exit 0 | 0.38s |
| `check:sponsor`, `check:clean-time`, `check:ai-budget` | exit 0 each | 0.79 / 2.23 / 0.77s |
| `backup-roundtrip-self-check.mjs` | exit 0 | 0.51s |
| `pnpm build` (after `rm -rf dist`) | exit 0 | 9.14s |
| `node scripts/run-browser.mjs` (Chrome, all defaults) | 18 PASS, 0 FAIL, inner exit 0 | Local wall time not captured |
| CI run `51722648249` on `a16d399` | success; browser step 6m35s | 7m32s job wall time |
| `git merge-tree` probes | master+branch clean; branch+branch conflict (see L08) | - |
| Dependabot alerts API | 33 returned, all `fixed`; 0 open | - |
| `pnpm audit` | "No known vulnerabilities found" | - |
| `pnpm outdated` | 42 packages behind latest | - |

Not run this session (marked OPEN or REPORTED in the ledger): gates on the four feature branches at their current heads, any physical phone test, any live API call, any CI sharding trial, any real-member trial. I did not tick or change any project file except adding this report.

---

## 3. Where the work stands

Source of truth: `docs/overhaul/BRIEF.md`, `docs/overhaul/FINDINGS.md`, `docs/overhaul/PROGRESS.md`, `HANDOFF.md`, README, git history, GitHub. `[L12] [L14]`

Recently landed: 12 PRs (#7-#18) merged between 24 Dec 15:12Z and 25 Dec 04:12Z (13h). `[L22]` Last push to master: 25 Dec 04:21Z, about 25h before this audit. No open PRs or issues. `[L22]`

| Slice | PROGRESS state | Notes / evidence |
| --- | --- | --- |
| 01 People first | live, PR #16 | FINDINGS slice 01: 8/8 ticked. `[L12]` |
| 02 Upkeep net | "next" | Missing its artefacts; see L15. `[L12] [L15]` |
| 03 Tonight's meeting | partial | NA lists load worldwide by themselves; home group and "this one has moved" still to do. `[L12]` |
| 04 The look | not started | Owner pick needed. `feat/colours` is unmerged related work. `[L07]` |
| 05 Five tabs, shorter app | "new bar done; clean-up still to do" | FINDINGS tick box still empty. `[L28]` |
| 06 Today, 07 Nothing made up, 08 Second time through, 09 Our own questions | not started | 09 needs owner permission decision. `[L12]` |
| A Gate: real people | owner | about five members; not started. `[L13]` |
| 10 Your sponsor answers | not started | BRIEF: "Nothing else on this list matters as much." |
| 11-14, 16-18 | not started | lock/backup, coming back, people with a memory, your story, new here, pen/voice/thumb, without opening it |
| 15 In the room | first version built | line, your share, bingo, logged on the way out (PR #17). `[L22]` |
| 19-24 | trial / owner / other-fellowship dependent | not started |
| FINDINGS | 140 checklist items: 8 checked (all slice 01), 132 open | `[L12]` |
| Owner-only checklist | 12 open items in PROGRESS | `[L13]` |

Unmerged worktrees/branches (all clean, all contain `master`):

| Branch | Worktree | Ahead of master | Head | Subject | Diff vs master |
| --- | --- | --- | --- | --- | --- |
| `feat/voices-books-colour` | `Documents/repos/rc-wt/integration` | 1 | `90fb9c6` | Room for step books, voice notes and their recordings | 11 files, +458/-14 |
| `feat/books` | `Documents/repos/rc-wt/books` | 11 | `d4978d7` | Open onto the real page, and make the shelf and paper read as books | 51 files, +4470/-503 |
| `feat/colours` | `Documents/repos/rc-wt/colours` | 12 | `2adf97f` | Pick the pocket suite's second look through the Colour row | 33 files, +2186/-48 |
| `feat/voices` | `Documents/repos/rc-wt/voices` | 12 | `2556838` | Voices checks: wait for a sheet's Back entry before loading a page | 49 files, +4614/-78 |
| `feat/motion` | `C:/Users/harri/rc-wt/motion` | 6 | `2238988` | Motion suite: phone contexts and real touch only | 55 files, +1949/-193 |

Facts about the branches: `[L07] [L08] [L09] [L10] [L26] [L29]`
- Each branch builds on shared groundwork `90fb9c6` (step-books store, voice-note fields, store types/state). That commit is the whole of `feat/voices-books-colour`.
- `git merge-tree master <branch>` is clean for each of the four.
- Every pair of branches conflicts. Every pairwise conflict includes `scripts/run-browser.mjs`; `colours` + `voices` also conflict in `.github/workflows/ci.yml`. No other conflicted files were reported by merge-tree.
- Each branch adds one browser suite: `check-books.mjs`, `check-colours.mjs`, `check-voices.mjs`, `check-motion.mjs`. `colours` adds `check:palette` + `scripts/palette-self-check.ts`; `voices` adds `check:voice-link` + `scripts/voice-link-self-check.ts`, `api/voice-link.ts`, `leave.html`, privacy and iOS permission changes. If all four land: 18 -> 22 browser suites, two new self-checks, two new CI steps. `[L27]`
- Ancestors of the heads include three commits titled "WIP before the Claude usage limit stopped the run (untested)" (`83484c5`, `5a552ab`, `18b36a8`). Later commits exist, but no gate result at any current head is recorded. `[L25]`
- Scratch logs from the previous session show partial passes at earlier commits (books lane green at `83484c5`; voices reported suite passes mid-branch) and provider usage-limit errors. Those do not describe the current heads and are REPORTED only. `[L25]`

Housekeeping state: `[L15] [L18] [L19] [L20] [L21]`
- `preview/new-design` worktree (Documents/repos/recovery-companion-app) is 0 ahead / 63 behind master, with untracked `.claude/` and `.impeccable/`.
- Six merged remote branches still exist: `chore/clear-debt`, `claude/sweet-volta-woiamz`, `fix/budget-creation-race`, `harden/release-gates`, `rc/human-support`, `claude/practical-lamport-jy4mkv`; local `rc/human-support` and `redesign/keyring-home` (remote gone) also remain.
- Native Android artefacts in `Documents/RecoveryCompanion-android/` are `recovery-companion-edc896e.apk/.aab`, built 25 Dec 06:56 local from `edc896e` (PR #15 merge). Master is three PRs later (#16-#18).

---

## 4. SWOT (ranked by observed impact)

Ranking is by evidenced impact on members keeping the app working and on the ability to ship safely, strongest first in each group. Each item cites its ledger evidence.

### Strengths

- S1. **The web entry point agrees with a passing build.** The live page returned HTTP 200 and referenced the same entry filename as local `a16d399`; CI passed on that commit. `[L01] [L02] [L03]`
- S2. **A real safety net already passes.** 18 browser suites (support dialog and held-read harness, first contact, sponsor privacy/separation/revocation, drafts, resilience/restore, walk, accessibility, offline) plus three TypeScript self-checks and the backup round-trip all pass on master locally and in CI. 140 findings and the invariants behind them are documented. `[L04] [L06] [L03] [L12]`
- S3. **The fast local checks are cheap.** Types, API types, lint, three self-checks, backup round-trip and the Vite build total 16.7s locally (18.3s including a frozen-lockfile install). `[L04]`
- S4. **Privacy architecture is deliberate and currently clean.** Offline-first, no accounts/ads/tracking, encrypted sponsor links, policy updated with data changes; 0 open Dependabot alerts, `pnpm audit` clean, 33 alerts already fixed (32 dev, 1 runtime). `[L18] [L19]`
- S5. **Direction and backlog exist and are usable.** BRIEF (24 slices, rules, done criteria), FINDINGS (140 checks), PROGRESS, PRODUCT. 12 PRs landed in 13h on 24-25 Dec. `[L12] [L22]`
- S6. **Four features are largely written.** books, colours, voices and motion total thousands of committed lines plus four new browser suites and two new self-checks, waiting only for integration and verification. `[L07] [L29]`
- S7. **Broad platform foundation.** React 19/TS 7/Vite 8 PWA with Capacitor iOS/Android, offline worker, 246 source TS/TSX files, and in-repo guidance skills for privacy, offline, accessibility and e2e. `[L01] [L19]`

### Weaknesses

- W1. **Valuable work is stranded unmerged.** Four branches, none with a PR, every pair conflicting (at least `scripts/run-browser.mjs`; plus `ci.yml` for colours+voices). Three contain untested-WIP ancestry. No recorded gate at any current head. `[L07] [L08] [L09] [L25]`
- W2. **The local environment drifted from the lockfile and the gate is not in the repo.** My first `tsc -b` and build failed with `TS2307` for `@photostructure/tz-lookup` until `pnpm install --frozen-lockfile` (1.6s). The working full-gate script `gate.sh` lives only in scratch, not in `scripts/`. `[L05]`
- W3. **Browser checks dominate CI.** 7m32s job; browser step 395s (87% of job); 2 workers hard-coded in `run-browser.mjs`; no shards, no cancel-in-progress, no schedule. Slowest suites: finder 127.5s, reflections 124.8s, avatar 77.9s, personal 67.0s, resilience 60.2s. `[L03] [L16] [L17]`
- W4. **The status documents need clearer scope.** Partial progress is not the same as closing a finding. The older handoff describes automatic sponsor publishing, while the current README distinguishes reviewed and legacy links. There really is no `test` package script; point contributors to the named checks instead. Document new checks when their branch lands. `[L12] [L14] [L23] [L24] [L28]`
- W5. **Slice 02 "Upkeep net" is missing.** No `CLAUDE.md`/`AGENTS.md`, no `docs/RUNBOOK.md`, no `CARETAKER-LOG.md`, no `.github/dependabot.yml`, automated security fixes disabled, no scheduled check workflow, no "Something's broken" report path. `[L15] [L18] [L16]`
- W6. **Dependency drift is queued without automation.** 42 packages behind latest, including majors (tailwind 3 -> 4, framer-motion 14 -> 15, @vercel/blob 2 -> 3, fontsource 5 -> 6, Capacitor 9.0 -> 9.2) and tool minors (TypeScript 7.0.2 -> 7.1.2, playwright-core 1.63 -> 1.66.1, oxlint 1.96 -> 1.99). `[L19]`
- W7. **Housekeeping debt.** 6 merged remote branches still present; obsolete `preview/new-design` worktree (63 behind, untracked dirs); several worktrees sit under Google-Drive-synced Documents although the project skill says new ones belong in `C:/Users/harri/rc-wt`; Android APK/AAB is 3 PRs behind master. `[L20] [L21]`
- W8. **Migration evidence is narrow.** v13 -> v15 is covered (browser resilience seeds version 13; backup round-trip asserts migrateState from version 13 to 15); no per-version matrix for every older version still supported, and the in-flight branches add storage. `[L26] [L10]`

### Opportunities

- O1. **Slice 10 (sponsor answers) is the highest-value unbuilt feature.** BRIEF calls it the strongest reason to open the app and says nothing else on the list matters as much; today sharing is one-way. `[L12]`
- O2. **Land the in-flight features.** They are written; the pairwise conflict surface is tiny (one registration line in `scripts/run-browser.mjs`, plus `ci.yml` for two branches). A trial-merge plus full gate can turn the committed work (13,219 insertions across the four branch diffs vs master; shared base `90fb9c6` counted once per branch) into shipped value. `[L07] [L08] [L09]`
- O3. **Slice 02 costs little and protects everything.** Runbook + CLAUDE.md + dependabot config + scheduled checks + bug-report path remove single-person failure modes and answer "who keeps this alive". `[L15]`
- O4. **Finish slice 03's remainder** (home group pin, "this one has moved", real "starting soon" search, distance ordering) — visible member value on the default screen for meetings. `[L12]`
- O5. **Simplify without losing access (slices 05/07).** Keep More, Steps and Journal reachable per `PRODUCT.md:31-32`. Test blank optional check-ins separately. A passing browser run is not evidence that members want features or saved history removed. `[L12]`
- O6. **Gate A and real-phone tests.** Five real members plus the owner's two-phone sponsor test would replace assumption with evidence; today no member feedback exists ("What people said: Nothing yet"). `[L12] [L13]`
- O7. **A two-lane verification workflow** (section 6): run local checks and affected suites while editing, then all checks on the candidate. Split CI only if a like-for-like trial proves it faster without losing coverage. The 16.7s local sample excludes browsers. `[L03] [L04] [L16] [L30]`
- O8. **Roadmap of people-first features (11-14, 16-18, 19-24)** with cheap trials written down; slots in once Gate A gives signal. `[L12]`

### Threats

- T1. **Data-loss or privacy regression from a careless merge.** Books, voices and colours change store types/state/backup/import files; motion touches HumanSupport.tsx and check-support; pairwise conflicts plus WIP ancestry make blind merges dangerous. Impact: highest (member writing and safety). `[L07] [L08] [L10]`
- T2. **Every merge to master auto-deploys production.** There is no staging step; BRIEF says merging is releasing. One bad merge reaches members immediately. `[L02] [L03]`
- T3. **Single-maintainer bottleneck and provider limits.** 12 owner-only checklist items are open, no runbook and no second releaser, and previous sessions hit provider usage limits mid-run (the branches carry WIP commits). `[L13] [L15] [L25]`
- T4. **Unverified claims can pass as done.** Four branches have no PR and no head gate; no physical-device run exists for the new work; native artefacts are stale; FINDINGS ticks lag PROGRESS. `[L07] [L21] [L25] [L28]`
- T5. **Dependency, toolchain and platform drift.** 42 pending updates, majors included, automation off; Capacitor/iOS/store rules and SDK deadlines move at the same time. `[L19] [L18]`
- T6. **Backlog over capacity and copyright exposure.** 132 open findings and 23 slices compete with four unfinished branches; slice 09 flags all 492 step questions as unverified for copied wording and needs an owner permission decision. `[L12] [L13]`
- T7. **Cost and service limits.** Writing Helper has a shared daily budget (default 500) in Vercel Blob; the AI provider key and quota are external; the prior session log shows OpenCode Go workspace balance exhausted mid-run. `[L25]`

### Trends (observed direction)

- TR1. **High tempo, then pause.** 12 PRs in 13h on 24-25 Dec, then ~25h with no merge while four branches queue unmerged. `[L22] [L07]`
- TR2. **More checks are waiting to be integrated.** 18 suites now; 22 if the four branches land. Finder and reflections were the two longest CI suites. `[L17] [L27]`
- TR3. **Hardening has replaced feature rush.** Recent landed PRs are fixes (wait for saves, Android location, open old records, sponsor send-once, restore merging). `[L22]`
- TR4. **Dependency churn with no automation.** 33 Dependabot alerts fixed since 11 Dec; 42 outdated packages now; no dependabot.yml. `[L18] [L19] [L15]`
- TR5. **Docs-as-state is drifting.** PROGRESS, FINDINGS, HANDOFF and copilot-instructions now disagree at the edges, while work keeps landing. `[L12] [L14] [L28]`

---

## 5. What needs to be done (ranked)

Owners: **A** = agent work, **O** = only the owner can decide/do, **O+A** = owner decides then agent builds. "Done when" is the pass condition.

### P0 - before any next merge or release

| ID | Item | Owner | Done when |
| --- | --- | --- | --- |
| B1 | **Trial-merge the five branch heads in one integration worktree** (base `90fb9c6`, then books, colours, voices, motion), keep every suite in `scripts/run-browser.mjs` and both new CI steps; run the full gate on the trial-merge result. | A | `GATE GREEN` on the merged tree; conflict list matches L08; no check weakened. |
| B2 | **Verify each branch at its own head before landing**, with the older-record and backup tests that touch its storage changes. Record pass/fail lines per branch. | A | Gate output per head attached to its PR; unknown = not merged. |
| B3 | **Make the state truthful.** Tick FINDINGS for shipped items (or say partial), update PROGRESS, replace or delete stale HANDOFF.md, fix copilot-instructions' "no test script" line, add new suites/checks to README. | A | Same PR that ships the change; FINDINGS/PROGRESS/README agree. |
| B4 | **Put the gate in the repo and make it preflight-safe.** `scripts/gate.sh` (use the scratch version as starting point): `pnpm install --frozen-lockfile`, fast checks, build once, browser suites, own log directory per run, timings; `set -o pipefail`. | A | One command reproduces the CI gate locally and fails loudly on a stale lockfile. |
| B5 | **After an authorised release:** confirm the deployed revision, compare entry filenames, check live headers and run an isolated synthetic smoke test without live API traffic. | A | Record each result separately. If a check fails, stop further releases. Prefer a forward fix; do not roll back across a storage version or sharing-consent change without a compatibility test. |

### P1 - complete slice 02 "Upkeep net" (declared next slice)

| ID | Item | Owner | Done when |
| --- | --- | --- | --- |
| B6 | Runbook `docs/RUNBOOK.md`: how to release, undo a release, where each service lives (Vercel project, Blob store, `OPENCODE_API_KEY`, AI budget, sponsor links), what breaks and what to do. | A | Someone who has never seen the repo can follow it. |
| B7 | `CLAUDE.md` (and/or `AGENTS.md`) pointing future sessions at BRIEF/PROGRESS/FINDINGS and the rules. | A | Present at repo root. |
| B8 | Dependency automation: `.github/dependabot.yml` (grouped, scheduled), enable automated security fixes; take updates one PR at a time, reading majors' notes first. | A (+O for policy) | Config committed; alerts/updates arrive grouped; `pnpm outdated` count falls with green CI. |
| B9 | Scheduled independent check workflow: meeting lists answer (3 cities, 3 countries), outside links open, help numbers not past check date; failure opens/updates one issue. | A | A deliberately broken link/list turns it red once, then restored. |
| B10 | "Something's broken" in Settings: opens an email draft with app version + recent error names, shown before sending, no member text. Needs the owner's email address. | O+A | Draft opens; nothing sent without tap. |
| B11 | Migration regression coverage across every still-supported older store version (extend existing v13->v15 coverage in check-resilience / backup roundtrip), especially before storage-changing branches land. | A | Deliberately broken migration turns a check red; restored. |

### P1 - unmerged features (after B1-B5, serially)

| ID | Item | Owner | Done when |
| --- | --- | --- | --- |
| B12 | Land shared groundwork `90fb9c6` first as its own PR, with gate. | A | Merged; prod hash changes; smoke passes. |
| B13 | Land `feat/colours` (keytag-driven palette, Colour chooser, palette self-check, CI step) with blind review. | A | Full gate; `check:palette` in CI; 320/390 screenshots reviewed; merged with `--match-head-commit`. |
| B14 | Land `feat/voices` (voice notes on keytags, `/leave` page, `api/voice-link.ts`, voice-link self-check, privacy + iOS permission) with blind security/data-safety review. | A | Full gate; privacy.html matches deletion timing; two-tab and delete-everything checks pass; merged. |
| B15 | Land `feat/books` (step work as books: shelf, reader, cover editor, drawing pad) with blind review. | A | Full gate; reader safety (Talk one tap, bottom bar hidden) verified; merged. |
| B16 | Land `feat/motion` (mobile fit, system Back, reduced motion, touch contexts) with blind review, then re-check support/Talk invariants. | A | Full gate; no delay/animation on Talk/emergency; merged. |

### P2 - finish partial slices and simplify

| ID | Item | Owner | Done when |
| --- | --- | --- | --- |
| B17 | Slice 03 remainder: home group pin, "this one has moved", real starting-soon two-hour search, distance ordering, AA feed if licences allow. | A | Member opens to next meeting within 3 taps; offline shows last results. |
| B18 | Slice 05: reconcile older removal proposals with `PRODUCT.md:31-32`. Preserve the five-tab bar and existing features until the owner approves specific retirements. | O+A | More still leads to Steps and Journal. Previous routes, local records and exports work; no changes to saved history without explicit approval. |
| B19 | Slice 06 "Today" + `docs/overhaul` upkeep: Home answers how long / who / where tonight inside 360x640; update docs. | A | Done-when from BRIEF slice 06. |
| B20 | Slice 07 "Nothing made up": optional blank moods/cravings; HALT into four actions; worksheets folded away; no default mood saved. | A | Saving an untouched check-in records no mood. |
| B21 | Slice 08 "Second time through" (rounds storage across 5 places, backup/restore/sponsor link) — do after 02 and before 09. | A | Existing answers appear as round one; backup/restore carries rounds. |
| B22 | Slice 09 "Our own questions": original Step One questions + ids never used before, owner/sponsor reads first. Needs owner permission decision on existing wording. | O+A | No old wording ships; old answers intact; ids unique. |
| B23 | Housekeeping: prune merged branches, remove `preview/new-design` worktree after checking untracked dirs, move new worktrees to `C:/Users/harri/rc-wt`, rebuild Android after landings. | A | `git worktree list` and `git branch` clean; APK/AAB match master. |

### P3 - member-value features and trials

- B24. Gate A: owner finds ~5 members to try it; record answers. **O**
- B25. Slice 10 "Your sponsor answers" (reply loop, multi-link sponsor page, voice replies) — the largest member-value item. **O+A**
- B26. Slices 11 (app lock + automatic encrypted backup), 12 (coming back), 13 (people with a memory), 14 (your story). **A**
- B27. Slices 16-18 (new here pocket pack, pen/voice/thumb, widgets/voice shortcut). **A**
- B28. Trials for 19 (The Ring), 20 (keytag that talks), 21 (walk me in), 22 (write together), 23 (wider doors), 24 (captions). **O** first, then A.

### Owner-only checklist (copied from PROGRESS.md, all open) `[L13]`

1. Confirm or change the three working assumptions in BRIEF.
2. Ring someone from Talk on a real iPhone and a real Android phone, hang up, see the next person offered (slice 01).
3. Give an email address for "Something's broken" (slice 02).
4. Ask your area/regional service committee about an NA World Services agreement for the daily JFT text, if wanted in-app.
5. Use the room in a real meeting and say what got in the way.
6. Pick a look (slice 04).
7. Check the keytag colours match your area (slice 04).
8. Say whether written permission exists for any step questions; read the first new set (slice 09).
9. Find about five members to try it (Gate A).
10. Test the sponsor link on two real phones.
11. Ask your home group to try The Ring by hand (slice 19).
12. Find a second person who could make a release.

---

## 6. The workflow: what is slow now, and the faster one

### 6.1 Measured baseline (26 Dec 2026, `a16d399`)

| Stage | Measured | Source |
| --- | --- | --- |
| Local fast checks: tsc, api tsc, oxlint, 3 self-checks, backup round-trip, build | 16.7s total (plus 1.6s `pnpm install --frozen-lockfile`) | my run, L04/L05 |
| Local full browser suite (18 suites, 2 workers, installed Chrome) | 18/18 PASS; local wall time unknown | completed log and inner exit, L06 |
| CI job wall | 7m32s (`gh run list` shows 7m51s end-to-end) | run 51722648249, L03 |
| CI browser step | 395s (87% of job) | jobs JSON, L03 |
| Runner summary field, local / CI | 721,410 ms / 763,233 ms as printed; not used to infer speed | runner output, L06/L17 |
| Slowest suites | finder 127.5s, reflections 124.8s, avatar 77.9s, personal 67.0s, resilience 60.2s | L17 |
| CI overhead outside browser | ~50s total (install, type/lint/checks, build, Playwright 28s) | L03 |
| Targeted rechecks | already supported locally by passing suite names to the runner | README, L24 |

**Timing correction.** `scripts/run-browser.mjs:14,19,23` measures each child with `Date.now()` and adds the durations from two concurrent workers. Intervals overlap and include time waiting for I/O. The printed totals are neither CPU time nor end-to-end elapsed time. They are recorded above as log output, not independently reconciled measurements. Only the CI timestamps establish a full browser-step duration here. The local log ends with `EXIT=0`; the outer shell's success alone would only establish that it wrote the exit marker.

### 6.2 Why it is slow

- The default CI job runs every suite. The two longest each took roughly two minutes. Locally, named suites already give earlier feedback; they cannot establish that the rest passed.
- Fast checks have individual step results but no separate required job status. A failed step is actionable immediately; the whole job stays pending until the browser work finishes.
- The README already documents named suites. What is missing is a rule for choosing them and a guard against testing an old build after a failed command.
- All four branches edit `scripts/run-browser.mjs`. Only colours and voices also conflicted in the CI workflow. Assign one integration owner to check the combined suite manifest.

### 6.3 Proposed loop: "Frame -> Fast lane -> Full lane -> Blind review -> Deploy check -> Ledger"

Purpose: spend seconds on every edit, pay minutes only when the tree is final, and never let an unverified claim reach PROGRESS or production.

0. **Preflight (about 10s).** `git fetch`; confirm branch base and clean tree; `pnpm install --frozen-lockfile`. Never skip: this is the step that caught the `@photostructure/tz-lookup` failure.
1. **Frame (one item).** Pick one item from section 5. State in one sentence what a member will notice and one pass condition. If it needs the owner, stop and ask.
2. **Scout.** Cheap `locate`-style read-only scouts for file:line maps; read only the files the change touches. No edits from scouts.
3. **Fast lane (per edit).** Run the fast checks, then affected suites by name. For support use `talk-load first-contact support`; for saved writing use `drafts resilience reflections`; for meetings use `meetings world finder`; for sponsor sharing use `sponsor-privacy sponsor-separation sponsor-revocation`. Include `walk` for navigation. For shared storage, routing, offline, permissions or uncertain impact, run the full set. Mark targeted runs **partial**.
4. **Full lane (on the final tree, before a PR).** Use section 7.5 until the proposed `scripts/gate.sh` exists. Build successfully before testing. Capture one fresh log per attempt, record the inner runner exit, and compare the set of passing names with the entire expected manifest. A failure, missing result, duplicate or unknown suite blocks the gate. CI must run on the same head.
5. **Blind review.** A different model/reviewer gets only the outcome and the diff, not the diagnosis. Fix findings; re-run the affected lane.
6. **Land serially.** One PR per feature; rebase on current master; keep every suite in `run-browser.mjs` (append-only defaults); resolve conflicts by keeping both sides' additions; merge with `--match-head-commit`.
7. **Deploy check.** Compare live HTML script hash with local `dist/index.html`; run `pnpm check:live-headers`; synthetic smoke. Record both pass/fail, not just "deployed".
8. **Ledger + state (same PR).** Update PROGRESS/FINDINGS and ledger rows with fresh evidence lines. No "done" without a row.

### 6.4 Tooling changes that make it real

| Change | Current | Proposed | Evidence / expectation |
| --- | --- | --- | --- |
| Gate script in repo | exists only in scratch | `scripts/gate.sh` with preflight + per-run logs + timings | removes W2 failure; makes L04 repeatable |
| Package preflight | none | `pnpm install --frozen-lockfile` first | fixes L05 class of failure in 1.6s |
| CI fast job | folded into browser job | separate `fast` job (install/type/lint/self-checks/build) + `browser` job `needs: fast` | fast signal ~1 min (ESTIMATE from 50s overhead); no extra code risk |
| CI browser shards | 1 job, 2 workers | matrix of 4 shards, balanced from L17 timings, 2 workers each, `fail-fast: false`, cancel-in-progress at workflow level, upload logs/screenshots on failure, cache the Playwright browser | ESTIMATE ~3.5-4.5 min browser job (floor = longest suite 127s + ~60-80s setup); measure on a throwaway PR before adopting |
| Worktree lanes | ad hoc | one feature per worktree outside Drive-synced dirs (`C:/Users/harri/rc-wt/<name>`); shared files (`run-browser.mjs`, `ci.yml`, `package.json`, store types) changed on the base branch first, then rebased | removes the repeat pairwise conflict seen in L08 |
| Targeted suites | available by name, undocumented in workflow | choose per change; full gate only pre-PR and on integration | saves most of the 6 min per edit locally |
| Review independence | not recorded for the four branches | blind reviewer for every merge (option=review on a different model, or another real reviewer); never call the same model "independent" | gates T1/T4 |
| State of truth | 4 competing files | PROGRESS + FINDINGS updated in the PR; HANDOFF.md retired; copilot-instructions fixed | closes W4 |

What I would not do: raise browser concurrency on this laptop (a previous handoff notes memory pressure; my 2-worker run was clean) or cut any suite from the default run to save time. Shard on CI; never weaken checks.

### 6.5 Honest speed claim

- **No measured speedup yet.** The local 16.7s subset and the 452s full hosted job differ in coverage, machine and environment. Dividing one by the other does not measure an improvement. Sharding remains an estimate.
- **Test the proposal:** on one immutable revision, alternate the baseline and proposed schedules on equivalent runners, with the same browser, cache policy, fixtures and suite manifest. Record at least five paired runs. Time the entire job and the first actionable result separately, from start to exit. Record queue time, runner minutes, failures and retries separately; do not discard failed attempts.
- **Mark faster only if** the same checks run exactly once per candidate, failures propagate, and median full wall time drops without increased flakiness. Report sample size, median, range, and the ratio of baseline median to candidate median. If checks are missing, duplicated or skipped, reject the result regardless of speed. `[L30]`

---

## 7. Marking and verifying everything: the Claim Ledger

### 7.1 Status vocabulary (the only allowed tokens)

| Token | Meaning | Required evidence |
| --- | --- | --- |
| `VERIFIED` | Reproduced this session on the stated revision by a command run by me, or by two independent sources | command + key output line + revision + date |
| `MEASURED` | Numeric baseline taken this session; value recorded with unit and method | command + value |
| `REPORTED` | Stated by GitHub/CI, another tool, or a previous session's log; not re-run here | source name + id/path + date |
| `OWNER` | Needs Harry's decision/action; cannot be closed by an agent | what is needed from owner |
| `OPEN` | Not checked yet; not usable as fact | why it is open |
| `ESTIMATE` | Projection, explicitly not a result | basis and what would measure it |

### 7.2 Rules

1. A claim moves to `VERIFIED` only with evidence produced on the exact revision; if code changes, the row goes back to `OPEN`.
2. `VERIFIED` for release/safety/privacy claims needs two independent sources (example: local build hash equals live HTML hash; local gate plus CI on the same head).
3. SWOT/backlog statements cite ledger IDs. If a statement has no ledger ID, it is opinion and is worded as such.
4. Numbers always carry a unit and a source; estimates carry the word ESTIMATE and the test that would replace them.
5. Duplicate/unknown IDs are defects. A simple check extracts `[Lnn]` references and fails if one is undefined (I ran this check on this file; see 7.4).
6. Independent review: a reviewer who did not write the change gets the claim list plus the commands, not the narrative, and re-runs a sample (one fast check, one browser suite, the production hash check, ledger spot-check).
7. A "done" report must list unresolved rows (OWNER/OPEN/ESTIMATE) separately from verified results. Never describe an untested branch, device or service as verified.

### 7.3 Ledger for this audit (revision `a16d399`, 2026-12-26)

| ID | Claim | Status | Evidence | Confidence |
| --- | --- | --- | --- | --- |
| L01 | master = `a16d399`, equals `origin/master`; working tree clean at baseline (after this report was written, `docs/audits/` is the only untracked addition) | VERIFIED | `git status --short --branch`, `git log -1` | High |
| L02 | Production HTTP 200; live HTML and local `a16d399` HTML referenced `assets/index-wnmuBw3R.js` | VERIFIED | live root GET and `dist/index.html` entry filename comparison | High for filename only; deployed revision and APIs not verified |
| L03 | Latest CI run `51722648249` on `a16d399` succeeded; job 7m32s (04:13:07-04:20:39Z); browser step 395s; Playwright install 28s; build 5s | VERIFIED | `gh run view 51722648249 --json jobs`; `gh run list` | High |
| L04 | Local gate on master passes: tsc 1.98s, api tsc 0.86s, oxlint 0.38s, sponsor 0.79s, clean-time 2.23s, ai-budget 0.77s, backup 0.51s, build 9.14s = 16.7s excluding install | MEASURED | my terminal logs in scratch `rc/gate-*.log` | High |
| L05 | Existing checkout failed `tsc -b`/build with `TS2307 @photostructure/tz-lookup`; `pnpm install --frozen-lockfile` restored the missing package in 1.64s | VERIFIED | session error output and successful rerun; the rerun reused the typecheck log path | High |
| L06 | Local Chrome: 18 distinct default suites passed, no failures; inner exit 0. No local wall-clock measurement. | VERIFIED | `gate-browser.log:1-18` named results, `:19` screened count, `:20` exit marker; `scripts/run-browser.mjs:10,14-23` | High for pass status |
| L07 | Four feature branches unmerged with clean worktrees; ahead of master: books 11, colours 12, voices 12, motion 6; worktrees located as listed | VERIFIED | `git status`, `git rev-list --count master..feat/x`, `git worktree list` | High |
| L08 | Every pair among books/colours/voices/motion has a merge conflict; conflicted files are `scripts/run-browser.mjs` (all pairs) and `.github/workflows/ci.yml` (colours+voices only); master merges cleanly with each | VERIFIED | `git merge-tree --write-tree --name-only ...` outputs stored in scratch `rc/mt-*.txt` | High |
| L09 | Shared base `90fb9c6` ("Room for step books, voice notes and their recordings") is the content of `feat/voices-books-colour` (ahead 1); every branch contains master | VERIFIED | `git log master..<branch>`, `git rev-list --count <branch>..master` = 0 | High |
| L10 | `90fb9c6` adds step-books store, state/types changes (11 files, +458/-14) touching storage | VERIFIED | `git diff --stat master..feat/voices-books-colour` | High |
| L11 | Branch worktrees `rc-wt/*` exist under Documents; motion worktree in `C:/Users/harri/rc-wt/motion` | VERIFIED | `git worktree list` | High |
| L12 | PROGRESS says next is slice 02; slice 01 live; 03 partial; 05 partial clean-up; 15 first version; FINDINGS has 140 items, 8 checked (all slice 01), 132 open | VERIFIED | `docs/overhaul/PROGRESS.md`, FINDINGS parse (8 `[x]`, 132 `[ ]`) | High |
| L13 | PROGRESS "Only the owner can do these" has 12 unchecked items | VERIFIED | `docs/overhaul/PROGRESS.md` lines 35-48 | High |
| L14 | HANDOFF.md last changed 12 Dec; copilot-instructions 12 Dec; README, BRIEF, PROGRESS, PRODUCT last changed 25 Dec | VERIFIED | `git log -1 --date=short -- <file>` per file | High |
| L15 | Slice 02 artefacts absent: no root CLAUDE.md or AGENTS.md, no docs/RUNBOOK.md, no docs/overhaul/CARETAKER-LOG.md, no .github/dependabot.yml, docs/audits absent before this file | VERIFIED | file existence checks in repo | High |
| L16 | CI is a single job; triggers push to master and pull_request only; no schedule, no concurrency block, no sharding; run-browser launches exactly 2 workers; browser step = 395/452s (87%) of job wall | VERIFIED | `.github/workflows/ci.yml`, `scripts/run-browser.mjs` line 23, run timing | High |
| L17 | CI individual elapsed ms: talk-load 26957, first-contact 37790, support 13448, pocket 51323, personal 66969, meetings 22261, drafts 14684, guide-privacy 4461, resilience 60164, sponsor-separation 6233, sponsor-revocation 218, sponsor-privacy 45989, walk 41879, together 30800, world 9859, avatar 77887, finder 127499, reflections 124812. Durations overlap. | MEASURED | CI run log (gh run view 51722648249 --log) | High for individual durations |
| L18 | Dependabot API returns 33 alerts, all state=fixed; open filter returns []; 24 high, 9 medium; 32 dev + 1 runtime (zod); automated security fixes disabled | VERIFIED | `gh api .../dependabot/alerts?per_page=100` parsed in Node; `gh api .../automated-security-fixes` | High |
| L19 | `pnpm audit` clean; 42 outdated packages including majors tailwind 3.4.19->4.3.5, framer-motion 14.14.0->15.0.3, @vercel/blob 2.9.0->3.0.1, fontsource 5.3.x->6.0.0, Capacitor 9.0.0->9.2.1; minors TypeScript 7.0.2->7.1.2, playwright-core 1.63.0->1.66.1, oxlint 1.96.0->1.99.0 | MEASURED | `pnpm audit`, `pnpm outdated` output parsed | High |
| L20 | `preview/new-design` worktree branch is 0 ahead / 63 behind master with untracked `.claude/`, `.impeccable/`; six merged remote branches plus local merged refs remain; `redesign/keyring-home` remote gone | VERIFIED | `git branch -vv`, `git rev-list --count`, `git log --merged`, `git worktree list` | High |
| L21 | Android artefacts `recovery-companion-edc896e.apk/.aab` in Documents/RecoveryCompanion-android dated 25 Dec 06:56 local; `edc896e` is PR #15 merge; master is 3 PRs (#16-#18) later | VERIFIED | `git show -s edc896e`, `ls -la` artefacts, PR list | High |
| L22 | PRs #7-#18 merged 24 Dec 15:12Z to 25 Dec 04:12Z (12 PRs, 13.0h); last push to master 25 Dec 04:21Z (~25h before audit); open PRs 0, open issues 0 | VERIFIED | `gh pr list --json mergedAt`, `gh repo view`, `gh issue list` | High |
| L23 | No `test` script in package.json; tests are `check:*` self-checks + `check:browser` + README instructions; copilot-instructions still claims "There is no test script in package.json" | VERIFIED | `package.json`, README, `.github/copilot-instructions.md` | High |
| L24 | README documents browser suites and selected-suite invocation but not the four branch suites; new suites/checks listed in L29 | VERIFIED | README "Checks" section; branch diffs | High |
| L25 | Previous session scratch has briefs/notes and `gate.sh` (outside repo), provider usage-limit errors, and commit messages "WIP before the Claude usage limit stopped the run (untested)" at `83484c5`, `5a552ab`, `18b36a8`; earlier partial passes exist only for older commits | REPORTED | scratch `rc/oc-*.log`, `rc/resume-all.log`, `rc/gate.sh`; `git log` subjects | Medium (not re-run) |
| L26 | Storage migration evidence: check-resilience seeds saved records at version 13; backup round-trip asserts `migrateState({version: 13, ...})` reaches version 15; STORE_VERSION = 15 | VERIFIED | `scripts/check-resilience.mjs` lines 173/324/346/369/406; `backup-roundtrip-self-check.mjs` lines 213-219; `src/store/state.ts:66` | High |
| L27 | If all four branches land: +4 browser suites (18 -> 22), +2 self-checks (`check:palette`, `check:voice-link`), +2 CI steps; each branch edits the `defaults` line of `scripts/run-browser.mjs` | VERIFIED | branch diffs (names and ci.yml diffs) | High |
| L28 | Docs disagree at the edges: PROGRESS records partial 03/05/15 while FINDINGS boxes for those slices remain unticked (slice 01 has all 8 ticks) | VERIFIED | PROGRESS table vs FINDINGS parse | High |
| L29 | Branch heads were not gated by me; head-level pass/fail is unknown | OPEN | - | - |
| L30 | No CI sharding/fast-job trial has been run; the 3.5-4.5 min CI estimate is unmeasured | OPEN | projection from L03 + L17 only; to be measured on a throwaway PR | - |

Not a claim: every recommendation in section 5 and workflow change in section 6.4 is a proposal, not a result.

### 7.4 Self-check performed on this document

- The original scripted citation check found no duplicate ledger IDs or undefined references. It tested references, not the truth of the claims. The subsequent timing correction is based on the completed run log and the runner source, not a new benchmark.
- After writing this file I re-ran three checks: production script hash `assets/index-wnmuBw3R.js` (unchanged), latest CI on master (still run `51722648249`, `a16d399`, success), and `git status` (HEAD `a16d399`; only `?? docs/audits/`). The audit baseline remains valid; this report is the single uncommitted addition.
- I did not convert any OPEN, REPORTED or ESTIMATE item into a verified result. Rows L25 and L30 state their own limits, and L29 records that the four branch heads were not gated.

### 7.5 Re-verification checklist (for the next session or reviewer)

Run from the audit revision's root in Git Bash. The install updates local dependencies; the build writes generated output. Use a fresh evidence directory and synthetic browser data only. The parenthesised block stops on a failed check and returns the runner's status. Bash `time` reports elapsed time under `real`; do not substitute a sum of overlapping suite durations.

```sh
git rev-parse HEAD && git status --short --branch
gh run list --commit "$(git rev-parse HEAD)" --workflow CI --json databaseId,headSha,conclusion,createdAt
curl -s https://recovery-companion-app-omega.vercel.app/ | grep -o 'assets/index-[A-Za-z0-9_-]*\.js' | sort -u
time (
set -euo pipefail
pnpm install --frozen-lockfile
pnpm exec tsc -p api/tsconfig.json --noEmit
node node_modules/oxlint/bin/oxlint
pnpm check:sponsor
pnpm check:clean-time
pnpm check:ai-budget
node scripts/backup-roundtrip-self-check.mjs
pnpm build  # includes tsc -b
grep -o 'assets/index-[A-Za-z0-9_-]*\.js' dist/index.html | sort -u
export RC_SCREENSHOTS="C:/Users/harri/AppData/Local/hermes/cache/scratch/rc/verify-$(date +%s)-$$"
mkdir "$RC_SCREENSHOTS"
time node scripts/run-browser.mjs 2>&1 | tee "$RC_SCREENSHOTS/results.log"
)
```

Run these separately, not as the last lines of the gate. A successful count command must not mask a failing browser run.

```sh
# conflict map:
git merge-tree --write-tree --name-only master feat/books   # repeat per branch; and pair branches
# finding counts:
grep -c '^- \[x\]' docs/overhaul/FINDINGS.md; grep -c '^- \[ \]' docs/overhaul/FINDINGS.md
```

A claim may be upgraded only if the command output above supports it on the revision at that time.

---

## 8. Gaps, limits and the single next action

Limits of this audit:
- Feature branches were inspected (git state, conflict probes, diffs) but not built or gateway-tested at their heads. Any "works" claim about books, colours, voices or motion is unverified until B1/B2 run.
- No physical Android/iPhone, no live AI or sponsor-link API, no Vercel deployment action, no real-member testing.
- CI sharding and fast-lane timings beyond the measured baseline are estimates.
- "Member outcome" is not measured; this audit measures engineering state only.

Next action: assign one integration owner to B4. Require time to first result, full elapsed time, exact suite names and the runner exit in each candidate's evidence. This report does not authorise a commit, push, merge, deletion or deployment.

---

This closes the baseline report (sections 1–8). Ledger revision: `a16d399` (26 Dec 2026). File written to `docs/audits/2026-12-26-strategy-swot-workflow.md` (untracked; not committed).

---

## 9. Follow-up: uncommitted implementation and re-measurement, 26 December 2026

Baseline: still `a16d399` plus an **uncommitted, dirty working tree** (the file count grew after §9 was first written). Hosted CI has not run any of this. Rows `[L31]`–`[L50]` (table at §9.7) apply to this working tree only and expire when the code changes.

### 9.1 What was built

| Area | Files | What is now true |
| --- | --- | --- |
| Two gates | `scripts/gate.mjs`, `package.json` (`check:fast`, `check:full`), `.github/workflows/ci.yml` | `check:fast` = frozen-lockfile install, API tsc, build (once), lint, runner tests, upkeep self-test (offline), the registered `*-self-check.ts` scripts discovered from `package.json` (an unregistered file throws), backup round-trip self-check. `check:full` adds the 18-suite browser run. `gate.json` records revision, dirty, mode, every attempted step, `notRun`, `ok`, `wallMs`. A failed lane stops only its own later commands; other lanes settle; the browser stage does not start; the failed commands remain in `notRun`; exit is non-zero. |
| Runner | `scripts/run-browser.mjs` | Explicit 18-suite allowlist (unknown/duplicate names rejected before a browser starts), heavy suites first while an explicit list keeps caller order, one preview server per worker, `RC_WORKERS` defaults to 2 (CI and small machines) and 3 only off CI when at least 8 processors and 10 GiB are free, per-suite exit recorded, any failed child fails the run, `browser.json` = shell fingerprint + expected/actual suites + exits + per-suite ms + wall ms + first-result ms. Live checks are not in the allowlist. |
| Gate tests | `scripts/check-runner.test.mjs` | Three tests: every local `scripts/check-*.mjs` suite registered once and no live check; a failing child cannot be masked by a later pass or a shell wrapper; a new unregistered `scripts/*-self-check.ts` throws. |
| Upgrade safety | `src/store/index.ts`, `src/store/migrations.ts`, `scripts/backup-roundtrip-self-check.mjs`, `scripts/check-resilience.mjs` | Master already refused a bad wrapper version; this tree also validates the inner `state.version` and migrates on the lower of the two: missing = v0, old = migrate and write back, malformed/future = unreadable, **no write**, retry screen. Migration logging removed. Self-check covers unversioned + v0–v15 (289 valid / 387 invalid pairs). The browser check opens 20 IndexedDB states cloned from a current v15 record (version stamps changed, keys dropped, mismatched wrapper/inner, malformed, future, interrupted write) — version handling, not genuine old-release shapes — and asserts untouched bytes on refusal. `STORE_VERSION` remains 15. |
| Problem report | `src/lib/problem-report.ts`, `src/components/settings/ProblemReport.tsx`, `src/pages/Settings.tsx`, `src/main.tsx`, `src/components/layout/ErrorBoundary.tsx`, `public/privacy.html` | Settings → Help → “Something’s broken”. Preview = `App version: …` + `This session: …` from three in-memory labels only (`Screen stopped`, `App error`, `Background task failed`); no error text, names, URLs or member writing; nothing sent; no analytics. Explicit `Copy report` (fallback message) and `Open email draft` (blank recipient, CRLF body). Opaque over Settings, 44px targets, axe-clean, visible focus rings, scroll padding at 200% text; privacy policy updated 26 December 2026. |
| Upkeep check | `scripts/check-upkeep.mjs` (`pnpm check:upkeep`) | Manual only: 8 dated help-line entries, 21 official pages, 5 feeds (Melbourne, Auckland, Phoenix, Virtual NA, BMLT). HEAD for pages, bounded GET for feeds, 15 s timeout, 8 MiB cap, host allowlist, gzip accepted, dates in Australia/Melbourne. Exit 0 ok / 1 fail / 2 review. Offline `--self-test` passes. Live: 33 OK, 0 FAIL, 1 REVIEW (SAMHSA page HTTP 403). Page reachability never verifies a phone number. |
| Docs | `docs/RUNBOOK.md` (new), `README.md`, `HANDOFF.md`, `docs/overhaul/PROGRESS.md` | Run recipe, evidence rules, release/recovery runbook, record-care rules, what remains open. |

Not done at the time of writing: `CLAUDE.md` (protected agent-instruction file; approval timed out; not retried), the owner inbox, a commit/PR. Added later in the same working tree: `.github/dependabot.yml` and `.github/workflows/upkeep.yml` (weekly; exit 2 warns, any other failure fails; manual `rehearse_failure` input). The GitHub automated-security-fixes switch is still off until the repo owner turns it on. No production or real-member test.

### 9.2 Measurements

| Claim | Value | Evidence |
| --- | --- | --- |
| Working-tree full gate | PASS; 18/18 browser suites; 11/11 steps; `notRun: []`; `gate.json` wall **276,493 ms** (4 m 36 s); browser wall 267,696 ms (`Σ` 797,093 ms — overlap, not elapsed); 3 workers; first result **205 ms** (`sponsor-revocation`) | `final-full.log`; `final-full/recovery-audit-7Opckj/{gate,browser}.json` (26 Dec ~07:04 UTC 2026) |
| Re-run after further edits | `pnpm check:full` PASS: 18/18, `gate.json` wall **305,469 ms** (5 m 5 s); `pnpm check:fast` PASS 10,518 ms; `notRun: []` | `main-full-after-opus.log`; `main-full-after-opus/recovery-audit-87XblS/{gate,browser}.json` (26 Dec 08:1x UTC) |
| Clean warm fast gate | trial copy: `fast PASS (no browser coverage); wall 9,570 ms` | `trial-final-fast.log` |
| Fast gate from zero | 30.8 s wall including 22.2 s frozen-lockfile install (no `node_modules`, no `dist`) | `clean-start.log` |
| Paired A/B of the runner | 5 alternating pairs, one laptop, same build, same 18 suites and check files (only `scripts/run-browser.mjs` differs; candidate ran 3 workers because the laptop is off CI with ≥8 processors and ≥10 GiB free — CI stays at 2). Baseline median **361.682 s** (350.692–368.268), candidate median **261.381 s** (255.989–276.065); 5/5 pairs faster; 180/180 suite results passed; **100.301 s** saved at the median = **27.73 %**, **×1.384** | `paired-summary.json`, `paired-nnSNPA/exits.tsv`, `paired.sh` |
| Time to first actionable result | baseline first suite `talk-load` 22.8–27.1 s → candidate first suite `sponsor-revocation` 0.19–0.32 s | same table |
| Limit | local same-host comparison only; hosted CI is still unsharded and unmeasured; `[L30]` stays OPEN | — |
| Upgrade checks | self-check PASS; 20 IndexedDB upgrades PASS inside resilience (which passed in 90.0 s of the full gate) | `final-full.log`; resilience folder |
| Report checks | 5 layouts × dark/light + 200% text PASS; axe (wcag2a/aa, wcag21a/aa, wcag22aa) 0 violations; no overflow; targets ≥44px; Escape returns focus; new = returning report screenshots byte-identical; local records unchanged | `final-full/recovery-audit-7Opckj/resilience/report-*.png`; `check-resilience.mjs` |
| Upkeep live | `OK: 33 | FAIL: 0 | REVIEW: 1` (SAMHSA HTTP 403), exit 2 by design; self-test PASS offline | `public-check.log`; final gate passes `check-upkeep.mjs --self-test` |
| Blind diff reviews (Sonnet, read-only, no tools) | 2 reviews, 0 permission denials, list-equivalent **US$0.46**; 4 findings, all fixed: self-check discovery from `package.json`; Melbourne date; CRLF mailto; `notRun` recording for commands skipped after a lane failure | `blind-1.json`, `blind-2.json` |

### 9.3 The loop now

1. Edit → `pnpm check:fast` (≈10–30 s, no browser). Green means install, types, build, lint and all node-level checks passed.
2. `pnpm check:full` (≈4.5–5 min on this laptop, unloaded). Green means 18/18 browser suites plus the fast gate, with `notRun: []`.
3. Read `gate.json` / `browser.json` in the printed evidence folder (outside the repo). Record a ledger row only if the command line, key result, revision and date are there.
4. Any `FAIL`, any missing suite, any `notRun` entry = no claim. Do not weaken an assertion to pass; fix the cause or record the blocker.

### 9.4 Scratch rehearsal of the four feature branches (not a release candidate)

Scratch copy (outside Git): `90fb9c6` + `feat/books` + `feat/colours` + `feat/voices` + `feat/motion` + this working tree; registration overlaps resolved only in `scripts/run-browser.mjs`, `package.json`, `.github/workflows/ci.yml`.

- Fast gate there: PASS, `wall 9,570 ms`; 22-suite allowlist; branch-owned self-checks included (`palette`: 537 colours / 264,204 ratios; `voice-link`).
- Full gate there: **18/22 browser suites passed; 4 failed** — `motion` 131.5 s, `voices` 150.1 s, `colours` 74.1 s, `resilience` 18.2 s; browser wall 395,135 ms; full gate 403,304 ms; exit 1. `[L41]`
- Rerun alone, one worker, same build: `colours` FAIL 62.5 s, `resilience` FAIL 13.9 s, `motion` PASS 108.7 s, `voices` PASS 118.7 s. `[L42]`

Why they fail:

1. **`resilience` — a real import-merge bug in the shared groundwork `90fb9c6` (deterministic).** In `src/store/slices/account.ts:317`, `...mergeBooks(state, data)` is spread *after* `profile` and `meetings` are merged. `mergeBooks(local, data)` returns `local` untouched when the backup has no `stepAnswers`/`stepBooks` (`src/store/step-books.ts:47`) — and it is called with the whole store `state`, so the spread re-applies the stale `state` over the merged profile and meetings. Only partial files with neither `stepAnswers` nor `stepBooks` reach that early return (the importer accepts such files); a full export carries `stepAnswers: {}`, which is truthy, so ordinary full backups were never affected — narrower than this section first said. Reproduced in-browser: `importData` got 2 meetings while state had 1; the merge computed 2; the stored result stayed 1. Master is unaffected. Claude Code's project memory had already recorded the cause and a one-line fix on 25 Dec; Hermes could not read that memory. `[L43]`
2. **`colours` — deterministic test/design conflict with `motion`.** Motion moved the active-tab yellow fill off the `Link` (`nav-home`) onto a sliding `span[data-testid=nav-mark]` (`BottomNav.tsx`); colours' assertion reads `getComputedStyle(nav-home).backgroundColor === var(--primary)` and now gets `rgba(0,0,0,0)`. Decide the visual contract and update the owning side. `[L44]`
3. **`motion` — intermittent interaction with colours' 900 ms wave.** Failed in the 3-worker run (`the Talk sheet ... stay put`: at +600 ms `elementFromPoint` returned `<html>` while the dialog was open with `pointer-events: auto`), passed alone. In the failing state `html[data-wave]` was set by a colours colour-wave View Transition (900 ms). In `feat/colours` a wave starts only when a keytag arrives (`InkKeeper.tsx`) or a colour is chosen (`ColourChooser.tsx`), and `wave.ts` ends it on a tap while passing the tap on; which trigger fired in the test was not established (`data-ink=keytag` suggests a keytag arrival). While `data-wave` was set, `elementFromPoint` returned `<html>`, so the 600 ms sample landed inside the wave. Fix the sample to wait for `data-wave` to clear, or the wave contract. `[L45]`
4. **`voices` — intermittent under parallel load.** Failed in the 3-worker run (`small and sideways phones, with the keyboard up`: `locator.boundingBox` timeout 10 s), passed alone (118.7 s). Cause not established; not green until it is. `[L46]`

Consequence: `90fb9c6` and the four branches are **not ready to merge**. `[L29]` stays OPEN.

### 9.5 What remains open (honest)

- No commit, push, PR, merge or deploy; hosted CI has not run the new gate; hosted speed is unmeasured (`[L30]`, `[L47]`).
- Trial blockers above (`[L43]`–`[L46]`).
- `CLAUDE.md` blocked; the GitHub automated-security-fixes switch and an owner support inbox: `[L48]` OPEN/OWNER. `.github/dependabot.yml` and `.github/workflows/upkeep.yml` were added to this working tree later.
- Branch heads themselves were not gated individually; the rehearsal tree is a scratch merge.
- A retry run at 07:17–07:19 UTC recorded spurious `motion`/`voices` failures because `dist` was rebuilt while browser suites were running (`ERR_HTTP_RESPONSE_CODE_FAILURE`, missing chunks). Those results were discarded and the suites re-run on one clean build; only clean runs are listed above. (Reviewer note: this incident was missing from the first version of this section.)
- No physical-phone, live-AI, live sponsor-link or real-member verification was done.

Next owner action (superseded): the `mergeBooks` fix, the tab-fill reconciliation and the wave wait are applied and re-verified — see §9.6. Landing still needs a commit/PR and one clean 22/22 full run on the committed tree.

### 9.6 After the Astra fixes: rehearsal green (26 Dec 2026)

Fixes applied **uncommitted** in the branch worktrees (nothing committed, staged or pushed):

| Branch | File | Change | Verification on the branch |
| --- | --- | --- | --- |
| `feat/voices-books-colour` (90fb9c6) | `src/store/step-books.ts` | `mergeBooks` early return now returns only the four Books keys (`stepAnswers, lastStepQuestion, stepBooks, openBookId`) instead of `return local` | `tsc -b` and lint exit 0 |
| `feat/colours` | `scripts/check-colours.mjs` | "the tab is filled yellow" passes when `nav-home` has the primary background OR `[data-testid=nav-mark]` has it and visibly covers the tab centre; polls up to 5 s for the sliding mark to arrive | colours PASS 63.2 s |
| `feat/motion` | `scripts/check-motion.mjs` | after the 600 ms wait, wait for `html[data-wave]` to clear before the second read | Talk-sheet test PASS (RC_ONLY) |
| `feat/books`, `feat/voices` | `src/store/step-books.ts` | same `mergeBooks` fix copied across | identical to base before the edit |
| `feat/colours`, `feat/motion` | `src/store/step-books.ts` | same `mergeBooks` fix — added after the independent review pointed out these two branches still carried the bug | backup self-check PASS in each worktree |
| all five branches | `scripts/backup-roundtrip-self-check.mjs` | asserts `mergeBooks` returns only the four books keys (`stepAnswers, lastStepQuestion, stepBooks, openBookId`) and never the store; fails on the old function | PASS with the fix, FAIL with the old `mergeBooks` (checked by restoring it temporarily) |

Rehearsal re-run (scratch combined tree with the three fixed files, rebuilt):

- Targeted, one worker: `resilience` PASS 91,388 ms, `motion` PASS 125,936 ms, `colours` PASS 53,755 ms.
- `pnpm check:full`, 3 workers: **22/22 suites PASS**, browser wall 421,731 ms, full gate wall 430,517 ms (7 m 11 s), exit 0. `voices` passed in this run (150,268 ms). Evidence: `rc-upkeep-30XErI/trial-fixed-full.log`. `[L49]`
- `voices` failed once in the earlier 3-worker run and passed in both later recorded runs (alone 118.7 s; final full 150.3 s); treat it as intermittent and run a release gate with `RC_WORKERS=2` (as CI does) until a cause is found. `[L50]`

Later the same day the main checkout was committed on `chore/upkeep-gate-and-design` (5c38600) and the five feature branches were committed and pushed (`feat/voices-books-colour` 4070c2b, `feat/books` 428d9e9, `feat/voices` c2591bd, `feat/colours` 0962bb2, `feat/motion` d90a093). Hosted CI has still not run because no PR was opened; `CLAUDE.md` remains blocked and the owner support inbox is still open.

### 9.7 Follow-up claim ledger (L31–L50)

Rows `L31`–`L50` cited above, defined here (the §7.3 table ends at L30 because it was the baseline ledger).

| ID | Claim | Status | Evidence |
| --- | --- | --- | --- |
| L31 | Fast/full gates exist, fail closed, record `notRun`; the runner validates its allowlist and propagates child failures | VERIFIED | `gate.json` runs; `check-runner.test.mjs` 3 tests |
| L32 | Working-tree full gate 18/18, 276,493 ms; re-run after further edits 18/18, 305,469 ms | MEASURED | `final-full/.../gate.json`; `main-full-after-opus/.../gate.json` |
| L33 | Paired runner A/B: median 361.682 → 261.381 s, ×1.384, 27.73 %; 180/180 suite results | MEASURED | `paired-summary.json` |
| L34 | First result 22.8–27.1 s → 0.19–0.32 s | MEASURED | `paired-summary.json` |
| L35 | Fast gate 9,570 ms warm (trial) / 30.8 s from zero (22.2 s install) | MEASURED | `trial-final-fast.log`; `clean-start.log` |
| L36 | Upgrade fixtures: unversioned + v0–v15 self-check; 20 IndexedDB states cloned from a current v15 record | VERIFIED (clone caveat, §9.1) | backup self-check; `check-resilience.mjs` |
| L37 | Problem report private; axe, 44 px, focus, 200 % checks; new/returning screenshots identical; records unchanged | VERIFIED | resilience PASS 90,053 ms; screenshots |
| L38 | Live upkeep 33 OK / 0 FAIL / 1 REVIEW (SAMHSA 403), exit 2; same after feed failures became FAIL | MEASURED | live run + `--self-test` |
| L39 | Two blind Sonnet reviews, four findings fixed, list-equivalent US$0.46 | REPORTED | `blind-1.json`, `blind-2.json` |
| L40 | Combined-trial fast gate PASS, 9,570 ms (22 suites, incl. palette and voice-link) | MEASURED | `trial-final-fast.log` |
| L41 | Combined-trial full gate 18/22 (motion, voices, colours, resilience failed) | MEASURED | `trial-final-full.log` |
| L42 | Rerun alone: colours FAIL, resilience FAIL, motion PASS, voices PASS | MEASURED | `trial-clean-retry.log` |
| L43 | `mergeBooks` clobber bug in 90fb9c6 (partial backups only); fixed in all five branches, with a node check that fails on the old function | VERIFIED | §9.4; self-check PASS/FAIL probe |
| L44 | Colours×motion tab-fill assertion conflict | VERIFIED | `check-colours.mjs` fix; PASS 63.2 s / 53.8 s |
| L45 | Motion 600 ms sample inside a 900 ms wave; the wave's trigger in that test was not established | VERIFIED (trigger OPEN) | trial logs; `check-motion.mjs` fix |
| L46 | Voices failed once under 3-worker load; cause not found | OPEN | trial-full vs later passes |
| L47 | Hosted CI has not run the new gate | OPEN | no push as of writing |
| L48 | `CLAUDE.md` blocked; owner support inbox; GitHub security-fixes switch | OWNER | — |
| L49 | Combined rehearsal after fixes: 22/22, 430,517 ms | MEASURED | `trial-fixed-full.log` |
| L50 | Voices passed both later recorded runs (118.7 s alone; 150.3 s in the full run) | MEASURED | `trial-clean-retry.log`; `trial-fixed-full.log` |

**After the independent review** (`docs/audits/2026-12-26-swott-and-self-review.md`): the record corrections above were applied; `check-upkeep` now fails on feed HTTP errors and network failures (pages still review on 403), `upkeep.yml` fails on any exit other than 0 or 2, `ci.yml` uploads `gate.json`/`browser.json`; `design.md` gained `day-primary-foreground` and the `destructive-text` tokens; a `--destructive-text` token (dark `4 76% 68%`, light `4 70% 36%`) replaces `text-destructive` wherever it is small text on a surface (~3.2:1 before, ≥4.5:1 after); the `mergeBooks` fix and its node check now cover all five branches. Not fixed and recorded as open: a root cause for the `voices` flake, a test that taps a Call link mid-wave, genuine old-release fixtures, the shared 25 Dec review date on the eight support entries (a re-check rota is in the runbook), and the streak-logic/open-token questions in `design.md`.

End of report. Ledger baseline revision: `a16d399`; working-tree measurements dated 26 Dec 2026.
