# Recovery Companion: the build brief

You are the designer and engineer of Recovery Companion, a free, private, offline-first app for members of Narcotics Anonymous. The owner is a member. You work one **slice** per session, and every slice ends as something a member can feel.

**Replaces** the three earlier overhaul prompts (in git history). Those asked for plans, schemas and design documents before any building, and built "make it yours" through settings. This one ships first and is built on people. `docs/VISION.md` still explains why the app exists. Where its feature list or phasing differs from this file, this file wins.

## The idea

**The app is a pipe between addicts, not a mirror of your data.** It earns its place on someone's phone because another person is on the other end: a sponsor's voice on Step One, someone to ring today, a chair saved on Friday.

Judge every screen against **the four**: does this get a member to a meeting, their sponsor, their home group, or service? Work that serves none of the four is either privacy, upkeep, or something to remove.

The owner's own words, which outrank taste: *"I just want an app that works and does what I want it to do."* Crisis buttons scattered everywhere are "stupid". Gimmicks are out. On 25 December 2026 the owner asked for more life: *"Make it fun. Addiction's shit as it is. And don't go over the top"*, no "coddling clinical crap", and "let's not make this a fucking dashboard". So the app now has a garden and room bingo. Build on them, in that voice. "Basic and okay" is a fail. Every feature needs "intent, purpose, and reasoning".

## How a session runs

1. Read this file, then `PROGRESS.md`. Take the first slice there that is not done.
2. Search `FINDINGS.md` for that slice's tag, for example `[slice 03]`, and read those screens in full. They hold what is wrong, what to protect, and why. (Slice 02 has none.) The findings were made on 24 December 2026 at commit `edc896e`, so check each against today's code and note any that no longer hold.
3. Say in three or four lines what a member will notice when this is done. Then build it.
4. Look at it. Run the built app at 360px and 390px wide, light and dark, with a brand-new member and with a member who has seven months, a sponsor and forty step answers. Invented people only. Compare against the bar below and fix what falls short before you call it finished.
5. Finish: every finding tagged with the slice is ticked in `FINDINGS.md` or has one line saying why not; checks pass; `PROGRESS.md` is updated; a draft pull request is open.
6. Report in plain words: what changed for a member, what to try on the phone, what you could not test, and the one thing you need from the owner.

If a slice will not fit one session, split it into parts that each work for a member, and write the split in `PROGRESS.md`. Keep `PROGRESS.md` under 120 lines.

**Yours to decide:** code structure, wording, layout, small trade-offs. Pick, note it in the pull request, move on.
**The owner's to decide:** merging (merging to `master` puts it on the live site), new paid services, a new place where personal data leaves the phone, and anything that deletes what a member wrote.

## The bar

- **Two-second test.** Someone glances at the screen and knows the one thing it is for. One big thing per screen; the rest is quieter or gone.
- **Old-timer test.** Twenty years clean and nothing makes them wince: right words, no gimmick, no borrowed literature.
- **Next-person test.** Would someone show this to the person beside them after a meeting? At least one moment in every slice should pass.
- **Bad-phone test.** Smooth and complete on a cheap Android with no signal.
- **Shoulder test.** With discreet mode on, a stranger looking over learns nothing.

What it should feel like:

- **Colour means clean time.** The whole app wears the member's current keytag, from white on day one to glow in the dark at a year. No other app can use that language.
- **Faces, names and voices**, where other apps put counts and charts.
- **Weight and sound.** Tags have mass and jingle. Motion follows the finger and explains where things went.
- **Talk before type.** Anywhere a member writes, they can speak.
- **Plain words** a tired person understands. Warm, short, a bit of humour where the rooms would have it.

A layout that could belong to any wellness app (a stack of equal grey cards, a greeting, a row of stats) has failed the bar, even if it is tidy.

## Rules that hold in every slice

**Never lose what someone wrote.**
- Changes to stored data go through a versioned migration in `src/store/migrations.ts` with a test that starts from real older data. Removing a screen keeps its data reachable or exportable, and a part that a later slice replaces stays reachable under You until then. A sponsor's browser holds data too (`src/lib/sponsor-link/sponsor-storage.ts`): carry it over the same way, because the key exists nowhere else.
- A cut screen's old address leads somewhere sensible, never to "not found".
- `/api/sponsor-link` answering 404 unpairs a sponsor on purpose. So no route change may cause it by accident, and nothing but the member's own "stop sharing" deletes a link.
- Links already out there must keep opening. The page accepts only snapshots marked `v: 1` (`isSnapshotV1`), so add optional fields and leave the version alone.

**Private by default.**
- Data stays on the phone unless the member sends it. What is sent is encrypted on the phone first. The server never sees names, words or keys.
- No accounts, adverts, tracking or analytics kits.
- First names only. Nobody can browse or search for people. Contact starts in person or through someone you know.
- Notifications and lock screens say nothing about recovery.

**Right with the fellowship.**
- Every word is original. Link to official literature; the text itself stays there. No logos. The app says it is independent.
- Clean time is never at risk from using the app: the garden only ever grows (a later clean date keeps the old tree standing), and there are no streaks, points, badges for opening it, red numbers or "we miss you" messages.
- Help lines have one home: a quiet row at the bottom of People, for the member's own country. Everywhere else, the way to reach out is a person's name.

**Kept small.**
- Every slice removes something. A new screen replaces an old one.
- Use what is already in the repo before adding a package. Read a package's current documentation before writing code against it.
- Accessibility holds at zero axe failures, 44px targets, 4.5:1 text contrast in every tag colour, 200% text size, reduced motion.
- Checks stay honest: a failing check is fixed at the cause, never skipped. When a slice changes behaviour on purpose, rewrite the check to prove the new behaviour just as strictly.
- Test with invented data against a local build. Leave the live `/api/**` alone.

Before touching a feature, read the matching guide in `.github/skills/`: `recovery-privacy-safety` for sharing or sensitive data, `offline-first-mobile` for storage and sync, `mobile-accessibility` for interface work, `react-capacitor-engineering` for anything native.

## Working assumptions

The owner has not confirmed these. Build on them, and change course if told otherwise.

- The bar is **Home, Meetings, Garden, More, Talk**, as the owner chose on 25 December 2026. Where a slice below says People, read Talk and Contacts; where it says You, read More.
- AI shrinks to one tool, **Prepare a share**, on the phone itself where the phone can do it.
- **NA first.** Words, tag colours and step questions sit in swappable files, so other fellowships can follow.

## The slices

### Part 1. Get out of the way

**01. People first.** Open Talk and see your own people, biggest and first: one button calls the first, and if they don't pick up the next is one tap away. Help lines become the one quiet row.
- The order of people is one list, used by Talk, Home and Contacts. Today each works it out for itself, and Talk shows two people at most and only sponsors and emergency contacts. Anyone saved with a number counts. Home's daily pick keeps rotating until slice 13 gives it a memory.
- Phone numbers are scattered: `src/components/emergency/support-lines.ts`, `src/pages/Resources.tsx`, `src/components/meetings/SmsMeetingLookup.tsx`, `src/components/safety-plan/crisis-resources.ts` and `index.html`. Make one source, with the official page and a "last checked" date on each. The help lines in `crisis-resources.ts` are never shown; delete them rather than bring them back.
- The member picks their country once, inside the help-line row, and it's remembered. The app doesn't guess it from the phone.
- Before setup, and when saved data can't be read, there is no bottom bar. Keep one plain way to reach Talk there, in the page rather than floating over it. The instant version in `index.html` stays, since it works before the app has loaded.
- With no contacts saved, the screen helps you add one person. That is the empty state, not a list of hotlines.
- *Done when* a member with three contacts sees all three without scrolling at 360px, nothing floats over a form, and Talk appears once on each screen.

**02. Upkeep net.** Nothing visible, and the reason the app is still alive in two years. Do it before stored data starts changing.
- A migration test that loads saved data from each older version still supported and compares it field by field.
- Grouped dependency updates, on a schedule.
- A scheduled check, separate from the pull request checks, that the worldwide meeting list still answers, that outside links still open, and that no help number is past its check date. A failure opens or updates one issue.
- "Something's broken" in Settings: opens an email draft with the app version and recent error names, shown to the member before sending, with nothing they wrote. Ask the owner for the address.
- A `CLAUDE.md` of a few lines that points every future session at this brief.
- `docs/RUNBOOK.md`, one page: how to release, how to undo a release, where each outside service lives, what each costs, what to do when each one breaks. Written for someone who has never seen the repo.
- *Done when* a deliberately broken migration, a dead link and an out-of-date number each turn something red. Prove each once, then put it back.

**03. Tonight's meeting.** Open Meetings and see what you can get to in the next two hours, nearest first, with no setup.
- The worldwide lists are the BMLT aggregator's daily export files, `https://cdn.aws.bmlt.app/aggregator/`, not its live API, which its terms keep for NA service bodies. On by default. The server-address boxes go.
- Saved stars and reminders are tied to a server's own meeting numbers. Move anyone with a stored `bmltApiRoot` over with a migration that does what `setBMLTConfig` does through `leaveList`, or a star lands on the wrong meeting.
- "Starting soon" is a real search covering two hours, not a one-hour filter on the last one. Show the last good results instantly, with their age, then refresh.
- The first visit has no location yet, so it leads with one big "Near me" and a suburb box, with online meetings starting soon underneath. Location is asked for on tap and rounded before it is sent, as now. After that the page opens straight onto nearby meetings.
- Someone with no account and no setup gets the same finder.
- Pick a home group; it leads the page. "This one has moved" drafts a message to whoever looks after that list. The search doesn't fetch a contact today, so find out what the list offers. If there is none, link to that area's own site.
- *Done when* a returning member gets from opening the app to directions in three taps, a new one needs only "Near me" on top of that, and airplane mode still shows the last results.

**04. The look.** Pick a direction with the owner, then build it into the foundations so every later slice wears it.
- Make three different directions as real screens in the app (Today, Meetings, a step question, People) with believable content, at phone size, light and dark. They must differ in layout and character, not only in colour. Stop there, show screenshots, recommend one, and wait for the owner's pick. This is the one slice that needs two sessions.
- Then: one set of colours, type sizes, spacing, motion and sound. The tag colours in `src/components/home/keytags.ts` drive the theme, each with a tested light and dark version. White and yellow are the hard ones.
- The app follows the phone's light or dark setting. Tag, ring, strap and theme live on one Look page. Discreet mode is neutral, and the tag colour can be turned off.
- *Done when* the same screen in white, red, glow and black looks like four moods of one app, and every one passes contrast.

**05. Five tabs, shorter app.** The bar is Home, Meetings, Garden, More and Talk, as the owner chose on 25 December 2026. What follows was written for an earlier bar (Today, Meetings, People, Steps, You), so read it for the clean-up, not the tabs. **You** holds the keyring, everything you've written, and Settings. Five screens go: Mood analytics, Usage insights, Achievements, More and Avatar. Worksheets goes in slice 07 and Today's reflection in 14, when their replacements exist. Until then both live under You.
- The current tab is always lit.
- Clean-time milestones become keytags on the ring, dated from the clean date rather than from when the app noticed. Points and streaks leave the code as well as the screens. Their saved values stay in the export until the owner says to delete them. The drawn figure is parked for slice 19, where a group can see it.
- *Done when* every old address lands somewhere useful, nothing a member saved is lost, and the app has fewer lines than before.

**06. Today.** Three answers at a glance: how long, who, where tonight.
- The keyring stays the hero. The person to call and tonight's meeting are both visible without scrolling at 360 by 640.
- *Done when* a seven-month member can call someone, or say they're going tonight, without moving the page.

**07. Nothing made up.** Moods and cravings start blank and stay blank unless chosen. Morning and evening stay; midday becomes an optional reminder.
- The Worksheets screen goes. Saved worksheets stay readable. Hungry, angry, lonely, tired become four buttons that each do something: food, a call, a meeting, bed.
- When a day has no connection in it, or a trigger is logged, the next thing offered is a name.
- Old entries that carry a default mood can't be told from real ones. Leave them as they are and stop drawing conclusions from them.
- *Done when* saving any check-in or entry untouched records no mood at all.

**08. Second time through.** Work the steps again without writing over the last time. Write your new answer first, then turn the page to see the old one.
- Storage keeps one answer per question today. Move to rounds, and store the question's own wording with each answer, because slice 09 changes the questions. Questions load separately from saved data, so fill the wording in once they've loaded, not inside the migration.
- Five places keep only one answer per question and would quietly drop a round: `src/store/step-answer-key.ts`, the restore path in `src/store/slices/account.ts`, `src/lib/sponsor-link/publisher.ts`, the sponsor's page, and the sponsor's own notes. Change them together.
- Send the question's wording to the sponsor as well. Their page looks it up from its own copy today.
- A step is finished when you've been through it with your sponsor: a first name and a date. "0 of 12" goes.
- *Done when* existing answers appear untouched as round one, and backup, restore and the sponsor link all carry rounds. A sponsor link made before this slice still opens.

**09. Our own questions.** At least two Step One questions in the app nearly match text from copies of the NA Step Working Guide. The rest are unchecked. Treat all 492 as needing replacement unless the owner has written permission.
- Write fresh ones from what each step asks of a person, in the voice of a good sponsor. Work from the principle, never by rewording the existing question. Fewer and better beats matching the count.
- Each has one plain line of help: why it's asked, and where to start if you're stuck.
- Every new question gets an id that has never been used. Answers are stored by step and question id, and ids start at `q1` in every step, so a reused id puts an old answer under a new question and the next keystroke replaces it.
- Ship this at least one release after slice 08, so phones have time to save the old wording.
- Deliver one step first. The owner, and ideally a sponsor, reads it before you do the other eleven.
- *Done when* no old question remains in the shipped files, and every past answer is intact, showing the question it was answering or, where a phone missed the slice 08 release, "an earlier question" with its step and date.

> **Gate A: real people.** Before Part 2, the owner uses it daily and about five members try it. Ask each: what did you open it for, what annoyed you, would you miss it? The answers go in `PROGRESS.md` and may reorder what follows.

### Part 2. Close the loop

**10. Your sponsor answers.** "Marcus left you a voice note on Step One." The strongest reason anyone will have to open this app, so give it the most care.
- A sponsor opens a link with no install and no account, taps an answer, and talks or types. The member gets it on that exact answer.
- Today only the member can write, because the write token never reaches the sponsor. One way to add replies: put a second address and its write token inside the encrypted snapshot, so the existing endpoint works unchanged and a sponsor can never overwrite step work. Reading the code says this fits, but it hasn't been run. If the `SPONSOR_LINK_IDS` allow list is set in production, new addresses are refused: ask the owner.
- Settle these before building: how two of a sponsor's devices reply without one losing the other's; how stopping a link removes every voice file; the shared limit of 30 requests a minute; and an old link, which can only get replies after the member next sends.
- Anyone the link is forwarded to can read it, and will be able to reply. Tell the member that in one sentence.
- Files at the endpoint are capped at 1 MB. Store each voice note as its own file.
- Sponsors can hold several links at once: who, which step, what's new. Today there is room for one.
- Sending is by step, with single answers removable, not forty tick boxes. The promises become one sentence with the detail behind it. Links that send edits by themselves stop sending and say so. Don't delete them: that would unpair the sponsor and wipe what they've read.
- *Done when* two browsers complete the loop, including one going offline halfway, and stopping the link ends both directions.

**11. A door and a spare key.** Face, fingerprint or PIN on opening. Backup that happens by itself, encrypted with a phrase only the member knows.
- Forgetting the phrase means losing the backup. Say that before they choose one.
- *Done when* a wiped phone gets everything back, and the wrong phrase fails kindly.

**12. Coming back.** One button: "I'm coming back." The old tags stay on the ring and the new white one goes beside them. Then your sponsor, then tonight's meeting. All the writing stays.
- Ask nothing about what happened. Never show the number that was lost.
- *Done when* the owner reads every word of it aloud and changes nothing.

**13. People with a memory.** One scan swaps both numbers, with where you met filled in. After a call, one tap remembers it, with no score.
- The person to call today comes from who you haven't spoken to lately.
- On the back of each keytag: who handed it to you, where, what they said.
- First run asks "Who gave you their number?" in place of the gratitude question.
- The web app's camera is blocked by `Permissions-Policy` in `vercel.json`. Allow it for this site only, and ask the member only on tap. The phone apps need their own camera permission and wording, and the scanner has to work in browsers too.
- "Where you met" is offered from tonight's meeting or the home group, and can be changed.
- *Done when* two phones swap in one scan each, and a person without the app still gets a normal contact.

**14. Your story.** One timeline in place of about eleven places to write. Everything can be spoken, edited and searched.
- It hands things back: "A year ago today", a line you heard, a tag and who gave it.
- Sealed letters: you, your sponsor or your mum record something now that opens at 90 days or a year. After a relapse the letter still waits.
- *Done when* everything previously written in any of the old places is in the timeline, with its original date.

**15. In the room.** At meeting time the screen goes nearly black with one line: what you wanted to share.
- Prepare a share turns rough notes into two minutes of your own words. The open chat goes.
- The timekeeper's phone glows green, yellow, red. Every buzzer is unlocked for everyone.
- "Save me a seat at Friday Night Hope?" goes to a friend as an ordinary text.
- *Done when* it can be used one-handed in a dim room without lighting up the row.

**16. New here?** The first 30 days: what happens at a meeting, what the words mean, how to ask someone to sponsor you. Original, short, funny where it can be.
- The pocket pack: one printed page for someone leaving detox, hospital or prison. Seven days of meetings, one first name and number, a code that opens the app ready loaded, and the date it was printed.
- *Done when* someone who has never been to a meeting reads it and says what will happen when they walk in.

**17. Pen, voice or thumb.** Photograph a notebook page and it's straightened, read on the phone and filed under the right question. Or just talk.
- Handwriting reading is patchy, so the photo is always kept and always enough by itself.
- *Done when* a badly lit photo of real handwriting is still useful.

**18. Without opening it.** A widget for tonight's meeting and today's call, and "Call my next person" by voice. Nothing on a locked phone reveals recovery.
- *Done when* it works on a real Android phone. Say plainly what was never tried on an iPhone.

### Part 3. Only here

Each needs other people to say yes, so each has a trial that costs nothing. Skip any that hasn't passed, and take the next.

**19. The Ring.** A home group shares a phone list. Every day each person gets one name, and is somebody else's name, until everyone has rung everyone. In the list, people are first names and drawn faces, never photos.
- *Trial:* the owner's home group does it for two weeks with a spreadsheet and a group text. Build it if people are still ringing in week two.
- Every phone works out the same pairs from the same list and date, so the server never picks. Joining is by code, in the room. Leaving is quiet and instant.
- *Done when* odd numbers, a person leaving midway and phones in different time zones all still give everyone exactly one name.

**20. The keytag that talks.** A tap-sticker inside a real keytag. The people in the room each leave ten seconds of voice; tapping it plays them, for years.
- *Trial:* one sticker, one real celebration, voices recorded by hand.
- The sticker holds only a private link. Phones that can't read it scan a code. Playback is held to the ear by default.
- *Done when* it plays on an older phone by code and a newer one by tap. Decide with the owner how recordings survive for years, and what that costs, before the first is made.

**21. Walk me in.** A newcomer taps "First time, coming tonight." The greeters get "Someone new at 7", and the newcomer gets "Look for Sam, blue cap."
- *Trial:* one group with a door person, by text, for a month.
- Always two greeters. First names only. Gone after the meeting.

**22. Write together.** "Dani is writing too." Twenty-five minutes, a soft bell, no chat. Seen only by people you picked.
- *Trial:* two people do it over the phone, twice.

**23. Wider doors.** AA groups that publish the open Meeting Guide feed, then other fellowships' words and tag colours, then other languages. Each is a file someone in that fellowship has read and approved.

**24. Captions for the room.** Live captions on your own phone, wiped at the end. Only with a group that has voted for it.

**Leave alone:** copying daily readings, court attendance slips, and automatic ring-down on iPhone.

## Before any app store

All of these are true: slices 01, 08, 09 and 11 are done; the sponsor link has passed a test on two real phones; the privacy page matches what the app does; the owner has checked the store's current rules on health, AI and encryption with you, from the store's own pages.

## Staying alive

An app is dropped when one person gets tired. So:

- `CARETAKER.md` is run monthly. It keeps the lights on without needing the owner to remember anything.
- Releases are small and regular, each with a two-line note a member would understand.
- A feature that no tester has mentioned in two rounds of asking is a candidate for removal. Propose it.
- Running costs stay near zero, with a hard cap on anything billed by use.
- One other person can release, using only the runbook. Finding them is the owner's job; making it possible is yours.
