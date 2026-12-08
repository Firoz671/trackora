# Trackora decisions

This document records the product and architecture decisions that shaped
Trackora. Items D1–D14 were approved before implementation; the amendments at
the end capture later changes without rewriting history.

## Approved decisions

| ID  | Decision                                        | Implemented behavior                                                                                                                                                                                                                   |
| --- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Use `@dnd-kit/core` for drag and drop           | The pipeline supports pointer, touch, and keyboard dragging, plus a visible status menu on every card. The menu is a complete fallback, not a hidden accessibility patch.                                                                |
| D2  | Use Vitest, Testing Library, and Playwright     | Unit/component tests run in jsdom. Playwright covers the critical journeys in Chromium at desktop and mobile sizes. Axe checks every main route in light and dark themes.                                                               |
| D3  | Use shadcn/Base UI primitives                   | Dialogs, sheets, menus, selects, tables, avatars, alerts, switches, tooltips, skeletons, and toasts share the Base UI base. No parallel component system was introduced.                                                                |
| D4  | Seed a demo workspace on first run              | Fourteen fictional applications and nine interviews load on first visit. A sample-data notice explains the state; “Start fresh” clears the records without ever re-seeding on reload.                                                   |
| D5  | Replace-only import                             | JSON imports are fully validated, previewed, and confirmed before an atomic replace. There is no merge. Failed validation leaves the current workspace untouched.                                                                       |
| D6  | Store the theme in preferences                  | A blocking pre-paint script reads the persisted payload and applies `.dark` plus `color-scheme` before paint. The custom provider keeps system changes in sync without `next-themes`.                                                   |
| D7  | App Router route group with dialogs for CRUD    | `/` is the dashboard. Primary routes live under `src/app/(app)`. Create, edit, delete, and import flows are dialogs so the list or detail context is preserved.                                                                         |
| D8  | Store interviews as a separate collection       | Interviews link to applications by `applicationId`. Deleting an application cascades to its interviews. Global interview views and analytics derive from the same collection.                                                           |
| D9  | Funnel counts mean “ever reached”                | Counts are cumulative across the positive stages. Rejected is not a funnel stage, but an application that reached a stage before rejection still counts for that stage.                                                                  |
| D10 | Use date-only values for applied dates          | `appliedAt` is a local `yyyy-MM-dd` value. Interview times and audit timestamps are ISO instants rendered in local time.                                                                                                                 |
| D11 | Support current evergreen browsers              | The app targets the latest two stable versions of Chrome, Edge, Firefox, and Safari, plus modern mobile Safari and Chrome. Local storage and modern React are required. No Internet Explorer support.                                     |
| D12 | Keep v1 focused                                 | No backend, auth, resume upload, AI, calendar sync, notifications, i18n, avatar upload, system notifications, PDF export, or virtualization. CSV export was added later (see amendment A1).                                             |
| D13 | Use a substantial but fictional seed            | Fourteen applications cover all six statuses and nine interviews cover pending, passed, failed, and cancelled outcomes. Companies, URLs, and the profile are clearly fictional.                                                          |
| D14 | Use the Trackora identity                       | The name, “Your career, in control.” tagline, indigo track monogram, Inter UI text, and documented indigo/navy palette are used consistently in the app, metadata, icons, and social image.                                               |

## Phase V amendments

### A1. CSV export was added

D12 originally listed CSV export as a non-goal. Phase IV requirements explicitly
asked for separate applications and interviews CSV downloads, so the later
requirement amended D12. CSV is export-only; import remains JSON-only. Cells are
escaped and formula-prefixed where needed.

### A2. The long range is “this year”

The early plan described a 365-day range. The implemented range is the current
local calendar year (`range=year`) alongside 30 days, 90 days, and all time. This
matches the analytics toolbar and avoids a floating window that crosses year
boundaries without saying so.

### A3. The export envelope uses top-level records

The plan sketch grouped records under `data`. The shipped envelope is
self-describing at the top level:

```json
{
  "app": "trackora",
  "appVersion": "0.1.0",
  "schemaVersion": 1,
  "exportedAt": "2026-12-02T09:00:00.000Z",
  "applications": [],
  "interviews": [],
  "profile": {},
  "preferences": {}
}
```

The Zod envelope schema is the source of truth. The import path accepts the
current shape and normalizes the documented version `0` placeholder. Newer
schemas are rejected instead of guessed at.

### A4. `defaultView` was removed

The preference was never wired to a real view switch, so keeping it would have
been dead UI. Phase V removed it from the domain type, defaults, validation,
settings UI, exports, and tests. The Zod import schema strips the legacy key, so
old exports and old persisted payloads still import without a storage-version
bump.

### A5. Page size and week start are real preferences

`pageSize` now controls the Applications page and its footer count. `weekStartsOn`
now changes weekly analytics buckets and the dashboard activity window. Both are
covered by tests so they cannot silently drift back into decorative settings.

### A6. `lastMutationAt` stays transient

Persisting it would change the persisted shape and require a storage-version
bump plus a migration. Phase V did not need the timestamp enough to justify that
cost. Settings continues to explain that it is not recorded after reload.

### A7. Storage versions are not bumped for cosmetic changes

The same persisted version `1` remains valid after removing `defaultView`
because the parser strips unknown legacy keys and no stored record changes
shape. A real schema change must add an explicit migration and fixture tests
before raising `STORAGE_VERSION`.

### A8. Import backup is in-session only

The previous workspace is kept in memory until reload so the user can undo a
replace. It is intentionally not persisted: a second full workspace would double
local-storage usage and create a second source of truth.
