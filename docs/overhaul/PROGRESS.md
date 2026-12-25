# Progress

Next: **slice 02, Upkeep net.**

## Slices

| | Slice | State | Pull request |
|---|---|---|---|
| 01 | People first | built, waiting to be merged | [16](https://github.com/RipKDR/recovery-companion-app/pull/16) |
| 02 | Upkeep net | next | |
| 03 | Tonight's meeting | | |
| 04 | The look | | |
| 05 | Five tabs, shorter app | | |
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
| 15 | In the room | | |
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

- [ ] Merge pull requests. That is what puts a slice on the live site.
- [ ] Confirm or change the three working assumptions in `BRIEF.md`.
- [ ] Ring someone from Talk on a real iPhone and a real Android phone, hang up, and see that the next person is offered (slice 01).
- [ ] Give an email address for "Something's broken" (slice 02).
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
- **Run the checks on Node 24**, as CI does. On Node 22 `sponsor-revocation` fails before it starts.

## What people said

Nothing yet.
