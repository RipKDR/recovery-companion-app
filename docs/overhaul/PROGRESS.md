# Progress

Next: **slice 02, Upkeep net.**

## Slices

| | Slice | State | Pull request |
|---|---|---|---|
| 01 | People first | live | [16](https://github.com/RipKDR/recovery-companion-app/pull/16) |
| 02 | Upkeep net | in progress: local, uncommitted. Runbook, fast/full gate, manual upkeep check, older-record tests and a private problem report are built. Dependency automation, a scheduled check and a real support inbox still open (see the working-tree note). | |
| 03 | Tonight's meeting | NA's lists load by themselves worldwide; home group and "this one has moved" still to do | |
| 04 | The look | | |
| 05 | Five tabs, shorter app | new bar done; the clean-up still to do | |
| 06 | Today | | |
| 07 | Nothing made up | | |
| 08 | Second time through | | |
| 09 | Our own questions | | |
| A | Gate: real people | owner | |
| 10 | Your sponsor answers | | |
| 11 | A door and a spare key | | |
| 12 | Coming back | | |
| 13 | People with a memory | | |
| 14 | Your story | | |
| 15 | In the room | first version: lines, your share, bingo, logged on the way out | |
| 16 | New here? | | |
| 17 | Pen, voice or thumb | | |
| 18 | Without opening it | | |
| 19 | The Ring | needs trial | |
| 20 | The keytag that talks | needs trial | |
| 21 | Walk me in | needs trial | |
| 22 | Write together | needs trial | |
| 23 | Wider doors | needs a member of each fellowship | |
| 24 | Captions for the room | needs a group vote | |

## Only the owner can do these

- [ ] Confirm or change the three working assumptions in `BRIEF.md`.
- [ ] Ring someone from Talk on a real iPhone and a real Android phone, hang up, and see that the next person is offered (slice 01).
- [ ] Give an email address for "Something's broken" (slice 02).
- [ ] Ask your area or regional service committee whether it would sign NA World Services' agreement for the daily JFT text, if you want it inside the app.
- [ ] Use the room in a real meeting and say what got in the way.
- [ ] Pick a look (slice 04).
- [ ] Check the keytag colours match your area (slice 04).
- [ ] Say whether there is written permission for any step questions, then read the first new set (slice 09).
- [ ] Find about five members to try it (gate A).
- [ ] Test the sponsor link on two real phones (still outstanding from `HANDOFF.md`, and again after slice 10).
- [ ] Ask your home group to try The Ring by hand (slice 19).
- [ ] Find a second person who could make a release.

## Decisions made along the way

- **One order of people** (slice 01): the person the member chose as first, then sponsors, then anyone switched to "comes straight after your sponsor", then everyone else, newest first. It lives in `src/lib/people.ts`; Talk, Contacts and the hard-moment card all use it. Home's daily pick still rotates on purpose.
- **A call counts as tried** only when the phone leaves the app within a minute of the tap and comes back. It is kept in memory and forgotten when Talk closes, so there is no record of who was rung.
- **Every help-line number** has its official page and the date it was checked, in `src/components/emergency/support-lines.ts`. All were checked on 25 December 2026. `1800 250 015` was read on the Alcohol and Drug Foundation's page, because health.gov.au refuses scripts, and 911 was not confirmed on a page because 911.gov refuses them too.
- **Meetings are the default, not a setting.** New members had no list set, so they saw a setup row and no meetings. The whole of NA Australia's list now loads by itself, is kept in its own storage key, and is refreshed after 12 hours. `scripts/na-list.mjs` answers it in every browser check.
- **Worldwide meetings use the aggregator's daily files** (25 December 2026). Its terms leave the live API to NA service bodies, ask for the source to be named, and want a way to confirm a meeting. The app loads only the member's region. The UK, Sweden, Norway, Spain, Portugal, the Netherlands, South Africa, Japan, Mexico and others have no region there, so members see Virtual NA's online meetings and a link to na.org. UKNA's own finder refuses scripts; ask them for a feed rather than working around it. Virtual NA publishes no terms for its list: ask them before relying on it heavily.
- **Regional rows are placed on the phone** by the country and state typed on the row, then by map square. The index put 99.9% of mapped meetings in the right state when it was made. Rerun `scripts/make-places.mjs` when regions join.
- **The JFT is a link.** The card on Home opens NA World Services' page for the day. Their FIPT FAQ says nobody else may reproduce or post approved literature, and that a registered service body can sign an agreement for the daily text. A licensed copy would go in `src/lib/daily-reading.ts`. The one-liners on the card are written for this app.
- **The garden** (`src/components/garden`) gives a leaf a day, a seed for each keytag, and a visitor for things that matter: meetings, a saved number, step answers, writing. Anything earned stays earned.
- **The room** (`/room`) has no bottom bar. Bingo squares are about the room, never what anyone shares or who they are.
- **Run the checks on Node 24**, as CI does. On Node 22 `sponsor-revocation` fails before it starts.

## What people said

Nothing yet.

## Working tree, 26 December 2026 (uncommitted)

Everything here is local. **Nothing is committed, deployed or live.** A merge to `master` still needs the owner.

- **Verify it:** `pnpm check:fast` builds and runs the non-browser checks. `pnpm check:full` also runs every local browser suite. Named suites are a partial check only. Evidence is written outside Git in a new folder per run; `gate.json` records `steps`, `notRun` and wall time. The runner requires full coverage of its allowlist; a failed or missing suite fails the run.
- **Older writing:** first open from unversioned and v0–v15 records is exercised in `backup-roundtrip-self-check.mjs` and as real IndexedDB upgrades in `check-resilience`. `src/store/index.ts` and `migrations.ts` validate both versions before hydration, repair when safe, and leave malformed/future data untouched behind the retry screen.
- **Something's broken:** Settings → Help → Problem report shows only app version and generic error categories from this page load. Copy and Open email draft are separate choices; the recipient is blank. No member text, error message, name or link enters the draft. The privacy policy describes this. An owner support address is still wanted; leaving it blank works today.
- **Manual upkeep:** `pnpm check:upkeep` HEADs public pages, GETs the official meeting feeds, and checks the 90-day date on every help-line entry against the Melbourne date. Exit codes: 0 clean, 1 definite failure, 2 review needed. The SAMHSA page returned HTTP 403 to the check on 26 Dec; a search result still describes 1-800-662-HELP, and the page needs a human look. Phone numbers are not verified by fetching a page.
- **Still open from slice 02:** `CLAUDE.md` (protected agent-instruction file; approval timed out), turning on automated security fixes on the GitHub repo (`.github/dependabot.yml` is committed), and an owner email address. The weekly Upkeep workflow (`.github/workflows/upkeep.yml`) is committed. The runbook is `docs/RUNBOOK.md`.
- **Unmerged work:** `90fb9c6` (groundwork) and `feat/books`, `feat/colours`, `feat/voices`, `feat/motion` were committed and pushed on 26 Dec (each branch carries the `mergeBooks` fix plus its own check fix; `scripts/backup-roundtrip-self-check.mjs` now fails without the fix). With those in the rehearsal tree the combined full gate was **22/22 PASS** (3 workers, 430.5 s) — see `docs/audits/2026-12-26-strategy-swot-workflow.md` §9.6. Still open per the independent review: a `voices` flake root cause, a Call-mid-wave tap test, genuine old-record fixtures, and hosted CI on a PR.
