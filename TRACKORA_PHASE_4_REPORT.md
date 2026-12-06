# Trackora Phase IV Report

## Summary

Phase IV completes the local-first product loop: analytics derived from existing status history, versioned JSON backups, separate CSV exports, validated replace-only imports, a full settings surface, accessibility polish, and dependency cleanup.

Phase IV builds on Phase III commit `964d131`. It does not add Phase V functionality, server sync, authentication, AI features, calendar integration, notifications, merge import, or Kanban ordering.

## Features

### Analytics

`/analytics` now provides:

- A KPI strip for applications, response rate, interview rate, offer rate, rejection rate, average days to first response, and interviews in range.
- A range toolbar for 30 days, 90 days, this calendar year, and all time.
- A granularity toolbar for weekly and monthly buckets.
- Applications-and-interviews over time as a responsive composed chart.
- A cumulative pipeline funnel for applied, screening, interview, technical test, and offer.
- A current-status distribution donut chart.
- Employment type, work mode, and top-source breakdowns. Sources are grouped case-insensitively; the six largest are shown and the remainder are combined into "Other".
- Short written insights for interview rate, offer rate, average first response, the strongest source, and interviews in the next 14 days.
- Responsive Recharts containers, shared chart tokens, custom tooltips, dynamic chart loading with skeletons, and empty states for both an empty workspace and a range with no matching records.
- A "View as table" disclosure with a screen-reader caption for every Recharts chart, so the same data is available without reading the SVG.
- URL-synced `range` and `granularity` parameters. Defaults are `range=90d` and `granularity=week`; changing either control uses `router.replace` with `scroll: false`.

The analytics layer reuses existing shared selectors rather than duplicating definitions:

- `hasEverReachedStatus` and `getOfferCount` from `src/lib/dashboard.ts`.
- `getStatusDistribution` from `src/lib/dashboard.ts`.
- `isUpcoming` and local date helpers from `src/lib/dates.ts`.
- `STATUS_META`, `EMPLOYMENT_TYPE_META`, and `WORK_MODE_META` from `src/lib/constants.ts`.

### Export

The settings data panel offers:

- **Export JSON**: a complete, versioned backup of applications, interviews, profile, and preferences.
- **Applications CSV**: one row per application.
- **Interviews CSV**: one row per interview, including the linked application company and role.

Export files are named with the local date:

- `trackora-backup-YYYY-MM-DD.json`
- `trackora-applications-YYYY-MM-DD.csv`
- `trackora-interviews-YYYY-MM-DD.csv`

Downloads use a `Blob` and an object URL, click a temporary anchor, and revoke the object URL in a `finally` block. Export does not read or write browser storage after mount, so it works when storage is blocked or read-only.

CSV protection:

- Values containing quotes, commas, CR, or LF are quoted, and embedded quotes are doubled.
- Text beginning with `=`, `+`, `-`, `@`, tab, or carriage return is prefixed with an apostrophe to prevent spreadsheet formula execution.
- Rows use CRLF line endings and a final trailing CRLF.

### Import

Import is intentionally replace-only (binding decision D5). It accepts `.json` files up to 5 MB. Validation happens before any store change:

- Envelope marker, app version, schema version, export date, applications, interviews, profile, and preferences are required.
- Records are validated with the same Zod schemas used by persistence, plus unique application IDs, unique interview IDs, and interview-to-application references.
- Date-only application values and instant interview values are validated.
- A newer schema version is rejected. Schema version `0` is normalized to the current version; no real v0 workspace exists.
- Validation errors are capped at 320 characters and use specific codes for file type, file size, invalid JSON, invalid envelope, unsupported version, invalid records, and unreadable files.
- A validation failure leaves the store untouched and shows an alert/toast.

After validation, the UI shows a confirmation dialog with record counts, export date, app version, schema version, profile name, and an explicit replacement warning. It also offers **Download current backup first**.

Confirmation replaces applications, interviews, profile, and preferences in one `importData` action. The previous workspace is kept in a transient in-session backup with **Undo import**, and the import success toast also offers Undo. The backup is intentionally not persisted across a reload.

If the browser rejects the persistence write, the existing storage warning appears and the imported data remains available in the tab. Import never partially applies records.

### Settings

`/settings` now includes:

- **Workspace profile**: name, email, and headline. Name is required; email is optional but must be valid; headline is optional. Changes persist through the existing store and are preserved by **Clear workspace**.
- **Appearance**: light, dark, and system choices through the existing theme provider. The provider updates the store, document class, color scheme, and theme-color metadata.
- **Preferences**: default applications view, week start, and page size. Changes persist through the existing preferences slice.
- **Data & storage**: workspace source, storage status (available, read-only, or unavailable), bytes stored under the Trackora key, last mutation time, application count, and interview count.
- **Backup and restore**: JSON and CSV exports, replace import, restore sample data, and clear workspace, each with the appropriate confirmation.
- **Import recovery**: an in-session undo banner while a previous import backup exists.
- **Feedback**: toasts, inline import errors, and polite `aria-live` announcements for export/import/clear outcomes.

`Clear workspace` removes applications and interviews but preserves the profile and preferences, including the theme. `Restore sample data` replaces applications and interviews with the demo set while preserving the current preferences; it resets only the demo-banner dismissal so the sample-data notice can appear again.

## Metric definitions

All analytics are computed from the filtered application set for the selected range. Percentages are rounded to one decimal and return `0` when the denominator is zero.

| Metric | Formula |
| --- | --- |
| Range | 30 days = current local day plus the previous 29; 90 days = current local day plus the previous 89; this year = local start of the current calendar year through the end of today; all time = no lower bound through the end of today. Future-dated records are excluded. |
| Range filtering | Applications use `appliedAt` as a local date-only value. Interviews use `scheduledAt` as an instant. |
| Response rate | Applications with at least one status-history change whose status is not `applied`, divided by applications in range. |
| Interview rate | Applications that ever reached `interview`, `technical-test`, or `offer`, divided by applications in range. |
| Offer rate | Applications that ever reached `offer` (shared `getOfferCount`), divided by applications in range. |
| Rejection rate | Applications that ever reached `rejected`, divided by applications in range. An application that later reaches an offer can appear in both the offer and rejection counts. |
| Average first response | Mean calendar days from `appliedAt` to the first status-history change whose status is not `applied`; non-negative changes only; `null` when no application has responded. |
| Average offer time | Mean calendar days from `appliedAt` to the first `offer` history change; non-negative changes only; `null` when no offer exists. Available as a helper but not displayed as a KPI. |
| Funnel | Positive stages are `applied`, `screening`, `interview`, `technical-test`, and `offer`. Counts are cumulative: reaching a later stage counts for all earlier positive stages. `rejected` is not a funnel stage, but applications with rejection history still count for positive stages they reached. The first conversion is 100%; later conversion = current stage count / previous stage count, or 0 when the previous count is 0. |
| Status distribution | Current status counts for applications in range, through the shared `getStatusDistribution` selector. |
| Time series | Local week or month buckets from the range start (or earliest activity for all time) through today. Applications are counted by `appliedAt`; interviews are counted by `scheduledAt`. Returns `[]` when the filtered range has no applications and no interviews. |
| Employment/work mode | Fixed enum order plus a "Not set" bucket, with count and percentage of applications in range. |
| Source breakdown | Case-insensitive trimmed source labels; blank sources become "Unknown"; top six sources plus "Other". |

## Export envelope

```json
{
  "app": "trackora",
  "appVersion": "0.1.0",
  "schemaVersion": 1,
  "exportedAt": "2026-12-06T22:04:00.000Z",
  "applications": [],
  "interviews": [],
  "profile": {
    "name": "",
    "email": "",
    "headline": ""
  },
  "preferences": {
    "theme": "system",
    "defaultView": "list",
    "weekStartsOn": 1,
    "pageSize": 25,
    "demoBannerDismissed": false
  }
}
```

`appVersion` comes from `package.json`. `schemaVersion` reuses `STORAGE_VERSION`; both currently resolve to `1`. The envelope fields are top-level so the exported file stays self-describing and matches the Phase IV prompt.

## Import rules and errors

| Code | Cause |
| --- | --- |
| `file-type` | The selected file does not have a `.json` extension. |
| `file-size` | The file is larger than 5 MB, including after decoding. |
| `invalid-json` | The file cannot be parsed as JSON. |
| `invalid-envelope` | The file is not an object, lacks the Trackora marker, has an invalid/missing schema version, or is missing required envelope fields. |
| `unsupported-version` | `schemaVersion` is newer than this build supports. |
| `invalid-records` | A Zod validation or integrity check failed: invalid dates, missing fields, unknown enum values, duplicate IDs, or orphaned interview references. |
| `unreadable` | The browser could not read the selected file. |

Additional rules:

- Validation runs before `importData`; there is no partial state update.
- The confirm dialog is the only path to a replace.
- Import sets `initialized: true` and `isDemoData: false`.
- Imported preferences replace the current preferences, including the theme.
- Imported profile replaces the current profile.
- The backup is in-memory only and disappears after a reload.
- The 5 MB limit is checked against both `File.size` and the decoded text byte length.

## Files

### New

- `src/lib/analytics.ts`
- `src/lib/import-export.ts`
- `src/features/analytics/analytics-charts.tsx`
- `src/features/analytics/chart-table.tsx`
- `src/features/settings/profile-form.tsx`
- `src/features/settings/preferences-form.tsx`
- `src/features/settings/appearance-settings.tsx`
- `src/features/settings/data-settings.tsx`
- `src/features/settings/import-dialog.tsx`
- `src/lib/__tests__/analytics.test.ts`
- `src/lib/__tests__/import-export.test.ts`
- `src/store/__tests__/settings.test.ts`
- `src/features/analytics/__tests__/analytics-view.test.tsx`
- `src/features/analytics/__tests__/analytics-charts.test.tsx`
- `src/features/settings/__tests__/settings-view.test.tsx`

### Modified

- `src/types/analytics.ts` — analytics data and metric types.
- `src/lib/validation.ts` — profile form schema and import envelope schema.
- `src/store/slices/settings-slice.ts` — atomic import, transient backup, restore, dismiss.
- `src/lib/storage.ts` — storage status mapping.
- `src/lib/format.ts` — byte formatting.
- `src/features/analytics/analytics-view.tsx` — new analytics page and URL state.
- `src/features/settings/settings-view.tsx` — new settings composition.
- `src/app/(app)/analytics/page.tsx` — metadata and Suspense boundary.
- `src/app/(app)/settings/page.tsx` — metadata.
- `src/app/globals.css` — contrast token corrections and reduced-motion/focus styles.
- `src/lib/__tests__/storage.test.ts` — storage status coverage.
- `vitest.config.mts` — analytics and settings coverage includes.
- `package.json` and `package-lock.json` — removed `@dnd-kit/sortable`.
- `TRACKORA_PHASE_4_REPORT.md` — this report.

## Dependency changes

- Removed `@dnd-kit/sortable`. It was installed in Phase III but unused because the pipeline has no within-column ordering.
- Kept `@dnd-kit/core`, which the pipeline still uses.
- Kept `@testing-library/user-event`.
- No runtime or test dependency was added in Phase IV.
- No Playwright or other browser-test framework was added.

## Tests

Final suite: **27 test files, 206 tests, all passing.**

That is 64 more tests than the Phase III baseline of 21 files and 142 tests. New test files contribute 63 tests; the existing storage test adds one storage-status test.

New coverage includes:

- `src/lib/__tests__/analytics.test.ts` — range windows, URL parsing, funnel skip stages, ever-reached behavior, offer-count consistency, rates, averages, status distribution, weekly/monthly buckets, breakdowns, empty ranges.
- `src/lib/__tests__/import-export.test.ts` — envelope metadata, round trip, filename dates, CSV escaping and formula protection, download revocation, blocked storage behavior, invalid JSON/shape/newer/older/duplicate/orphan/oversize import validation, error caps, atomic import failure.
- `src/store/__tests__/settings.test.ts` — import/backup/restore/dismiss, clear preserving profile and preferences, injected clock, failed-write warning.
- `src/features/analytics/__tests__/analytics-view.test.tsx` — one heading, KPI labels, charts, named controls, URL range/granularity, empty workspace, empty range, sample loading.
- `src/features/analytics/__tests__/analytics-charts.test.tsx` — three Recharts surfaces and accessible table fallback.
- `src/features/settings/__tests__/settings-view.test.tsx` — sections, profile validation and persistence, theme provider integration, each preference, read-only storage reporting, restore samples, blocked-write export, import preview/confirm/undo, focus return, rejection of corrupt/newer/orphaned files without data changes.

### Coverage

| Run | Test files | Tests | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Phase III final | 21 | 142 | 88.93% | 78.78% | 88.10% | 89.87% |
| Phase IV final | 27 | 206 | 89.56% | 79.07% | 89.43% | 90.56% |

The Phase IV include set adds the analytics and settings feature files, so the comparison is not a like-for-like rescore of only the Phase III surface. The lowest-covered Phase IV files are the Recharts wrappers (`analytics-charts.tsx`, 66.66% statements / 36.66% branches) and the analytics view (81.69% / 67.39%); their interactive and responsive behavior was also exercised in the production browser smoke test.

## Verification

### Static checks

`npm run check` passes:

- ESLint: no warnings or errors.
- TypeScript: `tsc --noEmit` passes under strict settings.
- Vitest: 27 files / 206 tests pass.
- `next build`: succeeds on Next.js 16.4.6 with Cache Components; all existing routes build.

`npm run test:coverage` passes with the coverage table above.

### Production browser smoke test

A production build was served with `next start` on port 3100 and verified with headless Chrome 158 through the Chrome DevTools Protocol at 360, 768, 1024, and 1440 px.

**272/272 checks passed, with zero serious console errors or warnings and zero uncaught page exceptions.**

Covered:

- Analytics at all four widths: exactly one named `h1`, banner/navigation/main/contentinfo landmarks, no horizontal overflow, three charts, three accessible tables, KPI labels, funnel and breakdowns.
- Analytics URL behavior: 30-day and monthly controls update the URL, pressed states are correct, and `?range=all&granularity=month` is honored.
- Settings at all four widths: one named `h1`, landmarks, no overflow, and profile, appearance, preferences, data, and about sections.
- Storage panel shows status and local counts.
- JSON export downloads with `app: "trackora"`, `appVersion`, `schemaVersion`, and all 14 applications / 9 interviews.
- Applications and interviews CSV downloads have the expected headers and row counts.
- Import rejection: corrupt JSON, newer schema, and orphaned interview produce specific messages, no confirmation dialog, and leave the 14-application workspace intact.
- Import success: preview shows counts, export date, app version, schema, profile, and replacement warning; focus returns to the import trigger after cancel; confirmation replaces the workspace; the in-session backup is offered; imported records and profile survive reload; the backup does not survive reload.
- Blocked storage: settings reports read-only, export still works, a failed import write shows the existing storage warning, and imported data remains available in the tab.
- Cross-route audit: one `h1` per page, named buttons and links, landmarks, and no horizontal overflow at all four widths for the dashboard, applications list, application detail, pipeline, interviews, analytics, and settings.
- Keyboard focus is visible with a 2 px solid outline.
- No Base UI `nativeButton` warning appears.

Screenshots and downloaded test artifacts were written outside the repository under the session temp directory. The smoke harness is an external verification script and is not committed.

## Definition of done

- [x] Analytics implemented with shared selectors, range and granularity URL state, funnel skip-stage handling, time series, status distribution, all four rates, average first response, breakdowns, responsive charts, tooltips, empty states, and accessible table/text alternatives.
- [x] JSON export includes `appVersion`, `schemaVersion`, `exportedAt`, applications, interviews, profile, and preferences; CSV exports are separate and escape/sanitize cells.
- [x] Import is replace-only, `.json`-only, size-limited, fully validated before state changes, rejects newer schemas, handles the known older version, previews the replacement, requires confirmation, keeps an in-session backup, offers a backup download, and reports specific capped errors.
- [x] Settings includes storage status, size, last mutation time, counts, exports, import, sample restore, clear confirmations, validated persisted profile, theme via the existing provider, and preferences.
- [x] Profile and preferences survive workspace clear; import backup is transient; failed writes surface the existing warning.
- [x] Base UI warning resolved; one `h1` per page; landmarks; visible focus; dialog focus return; import/export `aria-live`; contrast tokens adjusted; reduced motion honored; no overflow at 360/768/1024/1440.
- [x] Loading, empty, and error states are present for analytics and data-management flows.
- [x] Unused `@dnd-kit/sortable` removed; `@dnd-kit/core` and `@testing-library/user-event` retained; no unrelated refactors.
- [x] Tests and coverage completed at 27 files / 206 tests; `npm run check` passes.
- [x] Production browser verification completed at 272/272 checks.
- [x] Report written; Phase IV committed without pushing.

## Deviations and decisions

1. **CSV export versus D12.** The approved plan listed CSV export as a non-goal, but the Phase IV prompt explicitly requires separate applications and interviews CSV exports. The prompt is treated as amending D12 for this phase, and CSV is delivered.
2. **Range wording.** The plan described a 365-day option; the Phase IV prompt requires "this year". The range is implemented as the local calendar year with URL value `range=year`, alongside 30 days, 90 days, and all time. The default remains 90 days.
3. **Envelope shape.** The plan's illustration nested records under `data`; the implementation uses the prompt's top-level fields (`applications`, `interviews`, `profile`, `preferences`) and keeps the version metadata at the top level. The validation schema is the single source of truth for the format.
4. **Cumulative funnel.** Reaching a later positive stage counts toward every earlier positive stage. This keeps the funnel monotonic for applications that skip stages, without fabricating history entries. Rejected is not a funnel stage.
5. **Rejection rate definition.** Rejection is ever-reached, consistent with the other status rates. An application that was rejected and later reached an offer can count in both the offer and rejection rates; the KPI labels state that these are "ever reached" measures.
6. **`lastMutationAt` remains transient.** Phase II intentionally kept it out of persistence. Settings displays "Not recorded after reload" rather than persisting it or showing a misleading timestamp.
7. **Schema migration is intentionally minimal.** Version `0` is normalized to `1` because no real version `0` data exists. Future schema changes need real migrations before their versions are accepted.
8. **Import backup is in-session only.** The previous workspace is kept in memory so Undo is available until reload. Persisting the backup would add a large second copy to local storage and was not requested.
9. **Clear workspace preserves identity.** Clear removes applications and interviews but keeps profile and preferences, including the theme, as required by the Phase IV settings behavior.
10. **Test scope changed.** Analytics and settings feature files were added to the coverage include list, so coverage percentages are not directly comparable to the Phase III scope.
11. **No new browser-test dependency.** Production browser verification remains an external CDP smoke harness; no Playwright or new framework was added.

## Known issues

- The import backup cannot be undone after a reload. This is intentional because it is a transient safety net, not a persisted second workspace.
- The settings page snapshots storage capability on mount. If browser permissions change while the page is open, a reload is needed to refresh the status badge.
- Import supports replace-only. There is no merge, selective import, or conflict resolution.
- Real migrations beyond the placeholder `0 → 1` normalization do not exist yet. Newer exports are rejected rather than guessed at.
- Recharts wrappers have lower branch coverage than the pure analytics functions; responsive rendering and tooltips are verified primarily in the production browser smoke test.
- The production smoke harness lives outside the repository, so it is not a repeatable CI test.
- CSV formula protection changes the displayed value in spreadsheet software by prefixing an apostrophe. This is intentional and safer than allowing formula execution.

## Phase V recommendations

1. Decide whether merge import, selective restore, or per-record conflict handling is needed before expanding the data model.
2. If the schema changes, add explicit versioned migrations and fixture-based migration tests before accepting the new version.
3. Consider periodic backup reminders or an optional persisted recovery snapshot, with a clear storage-cost tradeoff.
4. Add a committed browser-level accessibility and responsive smoke suite if the project approves a browser automation dependency.
5. Extend analytics with saved views or custom date ranges only if the workspace remains local and the URL remains the source of truth.
6. Revisit pagination and chart performance if workspaces grow to hundreds or thousands of applications.
7. Keep using shared selectors for any future dashboard, notification, or calendar integration so offer, interview, and status definitions cannot diverge.

## Commit

Phase IV is committed with:

```text
feat(trackora): implement phase 4 analytics, data management and polish
```

No push is performed as part of this phase.
