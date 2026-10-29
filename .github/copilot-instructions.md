# Copilot instructions for Nexo

## Project commands

This is a React 18 + Vite application using JavaScript/JSX and ES modules.

- Install dependencies: `npm install`
- Start the development server: `npm run dev`
- Build the production/PWA bundle: `npm run build`
- Preview the production build: `npm run preview`
- Run the targeted contract verification: `npm run verify:27.7`
- Run the beta verification checks: `npm run verify:beta`
- Run the complete test suite: `npx vitest run`
- Run one test file: `npx vitest run src/lib/focusClock.test.js`
- Run one test by name: `npx vitest run -t "pauses without counting time away"`
- Run the repository Node contract tests: `node --test tests/*.test.mjs`
- Run one Node contract test file: `node --test tests/community34_13.test.mjs`
- Run the push-service tests: `npm --prefix server test`
- Run one push-service test file: `node --test server/pushPolicy.test.mjs`
- Check patch whitespace: `git diff --check`

Vitest is configured in `vite.config.js` with the `happy-dom` environment and discovers `src/**/*.test.js`; the separate `tests/*.test.mjs` suite uses Node's built-in test runner. The push service has its own `server/package.json`; install and start it with `npm --prefix server install` and `npm --prefix server start` when working on `/api/push`. There is no lint script or lint configuration in `package.json`; do not invent a lint command.

## Architecture

- `src/main.jsx` registers the service worker and mounts `AccountWorkspace` under `React.StrictMode`. `src/components/AccountWorkspace32_3_3.jsx` verifies the optional Supabase session, activates the account storage scope, and only then mounts `NexoProvider` and `App`.
- `src/App.jsx` maps the four tabs (`Foco`, `Regras`, `Notas`, `Vagas`) to page components and owns only tab selection and global toast display.
- `src/store/NexoContext.jsx` is the shared application state boundary. It owns rules, sessions, jobs, saved jobs, sound settings, the persisted focus timer, focus cycles, rule-event history, and toast notices. Use `useNexo()` for state or actions shared across pages.
- `src/lib/supabaseClient.js` only creates a client when both `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are valid. Account and community-job features build on this optional client; the app must remain usable in the guest workspace when it is absent.
- `src/hooks/useStored.js` is the scoped persistence adapter. It reads and serializes values through `scopedStorage()` under the `nexo_<key>` namespace and records local changes for sync. Standalone page settings such as custom goals and focus modes use this hook directly; shared domain state is normally exposed through `NexoContext`.
- `src/lib/focusClock.js` contains pure timer calculations. The timer persists `seconds`, `elapsed`, `endAt`, `totalDuration`, `running`, `paused`, and `finished`; running time is reconciled from an absolute `endAt`, not accumulated from interval ticks. Pausing must preserve effective elapsed time and exclude wall-clock time while paused.
- `src/lib/focusCycle.js` contains pure focus-cycle rules: valid breaks are 1–60 minutes, and a focus is counted only when a session with positive effective duration is registered. Breaks are manually started and do not become productivity sessions.
- `src/pages/Focus.jsx` coordinates the focus UI, session registration, focus-start/focus-end rule events, pending rule prompts, custom focus modes/goals, and focus-cycle controls. Keep timer mechanics in `focusClock.js` and shared persistence/actions in the context rather than duplicating them in the page.
- `src/models/` contains pure domain functions for sessions, habits/rules, jobs, and sounds. Their tests live beside them in `__tests__` directories. `src/models/habit.js` is the source of truth for rule validation, matching, event de-duplication, pending-event ordering, and the 300-event history limit.
- `src/lib/backup.js` defines the backup whitelist and validates each stored value shape. `src/components/DataManagement.jsx` is the UI for JSON export/import and clearing all `nexo_*` data. Add a new persisted feature to both the storage usage and `BACKUP_KEYS`/validation when appropriate.
- `src/lib/accountStorage32_3_3.js` owns the active guest/account storage scope. Do not read or write account data directly through unscoped `localStorage` when `useStored` or `scopedStorage()` can be used.
- `src/pages/Diary.jsx` reads persisted sessions and derives weekly statistics through `src/lib/analytics.js`; sessions can be edited or deleted but are never written by the break timer.
- `src/pages/Habits.jsx` owns rule form state and editing/deletion UI, while rule creation/update/validation remains in the habit model and context.
- `src/styles/main.css` is the global stylesheet entry; it only `@import`s `mainBase.css`, `focusSettingsDrawer.css` and `mainRest.css` in that order (cascade order matters; keep it). Components use semantic class names rather than CSS modules or utility classes.
- `vite.config.js` also configures `vite-plugin-pwa`; `public/logo.png` is a PWA asset and the production build generates `dist/` artifacts. Do not hand-edit generated files in `dist/`.
- The Vite dev and preview servers proxy `/api/push` to the local push service at `127.0.0.1:8787`; preserve this same-origin path when changing push integration code. `server/index.mjs` is a separate Node Web Push service with its own environment requirements and tests.
- The scripts under `scripts/` are grouped by purpose (`audit`, `checks`, `probes`, `release`, `maintenance`, and `tools`). Run the relevant audit in dry-run mode before moving or archiving installer scripts.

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
- Supabase is optional at runtime. Preserve the guest/local-first path when changing authentication, account storage, public job data, or push features; transient remote failures should not prevent core focus and diary usage. Account-bound asynchronous work must re-check the verified identity boundary after remote calls.
- `public/patch` is ignored by Git and is used as a temporary/reference patch area; runtime changes belong under `src/`, not in that ignored directory.
- Keep core focus, diary, and rule behavior local-first. The product still treats local rules as simulated behaviors and does not use them to control the operating system, Spotify, or external devices.

## Edições rápidas / ajustes visuais

- Em ajustes visuais/CSS, NÃO rodar build nem testes; apenas editar os arquivos, salvo pedido explícito.
- Responder de forma curta, em português.
- Estilos globais: `src/styles/main.css` importa `mainBase.css`, `focusSettingsDrawer.css` e `mainRest.css` (nessa ordem). As regras do drawer de ajustar focos (`.focus-settings-modal.dialog-drawer ...`) ficam em `focusSettingsDrawer.css` e sobrescrevem regras base como `.focus-settings-actions` em `mainBase.css`. Antes de editar, usar grep para achar todas as regras que casam com o seletor e evitar conflitos de especificidade. Não refatorar `main.css`.
- Estrutura do drawer: `FocusSettingsDialog.jsx`, `DurationStepper.jsx` (duas linhas de 38px) e `Modal.jsx`.
- Preferir as ferramentas edit/create em vez de scripts python/sed.
- Para validar visualmente, usar o dev server (`npm run dev`) com HMR e o Playwright MCP (`.mcp.json`) em vez de build.
