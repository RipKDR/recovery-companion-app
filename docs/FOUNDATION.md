# Foundation

## Store (`@/store`)
`useRecoveryStore` is a zustand store persisted under `recovery-companion-storage`, version 10.
- Storage: **localStorage first**. IndexedDB (idb-keyval, `keyval-store`) is used only when localStorage throws, as in the original. To check persistence, look at the localStorage key.
- `version` is also a state field. `migrateState` (store/migrations.ts) runs migrations 1-10 from it.
- Files: types in `store/types.ts`, defaults and the full action signatures in `store/state.ts`, actions in `store/slices/*`.

**Fields:**
- Data: `profile`, `stepAnswers`, `dailyCards`, `journalEntries`, `worksheetResponses`, `meetings`, `emergencyActions`, `fellowshipContacts`, `favoriteQuotes`
- App state: `settings` (notifications, analytics), `onboardingComplete`, `streaks` (journaling, dailyCards, meetings, stepWork, recoveryRhythm), `celebratedMilestones`, `unlockedAchievements`, `completedChallenges`, `analyticsEvents`
- Points and AI sponsor: `recoveryPoints` (balance, transactions, rewards, redemptions), `aiSponsorChat`
- Scenes and sponsor connection: `recoveryScenes`, `sceneUsages`, `sponsorRelationships`, `sharedItems`, `sponsorMessages`, `sponsorSummaries`
- Risk and coping: `riskSignals`, `jitaiRules`, `interventionFeedback`, `copingToolUsage`, `copingToolEffectiveness`
- Safety plan and meetings: `safetyPlanUsages`, `meetingSearchFilters`, plus the optional `safetyPlan`, `bmltApiRoot`, `bmltApiKey`, `meetingCache`

**Actions, by group:**
- Profile: `setProfile`, `updateProfile`, `completeOnboarding`
- Steps: `saveStepAnswer`, `getStepAnswers`
- Daily cards: `getDailyCard`, `updateDailyCard`, `setMorningIntention`, `setMiddayPulseCheck`, `setEveningInventory`
- Journal: `add/update/deleteJournalEntry`, `getJournalEntries`
- Worksheets: `saveWorksheetResponse`, `updateWorksheetResponse`, `getWorksheetResponses`
- Contacts: `updateEmergencyAction`, `add/update/deleteContact`, `getContacts`, `getEmergencyContacts`
- Quotes and settings: `toggleFavoriteQuote`, `isFavoriteQuote`, `updateSettings`, `updateNotificationPermission`, `updateNotificationSettings`, `enable/disableNotifications`, `updateAnalyticsSettings`
- Data: `exportData`, `importData` (merges by `updatedAtISO`), `clearAllData`
- Streaks: `updateStreakFor{Journal,DailyCard,Meeting,StepWork}`, `checkAllStreaks`, `getStreak`
- Milestones and achievements: `celebrateMilestone`, `getCelebratedMilestones`, `unlockAchievement`, `getUnlockedAchievements`, `completeChallenge`, `getCompletedChallenges`
- Points: `awardPoints`, `redeemReward`, `exportRecoveryPointsSummary`
- Analytics: `trackAnalyticsEvent` (does nothing unless analytics is enabled), `getAnalyticsEvents`, `clearOldAnalyticsEvents`
- AI sponsor: `addAISponsorMessage`, `getAISponsorMessages`, `setAISponsorTyping`, `clearAISponsorChat`, `updateCopilotSettings`, `set/clearWeeklyDigest`, `set/clearDetectedPatterns`
- Scenes: `create/update/deleteRecoveryScene`, `getRecoveryScene`, `getAll/getActiveRecoveryScenes`, `activateScene`, `completeSceneAction`, `recordSceneOutcome`, `getScenesForTime`, `getScenesForContext`
- Sponsor: `generateSponsorCode`, `connectToSponsor`, `acceptConnection`, `revokeConnection`, `getActiveRelationships`, `getRelationshipByCode`, `shareItem`, `revokeSharing`, `getSharedItems`, `isItemShared`, `getSharedItemsForItem`, `markSharedItemViewed`, `sendSponsorMessage`, `getMessages`, `markMessageRead`, `generateWeeklySummary`, `sendSummaryToSponsor`
- Risk/JITAI: `detectRiskSignals`, `dismissRiskSignal`, `actOnRiskSignal`, `recordInterventionFeedback`, `create/update/deleteJITAIRule`, `getActiveJITAIRules`, `updateRuleEffectiveness`, `getPersonalizedSuggestions`
- Coping tools: `recordToolUsage`, `recordToolOutcome`, `getToolUsage`, `getRecentToolUsage`, `calculateToolEffectiveness`, `updateAllEffectiveness`, `getRecommendedTools`, `getPersonalPlaybook`
- Safety plan: `create/update/get/deleteSafetyPlan`, `activateSafetyPlan`, `completeSafetyPlanAction`, `contactSafetyPlanPerson`, `recordSafetyPlanOutcome`
- Meetings: `setBMLTConfig`, `setMeetingCache`, `getCachedMeetings`, `add/removeFavoriteMeeting`, `isFavoriteMeeting`, `setMeetingReminder`, `getFavoriteMeetings`, `getMeetingsWithReminders`, `updateMeetingSearchFilters`

## UI (`@/components/ui/*`, class strings copied from the bundle)
accordion, alert, alert-dialog, badge, button (`buttonVariants`; every click vibrates), card, checkbox, collapsible, command (cmdk), dialog, drawer (vaul), dropdown-menu, input, label, progress, radio-group, scroll-area, select, separator, sheet, skeleton (`variant`), slider, switch, tabs, textarea, toast, toaster, tooltip.
- Toasts: `useToast()` / `toast()` from `@/hooks/use-toast` (at most 1 toast at a time).
- Shared component: `@/components/MilestoneDialog`.

## Helpers (`@/lib/*`)
- `utils` (`cn`), `haptics`
- `time`: `formatDateTime`, `getTodayDateKey`, `detectTimezone`
- `export`: JSON or AES-GCM encrypted backup, `decryptData`, `exportStepAnswers`
- `content-loader`: steps and worksheets from `/content`
- `achievements`: milestones, `loadAchievements`, `checkNewAchievements`, rarity helpers
- `points`: `DEFAULT_REWARDS`
- `streaks`, `risk-signals` (`getRiskSignalExplanation`, detection), `coping-tools`
- `voice`: speech recognition and recording
- `location`: geolocation and distance
- `storage`, `service-worker`, `theme`, `native` (auth query removed: App gates on store hydration)

## Conventions for page agents
1. Edit only `src/pages/<Name>.tsx` and new files under `src/components/<feature>/`. Keep `export default`.
2. Read the store with a selector per field or action: `useRecoveryStore((s) => s.addJournalEntry)`. Never call `setState` from pages.
   Never return a fresh array or object from a selector (`(s) => s.getJournalEntries()` loops forever in zustand 5).
   Select the getter and call it in render, derive from raw fields with `useMemo`, or use `useShallow`.
3. Get the original markup from `docs/reference/pretty/<Name>-*.js`. Copy class strings and `data-testid`s exactly, and keep the original text.
4. Use the ui primitives and `@/lib` helpers listed above rather than re-implementing them. Icons come from `lucide-react`; 1.x aliases such as `CircleAlert` and `BookMarked` exist.
5. Types: you may add optional fields to `store/types.ts`. Don't rename fields or change the persisted shape.
6. No `any`, no `as` casts, `import type` for types. Before handing back, run `pnpm build`; it must pass.
7. The page wrapper adds no padding. Each page sets its own (the original uses `pb-8`). The bottom nav is fixed, and its bottom padding uses `env(safe-area-inset-bottom)`.
