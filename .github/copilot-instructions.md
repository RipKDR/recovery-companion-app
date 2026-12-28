# Recovery Companion

## Project

- React 19, TypeScript 7, Vite, Tailwind CSS, Radix UI, Zustand, and Capacitor for iOS and Android.
- Use `pnpm`; preserve the existing stack and established patterns.
- The app is private and offline-first. Keep recovery data on-device unless a feature explicitly requires network access and the user has opted in.

## Working agreements

- Read nearby components, store slices, and utilities before changing behavior. Reuse existing Capacitor plugins and local-storage abstractions.
- Prefer small, accessible mobile-first changes. Keep offline, loading, empty, and error states intentional for any affected flow.
- Do not add analytics, ads, tracking, or dependencies without a clear user benefit and explicit opt-in where data leaves the device.
- Treat recovery history, journal entries, contacts, and sponsor communications as highly sensitive. Never expose them in logs, URLs, analytics, or unencrypted backups.
- Do not present the app or AI features as medical care or as a substitute for meetings, a sponsor, or emergency services.
- Do not edit `.env.local` or generated build output.

## Validation

- Run `pnpm check:fast` for application changes: types, lint, self-checks and a build. It has no browser coverage.
- Then run the browser suites the change affects, for example `node scripts/run-browser.mjs plans rounds`. `pnpm check:full` runs everything. `README.md` gives examples; the whole list is `defaults` in `scripts/run-browser.mjs`.
- There is no `test` script. Say which checks ran and which did not.
- For native behavior, verify both platform-specific implications and the web fallback when practical.

## Relevant skills

- Use `react-capacitor-engineering` for React, TypeScript, UI, store, or native bridge changes.
- Use `offline-first-mobile` for persistence, sync, notifications, or network-dependent flows.
- Use `recovery-privacy-safety` for recovery-related content, user data, AI, or safety behavior.
- Use `mobile-accessibility` for UI, interaction, motion, and assistive-technology work.
- Use `web-e2e-testing` when adding or running browser-based end-to-end tests.
