# Trackora

**Your career, in control.**

Trackora is a calm, local-first workspace for running a job search without
spreadsheet drift. Track applications, move roles through a pipeline, schedule
interviews, and read honest analytics — all in one private app with no account,
backend, analytics script, or network sync.

**Live demo:** https://trackora-mu.vercel.app/ 

[![Trackora dashboard in light mode](docs/screenshots/dashboard-light.jpg)](docs/screenshots/dashboard-light.jpg)

## Why Trackora

Most job-search tools ask you to trust a third party with your career data.
Trackora takes the opposite approach: the browser is the database. Everything is
stored locally and exportable as a versioned JSON backup, and the app works
without a backend after it loads. The interface is deliberately calm — useful
density, clear hierarchy, and no gamified noise.

## Features

- **Dashboard** — total, active, upcoming interview, and offer metrics; an
  eight-week activity chart; recent applications; next interviews.
- **Applications** — search, status/type/work-mode filters, four sort orders,
  pagination, and URL-backed view state that can be shared or bookmarked.
  Create, edit, and delete from accessible dialogs; open any role for its full
  story and status history.
- **Pipeline** — a six-stage board with pointer, touch, and keyboard drag and
  drop, plus a status menu on every card as a complete fallback.
- **Interviews** — schedule, edit, reschedule, update outcomes, and delete.
  Interviews are linked to applications; deleting an application cascades to
  its interviews.
- **Analytics** — 30-day, 90-day, calendar-year, and all-time ranges with weekly
  or monthly granularity. Response/interview/offer/rejection rates, a cumulative
  funnel, time series, status/employment/work-mode distributions, source
  breakdown, and plain-language insights.
- **Settings** — profile, light/dark/system theme, week start, page size, JSON
  backup and restore, CSV exports, sample-data restore, and clear-workspace.
- **Private by default** — local storage only, no network calls for workspace
  data, no account, and no tracking.
- **Accessible** — keyboard paths for every flow, one `h1` per page, visible
  focus, reduced-motion support, 320 px reflow, and light/dark contrast checked
  with axe.

## Screenshots

| Dashboard                                            | Analytics                                            |
| ---------------------------------------------------- | ---------------------------------------------------- |
| ![Dashboard light](docs/screenshots/dashboard-light.jpg) | ![Analytics dark](docs/screenshots/analytics-dark.jpg) |

| Pipeline                                             | Mobile                                               |
| ---------------------------------------------------- | ---------------------------------------------------- |
| ![Pipeline dark](docs/screenshots/pipeline-dark.jpg) | ![Mobile dashboard](docs/screenshots/mobile-dashboard-light.jpg) |

The full set, including every primary route in light and dark themes, lives in
[`docs/screenshots/`](docs/screenshots/).

## Stack

- [Next.js 16](https://nextjs.org) App Router, Cache Components, React Compiler
- [React 19](https://react.dev) and [TypeScript](https://www.typescriptlang.org)
  in strict mode
- [Tailwind CSS 4](https://tailwindcss.com) with shadcn/Base UI primitives
- [Zustand](https://zustand.docs.pmnd.rs) `persist` for the local workspace
- [Zod](https://zod.dev) for forms, persistence, and import envelopes
- [Recharts](https://recharts.org) for analytics charts, loaded dynamically
- [dnd-kit](https://dndkit.com) for the accessible pipeline
- [date-fns](https://date-fns.org) for date-only and instant semantics
- [Vitest](https://vitest.dev), Testing Library, [Playwright](https://playwright.dev),
  and [axe-core](https://github.com/dequelabs/axe-core) for tests
- Inter and Geist Mono via `next/font`

## Getting started

Requires Node.js **20.9+** and npm **10+**.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). On the first visit Trackora
seeds fourteen fictional applications and nine interviews so every screen has
something meaningful to show. Use **Start fresh** in the sample-data banner, or
**Clear workspace** in Settings, to remove the sample records. Clearing never
re-seeds on reload.

### Scripts

| Command                 | What it does                                            |
| ----------------------- | ------------------------------------------------------- |
| `npm run dev`           | Development server                                      |
| `npm run build`         | Production build                                        |
| `npm run start`         | Serve the production build                              |
| `npm run lint`          | ESLint                                                  |
| `npm run typecheck`     | TypeScript without emit                                 |
| `npm test`              | Vitest unit/component suite                             |
| `npm run test:watch`    | Vitest watch mode                                       |
| `npm run test:coverage` | Vitest with V8 coverage in `coverage/`                  |
| `npm run test:e2e`      | Playwright against a production build on port 3100      |
| `npm run test:e2e:ui`   | Interactive Playwright UI                               |
| `npm run check`         | Lint, typecheck, tests, production build                |
| `npm run check:all`     | `check` plus Playwright                                 |

The first `test:e2e` run builds the app and starts it on port 3100. Chromium is
the supported E2E browser; install it with `npx playwright install chromium` if
needed. Reports are written to `playwright-report/` and ignored by git.

Maintainer utilities live in `scripts/`: `capture-screenshots.mjs` and
`smoke-responsive.mjs` expect a production server on `TRACKORA_URL` (default
`http://127.0.0.1:3100`), `benchmark-workspace.mjs` measures a 1,000-application
workspace, and `make-brand-assets.mjs` regenerates the icon and social image.

## Data, privacy, and backups

Trackora stores one JSON payload under `trackora.store.v1`. If the saved payload
is corrupt, a copy is written to `trackora.store.v1.backup` and the app starts
empty with a recovery message instead of silently reseeding. If local storage is
blocked, the app continues in memory for the tab and warns that changes will not
survive a reload.

Exports are self-describing:

```json
{
  "app": "trackora",
  "appVersion": "0.1.0",
  "schemaVersion": 1,
  "exportedAt": "2026-12-02T09:00:00.000Z",
  "applications": [],
  "interviews": [],
  "profile": { "name": "", "email": "", "headline": "" },
  "preferences": {
    "theme": "system",
    "weekStartsOn": 1,
    "pageSize": 25,
    "demoBannerDismissed": false
  }
}
```

Import is **replace-only**: the file is checked for type, size, JSON validity,
envelope fields, schema version, record shapes, unique IDs, and interview
references before anything changes. A preview and explicit confirmation follow.
Failed imports leave the workspace untouched. Newer schema versions are rejected;
the documented version `0` placeholder normalizes to `1`. Legacy exports that
still contain the removed `defaultView` preference import cleanly because the
schema strips that key. A future stored-shape change requires an explicit
migration and a `STORAGE_VERSION` bump.

CSV exports for applications and interviews are convenience views and cannot be
imported. Formula-leading cells are prefixed for spreadsheet safety.

## Metric definitions

Metrics are derived from the selected range and never stored. Percentages are
rounded to one decimal and return zero when the denominator is zero.

| Metric             | Definition                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Range              | 30 days = today plus the previous 29; 90 days = today plus the previous 89; this year = local calendar year through today; all time = no lower bound through today. Future records are excluded. |
| Applications       | Filtered by local date-only `appliedAt`.                                                                                       |
| Interviews         | Filtered by `scheduledAt` instants rendered in local time.                                                                     |
| Response rate      | Applications with at least one status-history change away from `applied`, divided by applications in range.                    |
| Interview rate     | Applications that ever reached `interview`, `technical-test`, or `offer`, divided by applications in range.                    |
| Offer rate         | Applications that ever reached `offer`, divided by applications in range.                                                      |
| Rejection rate     | Applications that ever reached `rejected`, divided by applications in range. It can overlap with the offer rate.               |
| Average response   | Mean calendar days from `appliedAt` to the first non-`applied` status change; non-negative changes only.                       |
| Funnel             | Cumulative positive stages: `applied`, `screening`, `interview`, `technical-test`, `offer`. Reaching a later stage counts for every earlier stage. Rejected is not a stage. |
| Status distribution| Current status counts for applications in range.                                                                               |
| Time series        | Local week/month buckets from the range start through today; applications by `appliedAt`, interviews by `scheduledAt`.          |
| Source breakdown   | Case-insensitive trimmed source labels; blanks become “Unknown”; top six sources plus “Other”.                                  |

## Architecture

```text
app/            routes, layout, metadata, error/not-found boundaries
components/     app shell, shared UI, shadcn/Base UI primitives
features/       dashboard, applications, pipeline, interviews, analytics, settings
hooks/          hydration, clock, reduced motion
lib/            constants, dates, format, seed, storage, validation, analytics
providers/      theme, hydration bridge, app providers
store/          Zustand slices, persistence, migrations, selectors
types/          domain and analytics contracts
```

The server renders a static shell. After mount, hydration validates the local
payload and the client views read from a single Zustand store. All workspace
records are separate top-level collections; interviews link to applications by
ID and cascade on delete. Analytics are pure functions over the same data, so
dashboard and analytics use shared definitions rather than divergent queries.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full design and
[`docs/DECISIONS.md`](docs/DECISIONS.md) for the approved decisions and
amendments.

## Accessibility and testing

Trackora targets WCAG 2.2 AA. The Playwright suite covers:

- first-run seeding, CRUD with reload persistence, URL search/filter/sort/page
  state, keyboard status changes, pointer drag, interview CRUD and cascade
- analytics URL range/granularity, export → clear → import round trip, rejected
  imports, corrupt/newer storage recovery, blocked storage, pre-paint theme
- unknown routes and unknown applications, 320 px reflow, 200% zoom equivalent,
  reduced motion, and keyboard navigation
- axe on every primary route, application detail, and unknown routes in light
  and dark themes at 1280×800 and 390×844; serious or critical violations fail

Unit tests cover the data layer, store actions, migrations, hydration, import/
export, validation, dates, filtering, sorting, and analytics definitions.
Component tests cover forms, dialogs, tables, the pipeline, settings, and the
error boundary.

## Deployment

Trackora needs a Node.js runtime for `next start`; it works on Vercel or any
host that supports Next.js 16.

```bash
npm ci
npm run build
npm run start
```

Optional:

```bash
# .env.local — absolute URL
NEXT_PUBLIC_SITE_URL=https://your-domain.example
```

This only affects absolute metadata URLs (Open Graph and Twitter). It is not
required, and the app never sends workspace data to a server. Security
headers are configured in `next.config.ts`. CSP is intentionally omitted because
the pre-paint theme script and Next.js inline bootstrap scripts would require a
nonce pipeline; see the Phase V report for the rationale.

## Limitations

- Local storage is per browser profile. There is no cross-device sync, account,
  or multi-user collaboration.
- Import is replace-only; there is no merge or selective restore.
- CSV is export-only.
- There are no notifications, calendar sync, resume uploads, or AI features.
- The persisted schema is versioned and rejects newer versions rather than
  guessing at their shape.

## License

Released under the [MIT License](./LICENSE).

## About

Built by **Firoz Al Mahmud** · https://firoz-al-mahmud-portfolio.vercel.app/

If you are reviewing Trackora for a role, start with the dashboard, open an
application detail, move a card on the pipeline, then try the export/import round
trip in Settings. The [Phase 5 report](TRACKORA_PHASE_5_REPORT.md) documents the
release audit, performance results, and verification counts.
