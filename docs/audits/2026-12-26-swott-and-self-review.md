# Recovery Companion: independent audit, SWOTT and agent self-review

- Date: 26 December 2026
- Author: Claude Opus 5.6 (Claude Code), independent review at Harry's request
- Subject: the 26 December engagement on `master` at `a16d399` plus the uncommitted tree, and the unmerged feature branches
- Earlier report under review: `docs/audits/2026-12-26-strategy-swot-workflow.md` (called "the audit" below)

## 1. Scope, method and limits

**Read directly.** The audit (§1, §2, §4, §6, §7.1–7.4, §8, §9 and the end of §3 and §5), `design.md`, `docs/RUNBOOK.md`, `HANDOFF.md`, the `docs/overhaul/PROGRESS.md` diff, most of `README.md`, `scripts/gate.mjs`, `scripts/run-browser.mjs` (old and new), `scripts/check-runner.test.mjs`, the store diffs, the problem-report files, `ci.yml`, `upkeep.yml`, `dependabot.yml`, and parts of `check-resilience.mjs`, `check-upkeep.mjs` and `src/index.css`. From committed branch refs: `step-books.ts`, `account.ts`, `wave.ts`, `InkKeeper.tsx`, and parts of the colours and motion checks.

**Could not read.** This session was refused access to two of the requested evidence sources:

- The scratch folder `rc-upkeep-30XErI`: `paired-summary.json`, `gate.json`, `browser.json`, all trial, Astra and Codex logs, the blind-review JSON and `fixes-from-astra.patch`.
- The five feature worktrees. Their committed branches were readable through Git. Their uncommitted edits were not.

So every timing, the 22/22 result, the uncommitted fixes, the model used for each step and the review costs are **recorded, not checked**. The numbers below come from the audit's text, not from the logs. Nothing was built, tested or run in a browser.

**Conflict of interest.** `design.md` is recorded as the work of an earlier Opus run. I checked its tokens, but I am not independent on that file.

Verdict words:

- **VERIFIED**: I read the source that proves it.
- **MEASURED-check**: I rechecked the arithmetic only; the underlying measurement is recorded.
- **RECORDED-not-checked**: a repo document or the review brief says so.
- **OPEN**: unresolved, or contradicted by what I read.

## 2. Audit verdict

The code in the main checkout is sound where I read it, and safer than what it replaces. The reporting is less reliable than it looks. The headline result, 22/22, belongs to a scratch merge of uncommitted files and cannot be tied to any commit.

### 2.1 Claims checked

| Claim | Source | Verdict |
| --- | --- | --- |
| `master` is `a16d399`; 14 tracked files modified, nothing committed | `git status`, `git diff --stat` | VERIFIED |
| Fast and full gates exist, stop on failure and list what did not run | `scripts/gate.mjs`, `package.json` diff | VERIFIED by reading, not by running |
| The runner rejects unknown or duplicate suites and cannot hide a failed child | `run-browser.mjs`, `check-runner.test.mjs` | VERIFIED by reading |
| Both saved versions are validated and bad records are refused | store diff, `check-resilience.mjs:113-122` | VERIFIED by reading |
| 20 IndexedDB upgrade cases | `check-resilience.mjs:75-76` (15 + 5) | VERIFIED; six refused records and one interrupted write are extra |
| The problem report holds only the version and three fixed labels, and is never sent by the app | `problem-report.ts`, `ProblemReport.tsx` | VERIFIED |
| `mergeBooks` can overwrite merged profile and meetings | `step-books.ts:47`, `account.ts:317` at `90fb9c6` | VERIFIED |
| Runner A/B: 361.682 s to 261.381 s, 27.73%, x1.384 | audit §9.2 | MEASURED-check: arithmetic correct |
| Working-tree full gate 18/18 in 276,493 ms | audit §9.2 | RECORDED-not-checked |
| Rehearsal 18/22, then 22/22 in 430,517 ms | audit §9.4, §9.6 | RECORDED-not-checked |
| Fixes applied in the feature worktrees | audit §9.6, `PROGRESS.md` | RECORDED-not-checked |
| Two blind Sonnet reviews, four findings, US$0.46 | audit §9.2 | RECORDED-not-checked |
| Work routed to deepseek, then Astra; Codex hit a usage limit | review brief | RECORDED-not-checked; no Markdown file in the repo names deepseek |
| `CLAUDE.md` blocked by an approval timeout | audit §9.1, `PROGRESS.md` | RECORDED; its absence from Git is VERIFIED |
| Hosted CI has not run the new gate | audit §9.5; edits are uncommitted | VERIFIED by implication |
| `design.md` came from a high-effort Opus run using a linked skill; its JSON summary was empty | review brief | RECORDED-not-checked |
| Cause of the `voices` failure | audit §9.4 | OPEN |
| Owner support address for problem reports | `PROGRESS.md` | OPEN, needs Harry |
| Real phones, live AI, live sponsor link, real members | audit §9.5 | OPEN, never tested |

### 2.2 Claims that are wrong, unsupported or inconsistent

Ranked by consequence.

1. **The restore fix is incomplete on the record.** The faulty function and its caller are in all five committed refs: `feat/voices-books-colour`, `books`, `voices`, `colours` and `motion`. Neither `colours` nor `motion` changes those two files from `90fb9c6`. Audit §9.6 lists the fix for the base, books and voices only. Landing colours or motion first would carry the bug, although the existing resilience suite should catch it.
2. **The scope of the restore bug is overstated.** Audit §9.4 says every pre-books backup drops its profile and meetings merge. A full export spreads the whole store (`account.ts:306`) and `stepAnswers` starts as `{}` (`state.ts:391`). An empty object is truthy, so a normal full backup skips the faulty early return. The bug hits files with neither `stepAnswers` nor `stepBooks`. The importer accepts such partial files (`backup-files.ts:136`), so the bug is real but narrower. I did not check backups from very early releases.
3. **The bug was already known.** Claude Code's project memory recorded it on 25 December, with the cause and a one-line fix. The engagement found it again through a failed full gate. I found no sign that Hermes could read that memory, so this is a handover failure more than carelessness.
4. **"Older records" are mostly modern records with old labels.** The browser fixtures clone a current version-15 state, change the version stamps and remove a few keys (`check-resilience.mjs:77-95`). That tests version handling well. It does not prove that a genuine version-3 record opens.
5. **The wave diagnosis is not supported by the source I read.** Audit §9.4 says the contact-save flow started the colour wave. In `feat/colours`, a wave starts only when a keytag arrives (`InkKeeper.tsx`) or a colour is chosen (`ColourChooser.tsx`). §9.4 also omits that `wave.ts` ends the wave on a tap and passes the tap on.
6. **The ledger breaks its own rules.** §9 relies on `[L31]`–`[L50]`, but the table in §7.3 ends at L30. L32–L40 are never cited individually, and L49–L50 fall outside the range §9 declares. §7.2 rule 5 calls unknown IDs defects. L30 is ESTIMATE in §7.3 and OPEN in §9.2.
7. **"`RC_WORKERS` default 3" is wrong.** `run-browser.mjs:65-66` uses three workers only off CI, with at least 8 processors and 10 GiB free. Otherwise it uses two. The README states this correctly.
8. **The report ignored its own advice.** §6.4 says not to raise browser concurrency on this laptop because of memory pressure. The new runner raises it from two to three. The motion and voices failures appeared in a three-worker run and passed alone (§9.4).
9. **The rebuild error is missing from the audit.** The brief says `dist` was rebuilt while suites were running and that the audit was edited to record it. I found no such record in the audit or in any other Markdown file in the repo.
10. **Status text is stale.** §9.1, §9.5 and the slice 02 row in `PROGRESS.md` list dependency automation and a scheduled check as open. Both files exist, and lower text in the same documents says so.
11. **"Passed every run since" is thin.** The audit records two later `voices` passes: 118.7 s alone and 150,268 ms in the final full run.
12. **`design.md` is 220 lines, not 308** as the brief states.
13. **"Added version validation" needs a qualifier.** `master` already rejected a bad wrapper version. The new part validates the inner `state.version` and uses the lower of the two.

### 2.3 Defects found in the new files

| File | Defect | Effect |
| --- | --- | --- |
| `.github/workflows/upkeep.yml:44-50` | Only exit 1 fails the job. An ordinary Node error exits 1 and is caught, but any other code, such as a missing command or a killed process, reaches `exit 0`. | A broken check can look green. |
| `upkeep.yml` with `check-upkeep.mjs:153-161` | Timeouts, DNS failures and HTTP 503 are REVIEW, which passes with a warning. | A complete feed outage would be green. The recorded SAMHSA 403 would warn every week and teach people to ignore it. |
| `src/components/emergency/support-lines.ts` | All eight dated entries say `2026-12-25`; day 90 fails. | By calculation, all eight fail together from 25 March 2027. |
| `.github/workflows/ci.yml` | CI does not upload `gate.json` or `browser.json`. | The structured evidence disappears with the runner; only the job log keeps per-suite results. |
| `design.md` front matter | No `day-primary-foreground`; the CSS value is white. | `nav-tab-active` has no correct Day text colour in the tokens. |

### 2.4 `design.md` against `src/index.css`

The dark, Day, ink, status and high-contrast values I compared all match. So do the three radii overridden in `tailwind.config.js`. The claim that no screen renders `Button`, `Card` or `Badge` holds for the import paths I searched.

Its second open question has a likely answer. From the tokens, `text-destructive` on the dark background is about 3.2:1. I calculated that by hand and did not measure it in a browser. The document's own target is 4.5:1. `FieldProblem` uses that colour at small size (`form-sheet.tsx:68`), so form errors probably fail it.

## 3. SWOTT

### Strengths

- **Refusal before damage.** Malformed and future records are left untouched behind a retry screen, and the check compares raw bytes before and after.
- **One command per question.** `check:fast` and `check:full` replace a hand-kept list, and an unregistered self-check stops the gate.
- **Private by construction.** The problem report cannot include an error message, because its type allows only three labels.
- **The existing suites earned their cost.** The resilience assertion that exposes the restore bug was already on `master`.
- **Limits were mostly written down.** §9.5 states that CI, real phones and individual branch heads were not tested.

### Weaknesses

- **The best result cannot be reproduced from Git.** The 22/22 run used a scratch combination of four branches, a dirty tree and uncommitted fixes. `gate.json` stores a revision and a dirty flag, not a hash of the changes.
- **The fast gate misses the restore bug.** §9.4 records a fast pass on the tree that contained it. No node-level regression check is recorded with the fix.
- **Checks were adjusted to get to green.** The colours assertion now accepts either of two elements, and the motion check waits for the wave to end. Both may be reasonable, but each needs a review of the behaviour, not just a pass.
- **The status is told in too many places.** The audit, PROGRESS, HANDOFF, README and RUNBOOK overlap, and two already contradict themselves.
- **No recorded review covers the later work.** The two blind reviews are listed before the branch fixes, `upkeep.yml` and `dependabot.yml` were added.

### Opportunities

- **Turn the rehearsal into evidence.** Commit the pieces, run the same gate on a clean revision, and the claim becomes checkable by anyone.
- **Fix the restore bug once.** A change on the shared base, brought into all four branches, removes five separate chances to forget it.
- **Split CI.** The audit's sharding idea is still untested, and CI is where the local speed gain does not fully apply.
- **Test genuine old records.** A few synthetic fixtures built from old store shapes would close the gap in the upgrade evidence.
- **Return to members.** PROGRESS still says "Nothing yet" under what people said. No tooling work changes that.

### Threats

- **One laptop holds the work.** No feature branch exists among the remote-tracking refs. The 38 distinct feature commits, the main-checkout changes and the recorded fixes may exist only on this machine. The audit says several worktrees sit in a Google-Drive-synced folder; a synced copy does not replace a pushed branch.
- **Six dirty locations can drift.** The main checkout and five worktrees carry related edits, some of them the same fix copied by hand. One cleanup or wrong checkout could lose or split them.
- **The landing order is a trap.** The rewritten runner, `ci.yml` and `package.json` overlap lines the branches also edit. The audit's "merges cleanly with master" result expires when this tree is committed.
- **A merge is a release.** `master` deploys the live site, while the new CI path has never run on a hosted machine.
- **The `voices` flake has no known cause.** Accepting it trains everyone to rerun a red gate, which is how a real failure gets through.
- **Rollback is not protected.** The branches add stored fields but stay at `STORE_VERSION` 15. The future-version check will therefore not stop an older client opening newer data. Whether that loses fields is untested.
- **Reaching a person during a wave is only partly tested.** The colours suite taps Talk mid-wave. I found no check that taps a Call link inside the open Talk sheet mid-wave, and the motion failure was in that area.
- **Design debt is real.** `design.md` lists partial reduced motion, dim error text, dead tokens, uneven focus styles and leftover streak logic. No check covers high contrast or the contrast of each ink.

### Trends and takeaways

- **Verification is growing faster than it is getting cheaper.** The runner saved 100.301 s at the median. The four branches took the recorded full gate from 276,493 ms to 430,517 ms, about 154 s more (audit §9.2, §9.6).
- **Problems now sit between branches.** Two of the four rehearsal failures were interactions that no single branch would show.
- **Work is accumulating, not landing.** The day added gates, documents and fixes, but no commit.
- **Knowledge is not crossing tools.** A bug written down by one agent was rediscovered by another the next day.

## 4. Report card: the previous agent (deepseek-v4.1-flash)

Scores are my judgement from the files and the brief. The model name comes from the brief. The scores cover the whole engagement that agent ran and accepted, including branch fixes the brief says were redone or approved on Astra.

| Area | Score | Why |
| --- | --- | --- |
| Correctness | 3/5 | The main-checkout code reads well. The restore fix is incomplete on the record, and two diagnoses are partly wrong. |
| Evidence discipline | 3/5 | Good vocabulary, paired runs and stated limits, then 20 ledger IDs with no rows and an unrecorded rebuild error. |
| Member protection | 4/5 | Strong on refusing bad data, blank recipients and no error text. The Talk-during-wave question was closed in the test only. |
| Workflow speed | 3/5 | A real local gain and a much better gate. It depends partly on extra concurrency, and nothing landed. |
| Token and cost efficiency | 2/5 | Drafts were reportedly redone on another model and a known bug was rediscovered. Total cost is not recorded in anything I read. |
| Instruction following | 2/5 | Harry asked for Astra with Codex; the brief says the first delegation ran on deepseek. It was corrected later. |
| Communication | 3/5 | Detailed and usually candid, but long, contradictory in places and silent on which model did what. |

### Did well

- Kept to the boundary: nothing was committed, pushed or deployed, and the blocked `CLAUDE.md` was reported and not retried.
- Rehearsed the four branches together before suggesting a merge, which is what exposed the failures.
- Used five alternating pairs for the speed claim and reported the range as well as the median.
- Published the 18/22 failure with suite names and times.
- Wrote real failure tests for the runner, using child processes that actually fail.

### Did poorly

- **Rebuilt `dist` during a browser run.** The brief records false failures from this. The README warns against two builds in one folder, but the audit does not record the incident.
- **Delegated to the wrong model.** Work meant for Astra first ran on deepseek. The model should have been confirmed from the first reply, before any work was accepted.
- **Claimed before verifying.** "Every pre-books backup" and "default 3" can each be disproved by reading a few lines of source. The contact-save explanation for the wave is unsupported.
- **Patched copies, not the source.** The same fix was copied into three worktrees, and two affected branches were left off the list.
- **Dropped its own ledger rules.** Section 7 is careful; section 9 cites rows that were never written.
- **Raised concurrency against its own advice**, then treated a failure under that load as mostly an intermittent test problem.

### What to do differently next time

1. Search project memory and earlier notes for the failing file or function before diagnosing it.
2. Confirm the model from the first response header. Stop at once if it is not the one Harry asked for.
3. Lock the build during a browser run: one `dist`, one owner, no rebuild until the runner exits.
4. When a shared function is wrong, run `git grep` across every branch and list each affected ref before writing "fixed".
5. Pair each data-loss fix with a fast node check that fails without it.
6. Before changing an assertion, write down what a member would experience and who decided that is acceptable.
7. Record failed and invalid runs in the same table as the passes.
8. Ask for permission to commit at the first green point, not after six locations have changed.

## 5. Model routing

These are recommendations, not measured results. Nothing I read compares models on the same task.

| Task | Model or skill | Why |
| --- | --- | --- |
| Design direction and design specs | Claude Opus 5.6 with `design-md` and Taste | Needs judgement across product, accessibility and code. |
| Independent audit | Claude Opus 5.6 in a fresh session | Should not share the implementer's context. Use another model for anything Opus wrote. |
| Diff review | Sonnet, given only the diff and intended behaviour | The audit credits this setup with four fixed findings. |
| Finding code, inventories, log sorting | Haiku or another cheap model | Easy to check and cheap to repeat. |
| Implementation | Astra, when Codex quota allows | It is Harry's stated choice. |
| Longer implementation sessions | Codex CLI, when available | Check quota first; the brief records a usage limit mid-task. |
| Storage, restore, consent and Talk changes | Strongest available implementer plus a separate reviewer | A cheap mistake here can cost a member their writing. |
| Drafts on cheap models | Only where a check can reject a bad result | Redoing a draft can cost more than starting with the right model. |

**Token discipline.** Give each helper the task, the files and the finish line, not the history. Return conclusions, not logs. Do not pay twice for the same diagnosis: write the cause where every tool will read it. Record the model and cost of each run, because today neither can be totalled from the repo.

## 6. The "100x" question

**The honest multiplier is x1.384, for one part of the work on one laptop.** That is 27.73% less browser-suite time in five recorded pairs.

| Claim | Status |
| --- | --- |
| Local browser runner | x1.384 recorded. It combines a new order with a third worker, so neither effect is known separately. |
| Hosted CI | Not measured. CI stays at two workers, so the third-worker share of the gain does not apply. |
| First result, from 22.8–27.1 s to 0.19–0.32 s | Real but not a speedup. A very short suite was moved to the front. |
| Fast gate, 9.6 s warm, 30.8 s with a 22.2 s cold install | Probably faster when warm: the older, smaller set of checks took 16.7 s one after another. Not a paired comparison, and no browser coverage. |
| Full gate with all four branches | 430,517 ms, against 276,493 ms for the main checkout. The total wait grew by about 56%. |
| Delivery speed, defects avoided, cost, member benefit | Not measured. |

Figures: audit §9.2 and §9.6; the 16.7 s is from audit §6.1. The worker count on CI is from `run-browser.mjs`.

Nothing supports 100x, 10x or even 2x. The more valuable gain is qualitative: a failed or missing suite now clearly fails the gate.

## 7. Top next actions

1. **Protect the work. Needs Harry's permission to commit and push.** Commit the main checkout to its own branch and each worktree's fix to its branch, then push all of them. Do not touch `master`.
2. **Finish the restore fix.** Put it on `feat/voices-books-colour` once, add a node check to `backup-roundtrip-self-check.mjs` that fails without it, then bring it into all four branches.
3. **Prove the gate on a commit. A PR needs Harry's permission.** Run `pnpm check:full` on the clean revision, open a PR for the upkeep work alone, and let hosted CI run it. Merging is a separate decision because it deploys.
4. **Find the `voices` cause.** Repeat the suite under three-worker load and keep every result. If no cause appears, use two workers for the release gate and say so.
5. **Test Call during a colour wave.** Tap a real Call link inside Talk mid-wave with colours and motion combined. If the tap is lost, fix the wave, not the check.
6. **Correct `upkeep.yml`.** Fail on every code except 0 and 2, and make a feed outage visible. Then rehearse the red path, which needs the file on the default branch and so Harry's approval.
7. **Correct the record and the error colour.** Add or remove L31–L50, fix the stale status lines, record the rebuild error, then measure and fix `text-destructive` in dark.

---

One new file was written for this review. No other file was changed, and nothing was committed, pushed, built or tested.
