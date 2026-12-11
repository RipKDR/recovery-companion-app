---
name: offline-first-mobile
description: Use when changing persistence, synchronization, notifications, meeting lookup, backups, or any network-dependent flow in Recovery Companion.
---

# Offline-first mobile behavior

- Treat local use as the default. Network access must be limited to features that need it and must not silently become a requirement for existing flows.
- Reuse the current storage and migration helpers. Preserve data across app updates and handle missing, stale, or partially migrated state deliberately.
- Give network-dependent features clear offline, loading, empty, and failure states; do not make a failed request look like a successful empty result.
- Avoid background synchronization or upload of recovery content without clear user consent and a documented privacy boundary.
- Use existing Capacitor notification, filesystem, and sharing integrations before adding packages.
- Validate the browser fallback and consider Android/iOS lifecycle behavior for native features.
