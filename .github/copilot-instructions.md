# Copilot instructions for Nexo

## Project commands

This is a React 18 + Vite application using JavaScript/JSX and ES modules.

- Install dependencies: `npm install`
- Start the development server: `npm run dev`
- Build the production/PWA bundle: `npm run build`
- Preview the production build: `npm run preview`
- Run the complete test suite: `npx vitest run`
- Run one test file: `npx vitest run src/lib/focusClock.test.js`
- Run one test by name: `npx vitest run -t "pauses without counting time away"`
- Check patch whitespace: `git diff --check`

Vitest is configured in `vite.config.js` with the `happy-dom` environment and discovers `src/**/*.test.js`. There is no lint script or lint configuration in `package.json`; do not invent a lint command.

## Architecture

- `src/main.jsx` registers the service worker and mounts the app under `React.StrictMode` and `NexoProvider`.
- `src/App.jsx` maps the four tabs (`Foco`, `Regras`, `Notas`, `Vagas`) to page components and owns only tab selection and global toast display.
- `src/store/NexoContext.jsx` is the shared application state boundary. It owns rules, sessions, jobs, saved jobs, sound settings, the persisted focus timer, focus cycles, rule-event history, and toast notices. Use `useNexo()` for state or actions shared across pages.
- `src/hooks/useStored.js` is the local persistence adapter. It serializes values to `localStorage` under the `nexo_<key>` namespace. Standalone page settings such as custom goals and focus modes use this hook directly; shared domain state is normally exposed through `NexoContext`.
- `src/lib/focusClock.js` contains pure timer calculations. The timer persists `seconds`, `elapsed`, `endAt`, `totalDuration`, `running`, `paused`, and `finished`; running time is reconciled from an absolute `endAt`, not accumulated from interval ticks. Pausing must preserve effective elapsed time and exclude wall-clock time while paused.
- `src/lib/focusCycle.js` contains pure focus-cycle rules: valid breaks are 1–60 minutes, and a focus is counted only when a session with positive effective duration is registered. Breaks are manually started and do not become productivity sessions.
- `src/pages/Focus.jsx` coordinates the focus UI, session registration, focus-start/focus-end rule events, pending rule prompts, custom focus modes/goals, and focus-cycle controls. Keep timer mechanics in `focusClock.js` and shared persistence/actions in the context rather than duplicating them in the page.
- `src/models/` contains pure domain functions for sessions, habits/rules, jobs, and sounds. Their tests live beside them in `__tests__` directories. `src/models/habit.js` is the source of truth for rule validation, matching, event de-duplication, pending-event ordering, and the 300-event history limit.
- `src/lib/backup.js` defines the backup whitelist and validates each stored value shape. `src/components/DataManagement.jsx` is the UI for JSON export/import and clearing all `nexo_*` data. Add a new persisted feature to both the storage usage and `BACKUP_KEYS`/validation when appropriate.
- `src/pages/Diary.jsx` reads persisted sessions and derives weekly statistics through `src/lib/analytics.js`; sessions can be edited or deleted but are never written by the break timer.
- `src/pages/Habits.jsx` owns rule form state and editing/deletion UI, while rule creation/update/validation remains in the habit model and context.
- `src/styles/main.css` is the single global stylesheet. Components generally use semantic class names from this file rather than CSS modules or utility classes.
- `vite.config.js` also configures `vite-plugin-pwa`; `public/logo.png` is a PWA asset and the production build generates `dist/` artifacts. Do not hand-edit generated files in `dist/`.

## Repository conventions

- Use React function components, hooks, and default exports for page/component modules. Use `.jsx` for React files and `.js` for pure logic/tests.
- Prefer pure helpers for validation and calculations, then call them from the context or page layer. Preserve existing error messages and throw on invalid domain/backup data instead of silently accepting it.
- Use functional React state updates when the next value depends on the previous value, especially for persisted arrays, timer state, rule events, sessions, and cycle counters.
- Keep local-storage keys in the existing bare-key form passed to `useStored`; the hook adds the `nexo_` prefix. Existing important keys include `rules`, `rule-events`, `sessions`, `jobs`, `saved`, `sound`, `focus-timer`, `focus-cycle`, `focus-goals`, and `focus-modes`.
- Focus rules are simulated local behaviors; they do not control the operating system, Spotify, or external devices. Preserve this boundary when adding triggers/actions.
- Rule updates must preserve the existing rule ID and enabled state. Time-based rules use `focus_elapsed`, an integer `afterMinutes` from 1 to 480, and a generated event ID containing the focus `sessionId` and rule ID so the rule fires once per session.
- Pending rule events use `status: 'shown'` until confirmed or dismissed, are displayed in creation order, and are persisted with a maximum history of 300 unique event IDs.
- Focus breaks must not dispatch focus-start/end/elapsed habit events, must not create diary sessions, and must remain resumable after a reload through the persisted timer state.
- When adding persisted fields, consider old or partial local-storage values and keep backup import/export compatible with the explicit schema in `src/lib/backup.js`.
- `public/patch` is ignored by Git and is used as a temporary/reference patch area; runtime changes belong under `src/`, not in that ignored directory.
- The README describes the product boundary: no backend, login, synchronization, external integrations, or real job application submission. Keep new functionality local-first unless the scope explicitly changes.
