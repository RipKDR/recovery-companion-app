---
name: web-e2e-testing
description: Use when adding or running browser end-to-end tests for Recovery Companion's React and Vite app.
---

# Browser end-to-end testing

- Use the runner that exists: `scripts/run-browser.mjs` runs `scripts/check-<name>.mjs` suites with `playwright-core` against the built app. Build first, then name the suites you need. Add a new suite to its `defaults` list. Do not install another test framework.
- Prefer a few stable user-flow checks over implementation-detail assertions. Cover the web fallback and narrow mobile viewports for relevant flows.
- Keep fixtures synthetic. Never use real recovery histories, journal entries, contacts, sponsor messages, or personal location data in tests, screenshots, traces, or artifacts.
- For offline-sensitive behavior, explicitly test the offline state and restore network connectivity after the check.
- Do not let tests send sponsor messages, create external records, or make other irreversible network requests.
- Use accessible roles and labels for locators where possible; avoid brittle selectors tied to styling or DOM structure.
- When a test fails, report the failure clearly rather than suppressing it or treating a failed request as an empty successful result.
