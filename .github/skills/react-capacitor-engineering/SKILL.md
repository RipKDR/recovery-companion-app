---
name: react-capacitor-engineering
description: Use when implementing or reviewing React, TypeScript, Vite, Tailwind, Zustand, or Capacitor changes in Recovery Companion.
---

# React and Capacitor engineering

- Follow the existing React 19 and TypeScript patterns; keep types explicit and avoid weakening them with `any`.
- Inspect related pages, components, store slices, and `src/lib` helpers before introducing a new abstraction.
- Reuse the existing Radix-based UI components and Tailwind conventions. Keep interactive layouts usable on small phone screens.
- Use existing Capacitor plugins and wrappers before considering another package or native implementation.
- Keep browser behavior functional when adding native capabilities; guard platform-specific APIs through the existing native helpers.
- Preserve state and navigation behavior outside the requested change. Keep changes focused and run `pnpm lint` and `pnpm build`.
