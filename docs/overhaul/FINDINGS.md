# Findings

Every screen of the app, what is wrong with it, what to protect, and one verdict per feature. Made on 24 December 2026 at commit `edc896e`, from the live app and the code, with invented data.

Find a slice's work by searching for its tag, for example `[slice 03]`. Tick a line when it is true in the app. If one turns out to be wrong or no longer applies, tick it and add why. "Keep" lines are promises: tick them after checking the thing still works once the slice is built.

## Coming in

### Onboarding

Gets someone from nothing to a clean date in under a minute, possibly on day one, possibly not feeling great.

- **Protect:** Asks only for a name and a date. “If today is day one, that counts” is the best line in the app. Says what stays on the phone before it asks for anything. When Continue is off, it tells you why.
- **Wrong:** Continue sits below the bottom of the screen, and the floating “Talk to someone” pill covers the “Find a meeting first” row. “Find a meeting first” throws away the name and date you typed. It says “Two questions, and you are in”, then asks a third about gratitude. It never asks for one person to call, so the most important part of Home starts empty.
- **Could be:** Ask for one number. It is worth more than the gratitude line. Let an old-timer’s code fill in the first contact and the local meeting list.
- **Risk:** Someone new hits a blocked button on the first screen and never comes back.
- **Direction:** Two real questions and one phone number, with Continue always visible.

- [ ] `onboarding.1` **keep** Name and clean date: Everything on the keyring counts from them. [slice 13]
- [ ] `onboarding.2` **keep** Privacy rows: Trust has to come before the questions. [slice 13]
- [ ] `onboarding.3` **fix** Find a meeting first: Right idea. Save the draft before leaving the page. [slice 03]
- [ ] `onboarding.4` **merge** Gratitude line: It repeats in the evening check-in. Move it there and use the slot for a phone number. [slice 13]
- [ ] `onboarding.5` **cut** Floating Talk pill: It covers the form. A person who has not started yet does not need it on top of the date field. [slice 01]
- [ ] `onboarding.6` **add** “Who gave you their number?”: One contact on day one makes every people feature work from the start. [slice 13]

### Guest meetings

Lets someone find a room without setting anything up.

- **Protect:** No login wall. That is the right call. The postcode text service works without data.
- **Wrong:** The page promises meetings, then shows only links out to other websites. The working finder inside the app is not offered here. It covers NA in Australia only.
- **Could be:** Show the next three meetings near you here, with no set-up at all.
- **Risk:** A visiting member sees four links and goes back to a web search.
- **Direction:** Open straight onto “starting soon”, not a list of links.

- [ ] `guest.1` **keep** No set-up needed: The person with the least patience arrives here. [slice 03]
- [ ] `guest.2` **fix** Meeting links: Replace them with real results from the finder you already built. [slice 03]
- [ ] `guest.3` **keep** Meetings by text: Useful when someone has no credit for data. [slice 03]

## Every day

### Home

Should answer three things at a glance: how long, who, and where tonight.

- **Protect:** The keytag ring is lovely, and I found no other app with a true one. “Write on the back” turns a counter into a keepsake. The morning line you write for yourself comes back when the day gets hard.
- **Wrong:** People and meetings come last. On a 7-month member’s phone, the call card starts at about 1,140px on an 844px screen. “Someone to call today” just rotates through the list by date. It ignores who you have not spoken to and who your sponsor is. There are two “Find a meeting” links, two “Arrange Home” buttons and a pull-to-refresh that fetches nothing. “0 of 12 done” sits beside “40 of 67 answered”, so real work reads as zero. Away from the keytags it is grey on grey.
- **Could be:** Put tonight’s meeting and today’s call straight under the day count. Let the keytag’s colour fill the screen.
- **Risk:** If Home looks like a to-do list, people treat it like one and stop opening it.
- **Direction:** Order: days, tonight, your call, a note from your sponsor, next question.

- [ ] `home.1` **keep** Keytag ring and day count: It mirrors something real you earned in a room. [slice 06]
- [ ] `home.2` **keep** Next-tag countdown: Gives the number somewhere to go, without a streak to break. [slice 06]
- [ ] `home.3` **fix** Someone to call today: Choose by last contact and put the sponsor first. The rotation has no memory. [slice 13]
- [ ] `home.4` **fix** Meetings row: Show the actual next meeting and its time, not a link to a search. [slice 06]
- [ ] `home.5` **fix** Step card: Show the next question itself. A question pulls you in; a fraction does not. [slice 06]
- [ ] `home.6` **fix** “Noticed” notes: Red alarm wording about your own mood. Say it like a friend, or say nothing. [slice 07]
- [ ] `home.7` **cut** Pull to refresh: It has nothing to refresh. [slice 06]
- [ ] `home.8` **merge** Two Arrange buttons: Same action twice. [slice 06]

### Arrange Home

Lets each member decide what matters to them.

- **Protect:** Four presets, including “New here” and “Working my steps”. Changes are easy to undo.
- **Wrong:** “Keep it simple” silently removes all three check-ins. Ink colours, ring metal and strap live in two different places with no explanation. Four accent inks exist and the greyest is the default.
- **Could be:** One “Look” page: tag, ring, strap, colour, light or dark.
- **Risk:** Most people never open settings, so the default is the design.
- **Direction:** Fix the default first. Customising is a bonus.

- [ ] `arrange.1` **keep** Presets: A newcomer and a sponsor of five need different screens. [slice 06]
- [ ] `arrange.2` **fix** Keep it simple: Say what it hides. [slice 06]
- [ ] `arrange.3` **merge** Ink, metal and strap: One idea spread over two sheets. [slice 04]
- [ ] `arrange.4` **cut** “Today” cover: It hides the day count, which is the reason many people open the app. [slice 06]

### Daily check-ins

Morning intention, midday pulse, evening inventory: a light version of the daily inventory habit.

- **Protect:** The evening one asks who you connected with. That is the best question in the app. Drafts save while you type. There is no score at the end.
- **Wrong:** Midday starts at “Good” mood and zero cravings. One tap on Save records a good day that may not have happened. Three a day is a lot of forms. The evening Save button runs off the bottom of the screen, and gives no reason when it is off. A hard day gets a generic Talk button, not your sponsor’s name.
- **Could be:** One check-in at the time you choose, answered by voice in ten seconds. If nobody was connected with today, offer the call right there.
- **Risk:** Made-up defaults make every mood chart downstream wrong.
- **Direction:** One question at night, blank by default, that ends in a call when it should.

- [ ] `checkin.1` **fix** Midday mood and craving: Start blank. An unanswered question is not an answer. [slice 07]
- [ ] `checkin.2` **merge** Three check-ins: Keep morning and evening. Midday becomes an optional reminder. [slice 07]
- [ ] `checkin.3` **keep** Who did I connect with?: The one habit here that the research supports directly. [slice 07]
- [ ] `checkin.4` **keep** Morning “if today gets hard” line: Your own words work better than ours. [slice 07]
- [ ] `checkin.5` **merge** Talk it through with AI: Offered only on good days, which is backwards. Drop it from here. [slice 07]

### Bottom bar

Decides what the app is about. Four tabs and a Talk button.

- **Protect:** Big enough targets, clear labels. Insights and AI were already moved out of it. Good call.
- **Wrong:** Meetings and People, the two most important places, are both inside More. Talk is always outlined, so the loudest thing on every screen is an emergency. Open Meetings or Contacts and no tab lights up, so you lose your place.
- **Could be:** Today, Meetings, People, Steps, You.
- **Risk:** Whatever is not in the bar slowly dies.
- **Direction:** This is the cheapest change with the biggest effect.

- [ ] `nav.1` **keep** Home and Steps: Daily use and long work. [slice 05]
- [ ] `nav.2` **fix** Talk: Becomes People: names first, help lines quietly at the bottom. [slice 05]
- [ ] `nav.3` **merge** Journal: Moves under You, with the keyring and your story. [slice 05]
- [ ] `nav.4` **cut** More: A drawer of 12 rows is where features hide. [slice 05]
- [ ] `nav.5` **add** Meetings: Weekly attendance is the backbone. It needs a tab. [slice 05]

## Step work

### Steps

Shows where you are in the Twelve Steps and gets you back to writing.

- **Protect:** One big Continue button. You are writing in one tap. The current step is unmistakable.
- **Wrong:** “Written” means every box has text. In the rooms a step is done when you have been through it with your sponsor. There is only one answer per question. Work the steps again and you write over the last time. Whether your sponsor can see anything only shows for an older kind of link.
- **Could be:** A second time through, with your old answer revealed after you write the new one. “Went through it with Marcus, 4 December” as the finish line.
- **Risk:** Years of step work overwritten by accident is a loss nobody forgives.
- **Direction:** Keep every round, and let a person finish the step, not a counter.

- [ ] `steps.1` **keep** Continue: Removes the only decision that stops people starting. [slice 08]
- [ ] `steps.2` **fix** Progress wording: Drop “0 of 12”. Count sittings with your sponsor. [slice 08]
- [ ] `steps.3` **add** Rounds: Members work the steps many times. The app assumes once. [slice 08]
- [ ] `steps.4` **add** Done with my sponsor: Makes finishing a step something two people do. [slice 08]

### Step writer

A quiet place to answer one question.

- **Protect:** One question at a time, saves as you type, nothing else on screen. The scrubber makes 67 questions feel navigable.
- **Wrong:** None of the 492 questions says why it is asked or what to do if you are stuck. “Question 41 of 67” feels like a test. You can only type. Many members write by hand. “Talk it through” sends you to a chatbot, not your sponsor. The encrypted copy is offered only on the last question.
- **Could be:** Answer by voice, by typing, or by photographing your notebook. “Ask Marcus about this one” next to every question.
- **Risk:** The Step One questions look copied from the NA Step Working Guide. See slice 09 in `BRIEF.md`.
- **Direction:** Make it original, then make it answerable by voice, pen or thumb.

- [ ] `writer.1` **keep** One question at a time: The right shape for heavy work. [slice 08]
- [ ] `writer.2` **fix** Question wording: Write original questions, or get written permission. [slice 09]
- [ ] `writer.3` **add** A line of help: People freeze when they do not know what is being asked. [slice 09]
- [ ] `writer.4` **add** Voice and paper: Meets people where they already do the work. [slice 17]
- [ ] `writer.5` **merge** Talk it through: Point it at the sponsor first. Keep AI as an optional second. [slice 10]
- [ ] `writer.6` **fix** Save a copy: Offer it on every step, any time. [slice 08]

### Worksheets

Two short exercises: HALT, and triggers and cravings.

- **Protect:** HALT is quick, and most members already know it.
- **Wrong:** You tick four boxes, write a plan, and nothing happens. Saved ones cannot be edited, though the code to do it exists. They link to nothing: no person, no meeting, no step. It feels like a clinic.
- **Could be:** Turn HALT into one tap that ends in food, a call, a meeting or bed.
- **Risk:** Half-finished sections make the whole app feel unfinished.
- **Direction:** Cut the screen, keep HALT as a ten-second tool.

- [ ] `worksheets.1` **merge** HALT: Four buttons inside the check-in, each with its own next move. [slice 07]
- [ ] `worksheets.2` **merge** Triggers and cravings: The journal already records triggers. One place is enough. [slice 07]
- [ ] `worksheets.3` **cut** Worksheets screen: Two forms do not earn a page. [slice 07]

### AI Writing Helper

Helps you find words when you are stuck.

- **Protect:** The honesty is excellent: it says exactly what leaves the phone, and to whom. “Help me prepare a share” sends you towards a room.
- **Wrong:** It forgets everything between messages, but looks like a conversation. The agree button sits underneath the bottom bar. More calls it “always awake”, which competes with calling a person. It has four names across the app. Your words go to an outside company.
- **Could be:** One job only: turn rough notes into a two-minute share, on the phone itself where the phone can.
- **Risk:** An AI near sponsorship is what old-timers will judge the app on.
- **Direction:** Shrink it to one tool and rename it “Prepare a share”.

- [ ] `ai.1` **keep** Prepare a share: It ends with you talking to people. [slice 15]
- [ ] `ai.2` **cut** Open chat: A memoryless chatbot is a poor stand-in for a member who answers. [slice 15]
- [ ] `ai.3` **merge** Help with my step: Covered by “Ask my sponsor”. [slice 10]
- [ ] `ai.4` **fix** Repeated warnings: Say it once, properly. Repeating it on every message is noise. [slice 15]

### Sponsor link

Lets your sponsor read your step work without seeing anything else.

- **Protect:** Encrypted on the phone before it is sent. Our server cannot read it. Nothing goes without you seeing the exact words first.
- **Wrong:** It is one-way. Your sponsor can read, but nothing they write ever reaches you. With 40 answers the page is 9.5 screens long and 1,968 words, and the send button is at the very bottom. Five legal-sounding promises come before the first action. Older links still send edits by themselves, while the page says links do not.
- **Could be:** Notes and voice notes back on a specific answer. This is the best reason anyone would open the app.
- **Risk:** 12 Step Toolkit already lets sponsors comment on step work. This is catching up, not leading. Anyone holding the link can read it.
- **Direction:** Build the way back. Nothing else on this list matters as much.

- [ ] `sponsor.1` **keep** Private, encrypted sharing: Step work is the most sensitive thing on the phone. [slice 10]
- [ ] `sponsor.2` **fix** Choosing answers: Pick a step, not 40 tick boxes. Let people open it to remove some. [slice 10]
- [ ] `sponsor.3` **fix** Promises: One sentence, with the detail behind “How this works”. [slice 10]
- [ ] `sponsor.4` **add** Sponsor’s reply: Half the feature is missing. [slice 10]
- [ ] `sponsor.5` **cut** Old auto-send links: Two sets of rules for private writing is one too many. [slice 10]

### Sponsor’s view

Where a sponsor reads what was sent.

- **Protect:** No app and no account needed. A sponsor can keep private notes.
- **Wrong:** Private notes are all they can do. Nothing goes back. With no link, the page is three lines of text and no buttons. It tells you to scan a code, but the app has no scanner. It remembers one link at a time. Sponsor five people and you are swapping links.
- **Could be:** One page with everyone you sponsor: which step, what is new, when you last spoke.
- **Risk:** Notes can vanish if the link was opened inside another app’s browser.
- **Direction:** Treat sponsors as members with their own home screen.

- [ ] `sponsorview.1` **keep** Opens with no install: Old-timers will not install something to help. [slice 10]
- [ ] `sponsorview.2` **add** Reply by voice: Sponsors are on the road. Talking beats typing. [slice 10]
- [ ] `sponsorview.3` **add** My sponsees: A sponsor who likes this brings five people with them. [slice 10]
- [ ] `sponsorview.4` **fix** Empty page: Explain it, and show what they would see. [slice 10]

## Meetings

### Meetings

Gets you into a room.

- **Protect:** You can log a meeting and write down what you heard in one go. Printable lists and text lookup work with no data.
- **Wrong:** You see six ways to look for a meeting before you see a single meeting. The real finder is switched off until you tap “Use NA Australia’s meeting list”. “Set up meeting search” asks for a server address. Text lookup is on the page twice.
- **Could be:** Open on “starting in the next two hours”. The worldwide NA list answered my test query.
- **Risk:** Out-of-date listings are the most common complaint in the Meeting Guide reviews I found.
- **Direction:** Show meetings first. Move everything else below them.

- [ ] `meetings.1` **fix** Meeting list: On by default, by location. It is why the screen exists. [slice 03]
- [ ] `meetings.2` **cut** Server address: That is for the developer, not the member. [slice 03]
- [ ] `meetings.3` **merge** Map, AA link, text, timer: One “Other ways” row at the bottom. [slice 03]
- [ ] `meetings.4` **keep** Log and reflect: What you heard is worth more than a tick. [slice 15]
- [ ] `meetings.5` **add** Home group: Pick yours, and it leads the page. [slice 03]

### Finder results

Search by suburb, near you, or online.

- **Protect:** Works well once it is on: five real results, grouped by day. Asks for location only when tapped, and says where the search goes. Tells you how old the results are.
- **Wrong:** “Starting soon” filters your last search. With nothing saved it shows a blank space. It never sorts by distance. AA is a filter that finds nothing; CA and SMART can be logged but not found. Offline keeps only the last search.
- **Could be:** Pull in AA groups that publish the open Meeting Guide feed. “This one has moved” sent to the area that looks after the list.
- **Risk:** Sending someone to a locked church hall at 7pm is worse than showing nothing.
- **Direction:** Ask one question: what can I get to in the next two hours?

- [ ] `finder.1` **keep** Search and filters: Women’s, beginners, online: people need these. [slice 03]
- [ ] `finder.2` **fix** Starting soon: Make it a real search. [slice 03]
- [ ] `finder.3` **fix** Order: Offer nearest first. [slice 03]
- [ ] `finder.4` **keep** Save, directions, calendar: They turn a listing into a plan. [slice 03]
- [ ] `finder.5` **add** Report a wrong listing: Fixes it for everyone. That is service. [slice 03]

### Share timer

For whoever keeps time in a meeting.

- **Protect:** A real job in a real room, and hardly any app does it. The buzzer sounds are funny. More of that.
- **Wrong:** The sounds unlock by logging 5, 10, 25, 50 or 100 meetings. The timekeeper is often the newcomer, who gets one bell. It is linked from two places and belongs to neither.
- **Could be:** Turn the whole screen green, yellow, then red, so it can be read across the room.
- **Risk:** Rewards for logging encourage fake logs.
- **Direction:** Free every sound and add the colour screen.

- [ ] `timer.1` **keep** Timer: Gives a new person a job on day one. [slice 15]
- [ ] `timer.2` **fix** Locked buzzers: Unlock them all. Fun should not be rationed. [slice 15]
- [ ] `timer.3` **add** Colour mode: Quieter and kinder than a buzzer. [slice 15]

## People

### Contacts

Your sponsor, your people, and the nerve to ring them.

- **Protect:** Call and text are one tap. The ready-made first texts solve the 500-pound phone.
- **Wrong:** It never remembers that you rang someone. Where you met is loose text and gets cut off. “Who first?” is set in three different places. It is two taps away, inside More.
- **Could be:** Last spoke, where you met, home group, clean date if they told you.
- **Risk:** Lose the phone, lose your sponsor’s number.
- **Direction:** Rename it People, give it a tab, give it a memory.

- [ ] `contacts.1` **keep** Call, text, first lines: The core of the whole app. [slice 13]
- [ ] `contacts.2` **add** Last spoke: One tap after a call. No score, just memory. [slice 13]
- [ ] `contacts.3` **fix** Where we met: Its own field, filled in when you swap. [slice 13]
- [ ] `contacts.4` **merge** Talk card, first to call, Home pick: One order of people, used everywhere. [slice 01]
- [ ] `contacts.5` **cut** Help-line region picker here: A setting for a phone list does not belong among friends. [slice 01]

### Swap numbers

Trades numbers after a meeting without the napkin.

- **Protect:** Any phone camera reads the code. The other person needs no app. The code says nothing about recovery.
- **Wrong:** It is half a swap. You show yours, then type theirs by hand. It does not note where or when you met.
- **Could be:** One scan, both numbers, “met at Friday Night Hope” filled in.
- **Risk:** If typing is needed, people go back to handing over their phone.
- **Direction:** Finish the other half.

- [ ] `swap.1` **keep** Works without the app: That is how it spreads. [slice 13]
- [ ] `swap.2` **add** Scan theirs: Finishes the job. [slice 13]
- [ ] `swap.3` **add** Where we met: Answers “who is Mike from Tuesday?” [slice 13]

### Talk

Should put you through to someone who knows you.

- **Protect:** Opens instantly and works offline. Shows words you wrote for yourself, and what to say when you cannot think.
- **Wrong:** Seven help lines come first, across four countries. Your own person starts at 919px on an 844px screen, so you do not see them. It says “Call where you are now” but lists Australia first for everyone. If they do not pick up, you go back and start again. The same Talk prompt turns up all over the app, not just in the bar.
- **Could be:** Three faces, one button: call the first, and if they do not pick up, the next is ready.
- **Risk:** The numbers are kept in three separate files, which is how one goes out of date without anyone noticing.
- **Direction:** You were right about this one. It is a poster of phone numbers, not a person.

- [ ] `talk.1` **fix** Your people: First, always. It is a small reorder in one file. [slice 01]
- [ ] `talk.2` **fix** Help lines: One quiet row for your country, at the bottom. [slice 01]
- [ ] `talk.3` **keep** Your own words: Nobody else can write that line. [slice 01]
- [ ] `talk.4` **cut** Talk everywhere: Once in the bar is enough. [slice 01]
- [ ] `talk.5` **add** Next person: One tap after a missed call. [slice 01]

### Resources

Fellowship lines and reading.

- **Protect:** Links go to official sources. Clear that the app is independent.
- **Wrong:** Half of it repeats Meetings or Talk. It includes a member survey from 2013 and three rows for professionals. Australia only.
- **Could be:** A lingo decoder and “what happens at a meeting”, written in your own voice.
- **Risk:** Links go dead and nobody notices.
- **Direction:** Rebuild it as “New here?”, for the first 30 days.

- [ ] `resources.1` **keep** NA line and reading links: Official, and people look for them. [slice 16]
- [ ] `resources.2` **merge** Meeting links: Belong in Meetings. [slice 03]
- [ ] `resources.3` **cut** Survey and professionals: Not for members. [slice 16]
- [ ] `resources.4` **add** Lingo decoder: “GSR? Home group? What is the white tag for?” [slice 16]

## You

### Journal

Somewhere to put the day.

- **Protect:** One clear place to start, with a prompt. “What spoke to you” keeps lines you heard in meetings. Undo after delete.
- **Wrong:** Two “today” cards on one page do nearly the same thing. You can search it, but it never brings anything back to you. Mood and trigger cannot be corrected after saving. Delete is a hidden swipe or long press.
- **Could be:** “A year ago today”, and search across everything you have written.
- **Risk:** There are about eleven places to write in this app. Nobody will remember which one they used.
- **Direction:** One place to write, and it hands things back.

- [ ] `journal.1` **merge** Journal, reflection, check-ins, worksheets: One timeline, called Your story. [slice 14]
- [ ] `journal.2` **keep** What spoke to you: Meetings leave something behind. [slice 14]
- [ ] `journal.3` **fix** Editing: Let people fix all of what they saved. [slice 14]
- [ ] `journal.4` **cut** Seven-day mood strip: Bars about your mood are the mirror you said you did not want. [slice 07]
- [ ] `journal.5` **cut** Sort by mood: Nobody asks for their worst days in order. [slice 07]

### New entry

Write it, tag it, note a trigger.

- **Protect:** The trigger part asks “What did you do about it?” Voice notes exist.
- **Wrong:** Mood starts at 5 and is always saved, so every entry has a mood you may not have chosen. Logging a trigger just closes the page. Voice is off until you find it in Settings.
- **Could be:** After a trigger: “Ring Dani?”
- **Risk:** Averages built on a default are fiction.
- **Direction:** Microphone first, everything else optional.

- [ ] `entry.1` **fix** Mood: Optional and blank to start. [slice 07]
- [ ] `entry.2` **fix** Trigger: End with a person or a meeting. [slice 07]
- [ ] `entry.3` **keep** What did you do about it?: Builds your own list of what works. [slice 07]
- [ ] `entry.4` **fix** Voice: On by default. Talking is easier than typing at midnight. [slice 14]

### Today’s reflection

A page beside the day’s reading.

- **Protect:** Does not copy the reading; links to the official page. Never nags about missed days.
- **Wrong:** The screen is named after a reading it does not contain. “What I want to share today” could mean a meeting or a message. It is a second journal.
- **Could be:** Carry “what I want to share” into your meeting tonight, on the lock screen.
- **Risk:** Copying the reading in would be a copyright problem. Keep the link.
- **Direction:** Fold it into the journal and send the note to the room.

- [ ] `reflection.1` **keep** Link to the reading: Correct and respectful. [slice 14]
- [ ] `reflection.2` **merge** Writing page: Goes into the one timeline. [slice 14]
- [ ] `reflection.3` **add** Bring it to the meeting: A note is useful at 7pm, not in an archive. [slice 15]

### Mood analytics

Charts of your journal moods.

- **Protect:** Private, with a plain empty state and table view.
- **Wrong:** Built on moods nobody chose. A mood of 8 is “Good” in the journal and “Great” here. A low score of 0 drops off the bottom of the chart. It tells you nothing you can act on.
- **Could be:** One sentence, now and then: “Sundays have been hard. Dani is around on Sundays.”
- **Risk:** On a bad week a falling line is one more thing against you.
- **Direction:** Cut it.

- [ ] `analytics.1` **cut** The whole screen: Fails your own rule: a pipe between addicts, not a mirror of your data. [slice 05]
- [ ] `analytics.2` **add** One noticed pattern: Only when it leads to a person or a meeting. [slice 07]

### Usage insights

Counts which parts of the app you use.

- **Protect:** Off by default and never sent.
- **Wrong:** No member needs this. It answers the developer’s question. For most people it is an empty page.
- **Could be:** None. Freeing the space is the win.
- **Risk:** Any word like “usage” makes people wonder who is watching.
- **Direction:** Cut it.

- [ ] `usage.1` **cut** The screen: Keep a delete button in Settings for anyone who turned it on. [slice 05]

### Achievements

Marks milestones.

- **Protect:** “Five people to call” rewards the right thing.
- **Wrong:** Dates are when the app noticed, not when you got there. Add an older clean date and every milestone says today. It repeats the keyring. It rewards writing entries and logging meetings. “Hard days” is a category that can never unlock.
- **Could be:** The keyring is already the achievement screen. Add who handed you each tag.
- **Risk:** It feels like a game about not using.
- **Direction:** Cut the list. Make the ring do the work.

- [ ] `achievements.1` **merge** Clean-time milestones: They are keytags. They live on the ring. [slice 05]
- [ ] `achievements.2` **cut** Counts and unlocks: Badges for opening an app are the 2010 feeling. [slice 05]
- [ ] `achievements.3` **merge** First sponsor, first five numbers: Moments in Your story. [slice 14]

### Avatar

A paper figure of you, with keepsakes.

- **Protect:** Kindly drawn, with headscarf, turban and a good range of skin and hair. Keepsakes are never taken away.
- **Wrong:** It connects to nobody. No one else ever sees it. It says one thing (toy) while the keytags say another (metal and weight).
- **Could be:** In a home group space, a drawn face beats a photo: you know who it is, and strangers do not.
- **Risk:** On its own it reads as filler.
- **Direction:** Park it until there is a group to show it to.

- [ ] `avatar.1` **merge** The figure: Use it as your anonymous face for your people. [slice 19]
- [ ] `avatar.2` **merge** Keepsakes: Move to the ring. [slice 05]
- [ ] `avatar.3` **cut** Show on Home: Decoration in the most valuable space. [slice 05]

### Settings

Privacy, look, reminders, backup.

- **Protect:** Discreet mode, high contrast and reduced motion. You can export and delete everything.
- **Wrong:** There is no lock. Anyone holding the phone can read a Fourth Step. Backup is a file you have to remember to make. Relapse is handled here: change the date, tap Save, and a small message says “Saved”. There is a visible switch for a feature that does not exist, and boxes for a server address. With nothing chosen, the app opens dark even on a phone set to light.
- **Could be:** Face or fingerprint lock, a quiet automatic backup, and a proper “I’m coming back”.
- **Risk:** One person reading the wrong page could cost someone a marriage or a job.
- **Direction:** Lock, backup and coming back, before any new feature.

- [ ] `settings.1` **add** App lock: Step work needs a door. This one is privacy, not safety theatre. [slice 11]
- [ ] `settings.2` **add** Automatic backup: Three years of writing should survive a dropped phone. [slice 11]
- [ ] `settings.3` **add** Coming back: The hardest moment gets the least care. [slice 12]
- [ ] `settings.4` **cut** Server address and dead switches: Leftovers. [slice 03]
- [ ] `settings.5` **keep** Discreet mode: Shared phones are common. [slice 05]

### More

A list of everything that did not fit.

- **Protect:** People are listed first.
- **Wrong:** Twelve rows in one style, so nothing stands out. It holds Meetings and Contacts, the two things that keep people clean.
- **Could be:** With the new bar it disappears.
- **Risk:** Every new feature lands here and is never found.
- **Direction:** Cut it.

- [ ] `more.1` **cut** The screen: Meetings and People get tabs, writing goes under You, and the rest is Settings. [slice 05]

### Page not found

Catches dead links.

- **Protect:** Calm, says nothing is lost, one way home.
- **Wrong:** Nothing important.
- **Could be:** An expired sponsor link should land on its own page and explain itself.
- **Risk:** None worth your time.
- **Direction:** Leave it.

- [ ] `notfound.1` **keep** As it is: It does its job in three lines. [slice 05]

## Ideas

"Not found elsewhere" means a search turned nothing up. It is not proof.

### A keytag that talks [slice 20]

- **Need:** You pick up a tag, people clap, and an hour later you are alone in the car.
- **How:** A small tap-sticker goes inside a real keytag. Before you pick it up, people in the room hold their phones to it and each leave ten seconds of voice. After that, tapping your own tag plays them, for as long as you carry it.
- **Why:** It turns a piece of plastic everyone already owns into the voices of the people who were there. Nobody has to open an app to feel it.
- **Catch:** The sticker holds only a private link; the voices are stored encrypted, the way your sponsor link already works. iPhone XS and later read tags with the screen on. Older phones scan a code. Hearing it in public outs you, so it needs headphones or a “hold to ear” default.
- **Elsewhere:** I found no app that does this.
- [ ] `idea.1` built, with the catch handled

### The Ring [slice 19]

- **Need:** Some members get ten calls. The quiet ones get none, and they are the ones who disappear.
- **How:** A home group shares one phone list. Each day everyone gets exactly one name, and is somebody else’s name. It goes round so everybody rings everybody.
- **Why:** Nobody has to be brave enough to choose, and nobody gets missed. It extends the rotation Home already has.
- **Catch:** Every phone can work out the same rotation from the same list and date, so the daily pick needs no server. Sharing the list does need consent, and a member must be able to step out quietly.
- **Elsewhere:** No daily call rotation found in other apps.
- [ ] `idea.2` built, with the catch handled

### Coming back [slice 12]

- **Need:** Right now relapse is a date field and a “Saved” message.
- **How:** One button: “I’m coming back.” Old tags stay on the ring. The new white tag goes beside them. Your sponsor’s number is next, then tonight’s meeting. All your writing stays.
- **Why:** In I Am Sober reviews, people say a reset makes a relapse feel worse. This is the moment that decides whether someone opens the app again.
- **Catch:** Ask nothing about what happened. Never show the lost number.
- **Elsewhere:** Builds on your “relapse without shame”.
- [ ] `idea.3` built, with the catch handled

### Your tag colours the app [slice 04]

- **Need:** The app is grey, and grey says nothing about you.
- **How:** White on day one, orange at 30 days, green at 60, red at 90, and at a year it really does glow in the dark. The whole app wears it.
- **Why:** It gives colour a meaning only this fellowship understands, and it changes because you did.
- **Catch:** Anyone in the fellowship can read your clean time from across the room. It goes neutral in discreet mode, and you can turn it off.
- **Elsewhere:** Extends your milestone themes.
- [ ] `idea.4` built, with the catch handled

### Write together [slice 22]

- **Need:** Step work sits untouched for months because writing alone is hard.
- **How:** Tap “I’m writing for 25 minutes.” Your sponsor or step friends see that and can sit down too. No chat and no video. Just “Dani is writing too”, and a soft bell at the end.
- **Why:** Same reason people study in libraries: company without conversation.
- **Catch:** Needs a small live service. Show it only to people you picked, and never when you are not writing.
- **Elsewhere:** No match found for step work.
- [ ] `idea.5` built, with the catch handled

### Walk me in [slice 21]

- **Need:** The hardest part of a first meeting is the car park.
- **How:** A newcomer taps “First time, coming tonight.” Whoever has the door that night gets “Someone new at 7”, and the newcomer gets “Look for Sam, blue cap.”
- **Why:** It turns the scariest moment into a person waiting for you, and gives someone a service job that matters.
- **Catch:** Only for groups with a named greeter. First names only, gone after the meeting, and two greeters rather than one, so nobody new is alone with a stranger.
- **Elsewhere:** No “meet you at the door” feature found.
- [ ] `idea.6` built, with the catch handled

### Second time through [slice 08]

- **Need:** Members work the steps again and again. The app keeps one answer.
- **How:** Start a new round. Write your answer first, then turn the page to see what you wrote last time.
- **Why:** It is the clearest proof of change anyone will ever see, in their own words. No chart comes close.
- **Catch:** Storage has to change before anyone starts a second round. Do it early.
- **Elsewhere:** Not checked against other apps.
- [ ] `idea.7` built, with the catch handled

### Handed to you by [slice 13]

- **Need:** Every tag came from someone’s hand, and the app does not know whose.
- **How:** On the back of each tag: who gave it to you, which meeting, what they said. When you hand one to a newcomer, that goes on yours too. Over the years it becomes a line of people.
- **Why:** “One addict helping another”, made visible.
- **Catch:** First names, stored on your phone, never put together into a public tree.
- **Elsewhere:** Sponsor lineage exists in Recovery Co-Pilot; doing it with tags was not checked.
- [ ] `idea.8` built, with the catch handled

### Sealed letters [slice 14]

- **Need:** Milestones are planned for, but nothing is waiting there.
- **How:** You, your sponsor or your mum record a message now, sealed until your 90 days or your year. You can see it is there. You cannot open it.
- **Why:** A locked letter with your name on it is a better reason to reach Thursday than a progress bar.
- **Catch:** After a relapse the letter must stay waiting, not vanish. Let the sender decide if it can open early.
- **Elsewhere:** Extends your “letter from a good day”.
- [ ] `idea.9` built, with the catch handled

### Room mode [slice 15]

- **Need:** Phones are a nuisance in meetings, but the app has something useful to do there.
- **How:** At meeting time the screen goes almost black with one line: what you wanted to share. For the timekeeper, the whole phone glows green, then yellow, then red.
- **Why:** Helpful in the room without being a phone in the room.
- **Catch:** Web apps cannot silence a phone. Say so and do not pretend.
- **Elsewhere:** Not checked against other apps.
- [ ] `idea.10` built, with the catch handled

### Paper to private [slice 17]

- **Need:** A lot of people do step work by hand, then lose the notebook.
- **How:** Photograph the page. It is straightened, read on the phone and filed under Step 4, question 12. Then you can send it to your sponsor.
- **Why:** Respects how people already work.
- **Catch:** Handwriting reading is patchy, so always keep the photo. Do the reading on the phone, never on a server.
- **Elsewhere:** In your vision; no rival found.
- [ ] `idea.11` built, with the catch handled

### The pocket pack [slice 16]

- **Need:** People in detox, hospital or prison have no phone, and leave with nothing.
- **How:** A member picks a suburb and a leaving date. The app prints one folded page: meetings for the first seven days, one first name and number, and a code to open the app later with it all loaded.
- **Why:** Reaches people no app reaches, and gives hospital and institution volunteers something to hand over.
- **Catch:** Only a number the helper is happy to print. Keep the date on the page so old copies are obvious.
- **Elsewhere:** Not checked against other apps.
- [ ] `idea.12` built, with the catch handled

### Captions for the room [slice 24]

- **Need:** Deaf members and people with little English sit through meetings they cannot follow.
- **How:** Live captions on your own phone, translated if you want, and wiped when the meeting ends.
- **Why:** “Any addict” should include them.
- **Catch:** A microphone in a meeting is a serious matter. On the phone only, nothing saved, and only if the group agrees first.
- **Elsewhere:** Test with a group first.
- [ ] `idea.13` built, with the catch handled

### Save me a seat [slice 15]

- **Need:** Saying you will go is easy to back out of.
- **How:** One tap sends “Save me a seat at Friday Night Hope?” to someone who goes.
- **Why:** You now have a chair with your name on it. No tracking, just manners.
- **Catch:** It is an ordinary text message, so it shows in your phone’s history.
- **Elsewhere:** Not checked against other apps.
- [ ] `idea.14` built, with the catch handled

## Outside pieces

Each was checked to exist and to claim support for this stack. None was installed. Read its current documentation before using it.

- [ ] `piece.1` **Worldwide NA meeting list (BMLT)**: Meetings on by default, anywhere. Answered my test: 71 meetings within about 20km of Melbourne. Watch for: Finding online meetings worldwide needs more work. [slice 03]
- [ ] `piece.2` **Meeting Guide feed format**: AA groups in the same finder. Open specification, MIT licence. Watch for: Each group publishes its own feed, so coverage is uneven. [slice 23]
- [ ] `piece.3` **Face or fingerprint lock**: A door on step work. Plugin lists support for your version of Capacitor. Watch for: Needs the installed app; the web version needs a PIN. [slice 11]
- [ ] `piece.4` **Encrypted automatic backup**: Nothing lost with the phone. Your export already encrypts; this makes it regular. Watch for: Forget the phrase and it is gone. Say so clearly. [slice 11]
- [ ] `piece.5` **Tap stickers (NFC)**: Talking keytags, quick swaps. iPhone XS and later, and Chrome on Android. Watch for: Safari web pages cannot read tags, so scan a code there. [slice 20]
- [ ] `piece.6` **Camera scan**: The other half of Swap numbers. Plugin available for Capacitor 9. Watch for: Ask for the camera only when tapped. [slice 13]
- [ ] `piece.7` **Page scanner and text reading**: Paper step work. Both plugins available. Watch for: Handwriting accuracy untested. [slice 17]
- [ ] `piece.8` **Home and lock screen widgets**: Tonight’s meeting, today’s call. Plugins exist; Nomo already sells widgets. Watch for: Must say nothing revealing on a locked phone. [slice 18]
- [ ] `piece.9` **Siri and Android shortcuts**: “Call my next person” without looking. Shortcut plugin available. Watch for: Keep the wording private. [slice 18]
- [ ] `piece.10` **On-device writing model**: Prepare a share, with nothing leaving the phone. Apple offers one that works offline. Watch for: Only newer phones. Android side not checked. Keep the plain version. [slice 15]
- [ ] `piece.11` **Calendar file**: Meetings and coffee in the calendar. Already half built. Watch for: Use a neutral title. [slice 15]
