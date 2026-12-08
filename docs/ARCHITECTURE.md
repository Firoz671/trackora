# Trackora architecture

Trackora is a single Next.js App Router application. The server renders a
static shell; all workspace data lives in the browser and is hydrated after
mount. There is no API, database, auth layer, or network sync.

## Runtime shape

```text
Next.js static route shell
        │
        ├── app/layout.tsx · metadata, fonts, pre-paint theme script
        │
        └── AppProviders
              ├── ThemeProvider · .dark, color-scheme, theme-color
              ├── StoreHydrator · deferred Zustand rehydration
              ├── route content · client feature views
              └── Toaster

Zustand store (persist)
  ├── applications slice · CRUD, status history, board order
  ├── interviews slice   · CRUD linked by applicationId
  ├── settings slice     · profile, preferences, clear/import/seed
  └── meta slice         · hydration, storage warnings, demo state

localStorage `trackora.store.v1`  ── Zod validation ──> persisted state
localStorage `trackora.store.v1.backup` ── corrupt payload snapshot
```

## Routes

| Route                   | Responsibility                                                                 |
| ----------------------- | ------------------------------------------------------------------------------ |
| `/`                     | Dashboard metrics, weekly activity, recent applications, next interviews        |
| `/applications`         | Search, filters, sort, pagination, create/edit/delete, shareable URL state      |
| `/applications/[id]`    | Full application story, status history, linked interviews, edit/delete actions  |
| `/pipeline`             | Six-stage board with pointer/touch/keyboard drag and a status-menu fallback     |
| `/interviews`           | Upcoming and past conversations, outcome updates, linked application context    |
| `/analytics`            | Range and granularity controls, funnel, rates, distributions, source breakdown  |
| `/settings`             | Profile, appearance, workspace summary, JSON/CSV export, import, sample, clear  |

Create and edit forms are dialogs. This keeps the list or detail context and
avoids draft-route state. The application detail route is partially prerendered
and resolves the record after hydration; an unknown ID renders the application
not-found state without reseeding or mutating the workspace.

## State and persistence

`src/store/trackora-store.ts` creates one Zustand store with four slices and the
`persist` middleware.

- `partialize` stores only applications, interviews, profile, preferences,
  `initialized`, and `isDemoData`. Transient UI state and `lastMutationAt` are not
  persisted.
- `skipHydration: true` means the server HTML and first client render agree.
  `StoreHydrator` calls `hydrateTrackoraStore` after mount.
- Persisted payloads carry version `1`. The parser validates the shape with Zod,
  normalizes legacy keys, and rejects newer storage versions with a recovery
  message instead of guessing.
- A corrupt payload is copied to `trackora.store.v1.backup` before the store
  starts empty. Recovery never silently reseeds the workspace.
- If storage is blocked, the store runs in memory for the tab and shows a
  persistent warning. If storage is readable but not writable, edits remain
  available with a read-only warning.
- First run is the only path that seeds demo data. Clearing the workspace sets
  `initialized: true`, so reloads stay empty.

## Domain and date semantics

Applications and interviews are separate top-level collections. Interviews
reference an application through `applicationId`; deleting an application
cascades to its interviews. Status changes are append-only entries in
`statusHistory`, which lets the funnel and rates answer “ever reached?” rather
than only “where is it now?”.

Date rules follow D10:

- `appliedAt` is a local date-only `yyyy-MM-dd` string.
- Interview `scheduledAt` and audit fields are ISO instants rendered in the
  viewer's local timezone.
- Analytics range boundaries are local calendar days. Future-dated records are
  excluded.

## Import and export

The JSON export is a self-describing envelope with `app`, `appVersion`,
`schemaVersion`, `exportedAt`, applications, interviews, profile, and
preferences. The envelope schema is the contract; CSV exports are convenience
views and are never imported.

Import is replace-only and atomic:

1. Check extension, 5 MB size limit, and readable text.
2. Parse JSON and validate the envelope marker, version, required fields, and
   record shapes with the same Zod schemas used for persistence.
3. Check unique application/interview IDs and interview references.
4. Show a preview with counts, export date, app version, schema, and profile.
5. On confirmation, replace the workspace and keep the previous workspace in
   memory for an in-session undo.

Any validation failure stops before the store is touched. Newer schema versions
are rejected. The version `0` placeholder is normalized to `1`; no real v0
workspace is known to exist. A future schema change requires a real migration
and fixture tests before `STORAGE_VERSION` moves.

## Analytics

Analytics are derived, never stored. `src/lib/analytics.ts` builds the selected
window, filters applications by `appliedAt` and interviews by `scheduledAt`, and
then computes rates, the cumulative funnel, time buckets, status distribution,
employment/work-mode breakdowns, source normalization, and insight copy.
Percentages round to one decimal and return zero for a zero denominator. The
dashboard and analytics route share selectors such as offer count so the
definitions cannot diverge.

Charts are client-only and loaded with `next/dynamic` with skeleton fallbacks.
They are presentation layers over the same pure functions covered by unit tests.

## UI and accessibility

- The app shell provides a skip link, desktop sidebar, tablet rail, mobile
  sheet, top bar, and one `h1` per page.
- shadcn/Base UI primitives provide focus management for dialogs, menus, selects,
  and alerts. Base UI `render` props are used instead of Radix `asChild`.
- The theme is a custom provider plus a blocking head script. It applies the
  persisted choice before paint, listens for system changes, and updates the
  theme-color metadata.
- Status is never conveyed by color alone: labels, icons, and text descriptions
  accompany every badge.
- Reduced motion, 320 px reflow, 200% zoom equivalent, visible focus, and
  light/dark contrast are covered by Playwright checks.
- Axe runs on every primary route, the application detail, unknown routes,
  both themes, and both viewports. Serious and critical violations fail the
  suite.

## Testing

| Layer          | Tool                                         | Scope                                                                 |
| -------------- | -------------------------------------------- | --------------------------------------------------------------------- |
| Unit           | Vitest                                       | Dates, validation, filtering, sorting, analytics, import/export, seed |
| Component      | Vitest + Testing Library + user-event        | Dialogs, forms, tables, boards, settings, error boundary              |
| Store          | Vitest                                       | CRUD, cascade deletes, migrations, hydration, preferences, clear      |
| End-to-end     | Playwright (Chromium, desktop + mobile)      | Critical journeys, persistence, recovery, URL state, themes           |
| Accessibility  | `@axe-core/playwright`                       | Every route × light/dark × desktop/mobile                             |

Playwright runs against a production build on port 3100. Tests seed storage
through `addInitScript` with a valid persisted payload and use a fixed clock, so
they are deterministic and do not depend on real dates. The default `npm run
check` remains lint + typecheck + unit tests + build; `npm run check:all` adds
end-to-end tests.

## Performance and deployment

All primary routes are static or partially prerendered; there is no server data
fetch. Recharts is split behind dynamic imports. Fonts are limited to Inter and
Geist Mono through `next/font`.

Deployment uses the standard Next.js Node runtime:

```bash
npm ci
npm run build
npm run start
```

`NEXT_PUBLIC_SITE_URL` is optional and only affects absolute metadata URLs
(Open Graph and Twitter images/links). Without it, metadata falls back to
`http://localhost:3000`. No secrets or server environment variables are
required. Security headers are set in `next.config.ts`; CSP is intentionally not
enabled because the pre-paint theme script and Next.js runtime rely on inline
bootstrapping. See `TRACKORA_PHASE_5_REPORT.md` for the release audit details.

## Deliberate boundaries

No backend, accounts, auth, resume upload, AI, calendar sync, notifications,
i18n, avatar upload, PDF export, merge import, or virtualization. CSV is
export-only. Local storage is the only source of truth, so the app is
single-browser by design; cross-tab synchronization is not implemented.
