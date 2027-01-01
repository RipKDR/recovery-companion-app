# Progress

This table says what is live on `master`, checked against the code on 28 December 2026. The owner now sets the order of work, so the slices are no longer done in number order. A blank row has not been checked.

## Slices

| | Slice | State | Pull request |
|---|---|---|---|
| 01 | People first | live | [16](https://github.com/RipKDR/recovery-companion-app/pull/16) |
| 02 | Upkeep net | live: runbook, fast and full gate, weekly upkeep check, older-record tests, private problem report, dependency updates. Still open: a failed upkeep run opening an issue (it only turns the run red), a support address, automated security fixes on GitHub, `CLAUDE.md` | [25](https://github.com/RipKDR/recovery-companion-app/pull/25) |
| 03 | Tonight's meeting | live: NA's lists load by themselves, home group, a link to correct a moved meeting, a real two-hour "starting soon". The server-address boxes are still in Settings | [17](https://github.com/RipKDR/recovery-companion-app/pull/17), [33](https://github.com/RipKDR/recovery-companion-app/pull/33), [34](https://github.com/RipKDR/recovery-companion-app/pull/34) |
| 04 | The look | part live: the newest keytag's colour drives the theme. The owner has not picked a direction | [25](https://github.com/RipKDR/recovery-companion-app/pull/25) |
| 05 | Five tabs, shorter app | new bar live, since joined by Ride. The clean-up is still to do: none of the five screens named for removal has gone | [17](https://github.com/RipKDR/recovery-companion-app/pull/17), [38](https://github.com/RipKDR/recovery-companion-app/pull/38) |
| 06 | Today | part live: the person to call and the first meeting show without scrolling, and "I'm going" | [34](https://github.com/RipKDR/recovery-companion-app/pull/34) |
| 07 | Nothing made up | part live: moods and cravings stay blank unless chosen, and hungry, angry, lonely, tired lead somewhere. The Worksheets screen is still there | [33](https://github.com/RipKDR/recovery-companion-app/pull/33), [34](https://github.com/RipKDR/recovery-companion-app/pull/34) |
| 08 | Second time through | live | [46](https://github.com/RipKDR/recovery-companion-app/pull/46) |
| 09 | Our own questions | | |
| A | Gate: real people | owner | |
| 10 | Your sponsor answers | | |
| 11 | A door and a spare key | part live (checked 1 January 2027): the Android build has an opt-in app lock and automatic encrypted backup to a folder or Google Drive. The web app has manual backup only. iPhone code has not been built or tested | [66](https://github.com/RipKDR/recovery-companion-app/pull/66) |
| 12 | Coming back | part live: a page after a later clean date, after an evening check-in that says they used, or from Resources. Still to do: the ring starts again from the new date, so the old keytags do not stay beside the new one | [41](https://github.com/RipKDR/recovery-companion-app/pull/41) |
| 13 | People with a memory | part live: Swap numbers shows a code to scan, then asks for theirs by hand. It was there before the slices | |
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

Live and not in the slices, all asked for by the owner: voice messages easier to find ([35](https://github.com/RipKDR/recovery-companion-app/pull/35)), the garden redrawn ([36](https://github.com/RipKDR/recovery-companion-app/pull/36)), unlock moments and backgrounds ([37](https://github.com/RipKDR/recovery-companion-app/pull/37)), Ride it out ([38](https://github.com/RipKDR/recovery-companion-app/pull/38)), Piece by piece ([39](https://github.com/RipKDR/recovery-companion-app/pull/39)) and Plan for a hard day ([44](https://github.com/RipKDR/recovery-companion-app/pull/44)).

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

## Notes on slice 02

- **Checks:** `pnpm check:fast` builds and runs the non-browser checks. `pnpm check:full` also runs every local browser suite. Named suites are a partial check only. Evidence is written outside Git in a new folder per run.
- **Older writing:** `src/store/index.ts` and `migrations.ts` validate both saved versions before opening a record, repair when safe, and leave malformed or newer data untouched behind the retry screen. `backup-roundtrip-self-check.mjs`, `check-resilience` and `check-old-records` cover it.
- **Something's broken:** Settings, Help, then Something's broken shows only the app version and general error categories from this page load. The recipient is blank until there is an owner support address.
- **Upkeep:** `pnpm check:upkeep` runs by hand or weekly in `.github/workflows/upkeep.yml`. Exit codes: 0 clean, 1 definite failure, 2 review needed. The SAMHSA page returned HTTP 403 to the check on 26 December and needs a human look. Fetching a page does not verify a phone number.
