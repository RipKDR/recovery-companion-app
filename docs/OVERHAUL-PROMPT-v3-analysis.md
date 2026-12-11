# Analysis of OVERHAUL-PROMPT-v3

Five lenses: SWOT, pre-mortem, risk register, Release 1 priority (RICE-style), prompt-quality check. Ends with the edits worth making to v3.

## 1. SWOT

| Strengths (internal) | Weaknesses (internal) |
|---|---|
| App already works: 17 screens, signed AAB. v3 builds on it instead of restarting. | 17 checkpoints + 3 phases ≈ 25+ sessions for one person. Biggest risk is running out of steam, not tech. |
| Clear identity: NA + mental health, "make it yours" through settings, no chatbot. | Quality judged mostly by the owner alone until the closed test. No outside eyes on design before week ~6. |
| Data-safety net first: migration test, export round-trip, floors module, upgrade test. | Only backup is manual export. Lost phone = lost history for most members. |
| Hard constraints are strong and specific (copyright, Traditions 11/12, no-shame, withdrawal safety). | Insights (checkpoint 15) need weeks of data before they say anything; testers in a 14-day test will barely see them. |
| Zero running cost, no account, no server for core features. | Duplicate gates: `reviewer` agent required AND `ship-it` (which already runs a blind review). Wastes tokens each checkpoint. |

| Opportunities (external) | Threats (external) |
|---|---|
| NA has few good modern apps; official NA apps are meeting finders and readings, not personal tools. | Play policy: health-app declaration, AI-generated-content rules and 18+ handling may delay or block approval while the AI sponsor ships. |
| Sponsors hand presets to sponsees: natural spread by attraction (Release 2 templates). | Closed test needs ~12+ testers who opt in with Google accounts. Recruiting members while keeping their anonymity is hard. |
| Dual-diagnosis members are badly served by both recovery apps and mood apps. | Bearable/Daylio already do custom trackers very well; "customise everything" alone is not a differentiator. NA wording + SOS + meetings is. |
| BMLT aggregator gives worldwide NA meetings for free. | BMLT/aggregator endpoint changes or rate limits break the main online feature. |
| Android Auto Backup could give free, encrypted device backup (see finding below). | `android:allowBackup="true"` is set today: recovery data may already be copied to Google Drive, contradicting "stays on the device" and the Data Safety form. |

## 2. Pre-mortem: "It's June 2027 and Release 1 never shipped. Why?"

1. **Stalled mid-build.** Checkpoints 6-9 (home editing, presets, custom fields) took 2-3 sessions each, the estimate doubled, motivation dropped.
2. **Couldn't pass the closed test.** Only 6 members agreed to give a Google account email; production access never unlocked.
3. **Play rejection.** Health/AI policy questions about the AI sponsor, or Data Safety answers not matching Auto Backup.
4. **Migration bug.** A schema change wiped a tester's journal; trust gone.
5. **Context drift.** Later sessions ignored earlier decisions because PROGRESS.md grew long and vague.
6. **Customisation confused people.** Newcomers saw an "Edit" button everywhere and didn't know where SOS was.

v3 already defends against 4, 5 (partly) and 6. It does not defend against 1, 2, 3.

## 3. Risk register

| # | Risk | Likelihood | Impact | Mitigation to add |
|---|---|---|---|---|
| 1 | Owner burnout / scope stall | High | High | Ship an **internal-test build at checkpoint ~8**, not at 17. Hard cap: Release 1 ≤ 15 checkpoints or cut. |
| 2 | Can't recruit enough closed testers | High | High | Start recruiting in Phase 0, not Phase 4. Tester invitation explains only a Google account email is visible to the owner. |
| 3 | Auto Backup leaks data off-device | Medium | High | Phase 0 decides: disable, or keep and declare it honestly (Android encrypts it; still must match privacy policy + Data Safety). |
| 4 | Play rejects over AI sponsor | Medium | High | Option to ship Release 1 with AI sponsor **off by default** or removed from the store build; add it back after approval. |
| 5 | Migration loses data | Low | Very high | Already covered (tests + upgrade test). Keep. |
| 6 | Insights show nothing in 14 days | High | Low | Move to Release 2, or ship 1-2 rules with a low data threshold. |
| 7 | BMLT feed breaks | Low | Medium | Already cached; add "last updated" and a fallback link to the official NA meeting search. |

## 4. Release 1 priority (RICE-style, rough)

Reach = share of members who touch it weekly. Impact 1-3. Confidence %. Effort = checkpoints.

| Item | Reach | Impact | Conf. | Effort | Verdict |
|---|---|---|---|---|---|
| Safety net (tests, migration) | all | 3 | 100% | 1 | Must |
| Clean time + keytags | 90% | 3 | 90% | 1 | Must |
| SOS + safety plan | 40% | 3 | 90% | 1 | Must |
| Meetings (aggregator, cache) | 70% | 3 | 80% | 1 | Must |
| Daily check-in + custom fields | 60% | 3 | 70% | 1-2 | Must (this is "make it yours") |
| Home modules + presets | all | 2 | 70% | 2-3 | Must, but merge checkpoints 5-7 if possible |
| Feature toggles / tabs | 50% | 2 | 80% | 1 | Must |
| Data: export, delete, app lock | 30% | 3 | 90% | 1 | Must |
| Journal templates + tags | 50% | 2 | 80% | 1 | Should |
| Local reminders | 40% | 2 | 70% | 1 | Should |
| Look (theme, accent, text size) | 30% | 1 | 90% | 1 | Should; fold into checkpoint 16 with settings |
| Insights (3-5 rules) | 10% in a 14-day test | 1 | 50% | 1 | **Could: move to Release 2** |

Moving insights out and merging look+settings gives ~15 checkpoints.

## 5. Prompt-quality check (as instructions to Claude Code)

| Check | Result |
|---|---|
| Clear goal and stop points | Good: plan approval, schema go-ahead, never push/deploy. |
| Contradictions | `reviewer` agent required per checkpoint and `ship-it` "single gate" (ship-it already runs a blind reviewer). Pick one. |
| Unverifiable claims | "About 12-20 testers" and Play thresholds correctly told to verify. Good. |
| Missing facts the session needs | Auto Backup setting; that no members use the app yet (so migrations protect future users and the owner's own data); where store version 10 lives. |
| Context load per session | Reading 3 docs per session is fine if PROGRESS.md stays short. Add: "keep PROGRESS.md under ~150 lines; archive old entries." |
| Skill names | All exist. `verify` in Phase 3 overlaps `ship-it`; harmless. |

## 6. Edits worth making to v3 (ranked)

1. Add **Auto Backup decision** to Phase 0 and the privacy section.
2. Add an **internal-test milestone at ~checkpoint 8** and start **tester recruitment in Phase 0**.
3. Move **insights to Release 2** (or 1-2 low-threshold rules); merge "look" into settings checkpoint. Cap Release 1 at 15.
4. Resolve the **reviewer vs ship-it** duplicate: ship-it only.
5. Add an **AI sponsor store-risk option**: off by default in Release 1, with Phase 4 checking Play's AI and health policies before deciding.
6. Add "keep PROGRESS.md short" rule.
