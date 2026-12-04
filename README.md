# Trackora

**Your career, in control.**

Trackora is a calm, local-first workspace for managing job applications, interviews, and career momentum. Phase II delivers the branded foundation: a responsive dashboard shell, a typed domain model, seeded demo data, local persistence, light/dark/system themes, and read-only previews of the workspaces that arrive next.

Everything is stored in the browser. There is no account, backend, analytics script, or network sync.

## Phase II at a glance

- Branded marketing-level visual foundation using indigo `#635BEB`, navy `#101828`, and the `#F5F7FB` background
- Responsive app shell with a full sidebar at desktop, an icon rail at tablet, and a mobile sheet
- Dashboard with real metrics derived from the seeded workspace
- Local-first Zustand store with versioned persistence, deliberate hydration, migrations, and safe storage fallbacks
- Custom light/dark/system theme provider with a pre-paint theme script
- Fourteen fictional applications and nine interviews across all six statuses
- Dismissible sample-data banner and a deliberate “Start fresh” flow that never auto-reseeds
- Read-only previews for Applications, Pipeline, Interviews, Analytics, and Settings
- Vitest + Testing Library suite, typecheck, lint, coverage, and production build scripts

## Tech stack

- [Next.js 16](https://nextjs.org) App Router with Cache Components and React Compiler
- [React 19](https://react.dev)
- [TypeScript](https://www.typescriptlang.org) in strict mode
- [Tailwind CSS 4](https://tailwindcss.com)
- [Zustand](https://zustand.docs.pmnd.rs) with `persist`
- [Zod](https://zod.dev) for domain validation
- [Recharts](https://recharts.org) for the dashboard activity chart
- [Vitest](https://vitest.dev) + [Testing Library](https://testing-library.com)

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

On the first visit, Trackora seeds a fictional workspace so the dashboard can be explored immediately. Use **Start fresh** in the sample-data banner (or clear the workspace from Settings) to remove it.

## Scripts

| Command                 | What it does                                      |
| ----------------------- | ------------------------------------------------- |
| `npm run dev`           | Start the development server                      |
| `npm run build`         | Create an optimized production build              |
| `npm run start`         | Serve the production build                        |
| `npm run lint`          | Run ESLint                                        |
| `npm run typecheck`     | Run TypeScript without emitting files             |
| `npm test`              | Run the Vitest suite once                         |
| `npm run test:watch`    | Run Vitest in watch mode                          |
| `npm run test:coverage` | Run tests with a V8 coverage report in `coverage/` |
| `npm run check`         | Lint, typecheck, test, and build                  |

## Routes

| Route           | Phase II state                                                       |
| --------------- | -------------------------------------------------------------------- |
| `/`             | Functional dashboard over the local workspace                        |
| `/applications` | Read-only preview of the roles in the workspace                      |
| `/pipeline`     | Read-only stage board preview                                        |
| `/interviews`   | Read-only upcoming interviews and recent outcomes                    |
| `/analytics`    | Honest placeholder for outcome-aware analytics                        |
| `/settings`     | Functional appearance, workspace profile summary, and data controls   |

Full application CRUD, search, filtering, pagination, pipeline transitions, interview management, and deeper analytics are intentionally deferred to Phase III/IV.

## Local data and privacy

Trackora persists a single JSON payload under the `trackora.store.v1` local-storage key.

- The persisted shape is versioned and validated with Zod on rehydration.
- Corrupt saved data is backed up under `trackora.store.v1.backup` before the workspace is reset.
- Rehydration is deliberately deferred until after mount so server HTML and the first client render agree.
- Clearing the workspace keeps the theme preference and sets `initialized: true`, so sample data is never silently restored.
- If browser storage is unavailable, Trackora can continue in-memory for the current tab and shows a storage notice.

## Theme behavior

The appearance preference lives in the Zustand store (`light`, `dark`, or `system`). A blocking script in the document head applies the resolved theme before paint, and the custom `ThemeProvider` keeps the `<html>` class, `color-scheme`, and `theme-color` metadata in sync with system changes. `next-themes` is not used.

## Demo data

The seed includes deterministic IDs, relative dates, all six application statuses, nine interviews (pending, passed, failed, and cancelled), and a fictional profile for Alex Morgan. The generator validates its own output against the full domain schema before the workspace is used.

## Project structure

```text
src/
  app/                  Next.js routes, layout, error/loading/not-found
  components/
    layout/             Sidebar, topbar, navigation, theme/profile menus
    shared/             Brand, badges, headers, empty states, dialogs
    ui/                 shadcn/Base UI primitives
  features/
    analytics/          Phase IV preview
    applications/       Read-only applications preview
    dashboard/          Functional overview, charts, cards, empty state
    interviews/         Read-only interview preview
    pipeline/           Read-only board preview
    settings/           Appearance and local-data controls
  hooks/                Hydration, clock, reduced motion
  lib/                  Constants, dates, formatting, seed, storage, validation
  providers/            Theme, hydration bridge, app providers
  store/                Zustand store, slices, migrations, selectors
  types/                Domain and analytics contracts
```

## Status

Phase II is complete and intentionally stops here. Phase III will add the application and interview workspaces, full CRUD, search, filtering, sorting, pipeline transitions, and profile editing. See `TRACKORA_PHASE_2_REPORT.md` for the implementation report and manual test steps.
