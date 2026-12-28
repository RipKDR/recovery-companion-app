# Page agent brief (shared by all screen builders)

> **Archive.** This was for the first rebuild of the old app, which is finished. Do not follow it for current work: start with `PRODUCT.md` and `.github/copilot-instructions.md`.

Goal: rebuild assigned screens of the live app https://12-step-companion.vercel.app as clean, readable TSX that looks and behaves IDENTICALLY to the original. It's the user's own app, a from-scratch rewrite.

Project root: C:/Users/harri/Documents/repos/recovery-companion-app

## Read first
- docs/FOUNDATION.md: the store API, UI kit, helpers and conventions. Follow it strictly.
- The original source for your screens (prettified minified): docs/reference/pretty/<Chunk>-*.js. Port the logic, copy, class strings, icons, animations and edge cases exactly. Grep for what you need; read in ranges, not the whole file at once if it's huge. Ignore vendor code bundled inside a chunk (e.g. markdown or remark libs in AISponsor); use an equivalent existing dep, or report it.
- Reference screenshots (390px phone width): docs/reference/screens/<NN-name>.png. View the ones for your screens with the Read tool. They are the visual truth.
- docs/reference/SPEC.md may appear while you work (a crawler is writing it). Use it if present.
- Static content lives in public/content/*.json. Load it via src/lib/content-loader (or fetch the same paths as the original).

## Rules
- Write ONLY in: src/pages/<YourPage>.tsx and src/components/<your-page-kebab>/** (new files). Other agents are editing other pages in parallel.
- Do NOT edit shared files: src/store/**, src/components/ui/**, src/lib/**, src/App.tsx, src/components/layout/**, package.json, tailwind.config.js, src/index.css. If you truly need a change there (a missing store action, a missing ui primitive, a new package), first check whether it already exists under another name. If not, implement a local equivalent inside your own folder, or list the exact change in your final report. Never run pnpm add.
- Match the original's component split where it helps readability; name things properly (no minified identifiers).
- Accessibility: keep the original's aria labels and test ids (data-testid) and keep controls keyboard-reachable.
- Native: tel:/sms:/mailto: links stay as plain hrefs (Capacitor opens them natively). Don't invent native code.
- Do NOT use the Playwright/browser tools (another agent owns the browser). Verify by typecheck and by reading screenshots.

## Verify before reporting
- Run `npx tsc --noEmit -p tsconfig.app.json` in the project root. Your files must have zero errors. Errors in files other agents own can be ignored; name them in the report.
- Self-review each screen against its screenshots: layout order, copy text, icons, colours, spacing, empty and filled states, dialogs.

## Final report (max 12 lines)
Screens done; any feature you could not port and why; exact shared-file changes needed (file + what); tsc result line for your files.
