# Trackora Phase III Report

## Summary

Phase III turns Trackora from a dashboard-led preview into a complete local application tracker.

Delivered:

- Application CRUD with shared, validated form dialogs.
- URL-synced application search, filters, sorting, and pagination.
- A complete application detail page with status timeline, safe links, and linked interview management.
- A six-column drag-and-drop pipeline with a keyboard-accessible status menu.
- Interview CRUD grouped into Upcoming, Past — awaiting outcome, and Completed.
- Dashboard and pipeline values that react to the same store mutations and shared selectors.
- Persistence, storage-failure warnings, cascade deletion, and rehydration behaviour covered by tests.

The implementation starts from Phase II remediation commit `6cfed77` and does not include Phase IV work.

## Features

### Applications list

`/applications` now provides:

- A desktop table and a mobile card list with role, company, location, status, applied date, work mode, employment type, and actions.
- Debounced company/position search (300 ms).
- Status, employment type, and work mode filters.
- Sorts for newest applied, oldest applied, company A–Z, and recently updated.
- URL persistence for `q`, `status`, `type`, `mode`, `sort`, and `page`.
- Derived filtering and sorting through `src/lib/applications.ts`.
- Pagination at 10 rows per page, with Previous/Next controls and an explanatory footer. This keeps large local workspaces usable while preserving a predictable shareable URL.
- Distinct empty-workspace and no-results states. The no-results state offers a single Clear filters action.
- Add, edit, and delete actions. Add/edit share one React Hook Form + Zod dialog; delete uses an alert dialog that states whether linked interviews will also be removed.
- Sonner toasts for add, update, delete, and status changes. Undo is deliberately not offered for destructive actions because restoring cascaded interviews safely would require a larger recovery model.

The topbar, dashboard header, applications list, and empty states all use the same `ApplicationFormDialog`.

### Application detail

`/applications/[id]` now shows:

- Company, role, location, work mode, employment type, source, tags, job URL, description, notes, salary, and created/updated timestamps.
- The current status and a newest-first status-history timeline.
- A status menu that appends history rather than overwriting it.
- Linked interviews with type, date/time, duration, interviewer, location, notes, outcome, and a safe external meeting link.
- Add, edit, and delete interview actions. Add from the detail page preselects the application.
- Edit/delete application actions. Deleting redirects to `/applications`.
- Existing not-found behaviour is preserved through `notFound()`.

### Pipeline

`/pipeline` now provides six columns: Applied, Screening, Interview, Technical Test, Offer, Rejected.

- Drag a card to another column to call `changeApplicationStatus`.
- The grip handle is the drag activator, so touch scrolling still works across the horizontally scrollable board.
- A status menu on every card provides the keyboard and non-drag path.
- The keyboard sensor and screen-reader instructions/announcements come from `@dnd-kit/core`.
- Column counts, empty states, oldest-applied hints, and the shared “ever reached offer” count are shown.
- There is no within-column ordering; columns sort by `boardOrder` and then company.

### Interviews

`/interviews` now provides:

- Grouped Upcoming, Past — awaiting outcome, and Completed sections.
- Soonest-first upcoming sorting, newest-first past and completed sorting.
- Add/edit/delete dialogs with application selection, type, date/time, duration, location, meeting URL, interviewer, notes, and outcome.
- The application link is immutable after creation, preventing accidental history reassignment.
- Safe meeting links use `target="_blank"` and `rel="noopener noreferrer"`.
- Shared selectors with the dashboard for upcoming interviews, past interviews needing outcomes, and completed interviews.

### Dashboard

The existing dashboard layout and derived data remain intact. It now includes the shared Add Application action in the header. Application, interview, and pipeline values update immediately after CRUD because all views read from the same Zustand store and shared selectors.

## Store actions

Added to `src/store/slices/applications-slice.ts`:

- `addApplication(input)` — validates input, creates IDs through `lib/ids.ts`, records clock-based timestamps, initial status history, and board order.
- `updateApplication(id, patch)` — validates and applies editable fields without rewriting status history.
- `deleteApplication(id)` — deletes the application and cascades to its interviews.
- `changeApplicationStatus(id, status, note?)` — appends `{ status, changedAt, note }`, updates `updatedAt`, and is a no-op when the status is unchanged. History timestamps are kept strictly increasing even if an injected clock moves backwards.

Added to `src/store/slices/interviews-slice.ts`:

- `addInterview(input)` — validates input and rejects a missing application reference.
- `updateInterview(id, patch)` — updates interview fields and `updatedAt`.
- `deleteInterview(id)` — removes a single interview.

A single injectable clock is threaded through the applications, interviews, and settings slices. Demo seeding and first-run initialization use the same clock. All mutations persist through the existing safe storage middleware; failed writes surface the existing `storageWarning`.

## Dependencies

The only new runtime dependencies are:

- `@dnd-kit/core@^6.3.1`
- `@dnd-kit/sortable@^10.0.0`

`@dnd-kit/sortable` is installed to satisfy the approved dependency set, but it is not needed because Phase III explicitly has no within-column ordering. Dragging is implemented with `useDraggable`, `useDroppable`, `DndContext`, and the pointer/touch/keyboard sensors from `@dnd-kit/core`.

## URL filter behaviour

| Parameter | Meaning | Default |
| --- | --- | --- |
| `q` | Company/position search | empty |
| `status` | Application status | all |
| `type` | Employment type | all |
| `mode` | Work mode | all |
| `sort` | `applied-desc`, `applied-asc`, `company-asc`, `updated-desc` | `applied-desc` |
| `page` | 1-based page number | `1` |

Behaviour:

- Search is local and debounced by 300 ms before calling `router.replace`.
- Filter, sort, and page changes also use `router.replace(..., { scroll: false })`.
- Search and filters compose; changing a filter does not silently clear the search.
- Changing any filter resets the page to 1.
- Clearing filters removes all parameters.
- The list is always derived from the current store plus URL query, so mutations appear immediately without a second cache.

## Drag-and-drop and keyboard approach

- Cards use `useDraggable`; columns use `useDroppable`.
- `resolveDropStatus` resolves a target status from the droppable ID or the droppable data.
- `resolveDragTransition` returns a transition only when the card exists and the target status differs. This is unit tested.
- Pointer activation requires a 6 px movement; touch activation requires a 250 ms press on the grip handle with 8 px tolerance.
- The keyboard sensor allows Space/Enter to pick up and drop, arrow keys to move, and Escape to cancel.
- `DndContext` supplies screen-reader instructions and announcements for pick up, hover, drop, and cancel.
- The status menu on every card is independently keyboard accessible and does not require drag interaction.

## Tests

Test stack: Vitest, React Testing Library, `@testing-library/user-event`.

Final suite: **21 test files, 142 tests, all passing.**

New or expanded coverage includes:

- `src/store/__tests__/crud.test.ts`
  - Add/update/delete/status actions.
  - Status history and no-op behaviour.
  - Clock injection and backwards-clock history ordering.
  - Interview CRUD and application reference validation.
  - Cascade deletion.
  - Write-failure warning and rehydration survival.
- `src/lib/__tests__/applications.test.ts`
  - Query parsing/building, filtering, sorting, pagination, active-filter detection.
- `src/lib/__tests__/validation-forms.test.ts`
  - Application/interview form validation and mapper output.
- `src/features/applications/__tests__/applications-view.test.tsx`
  - Responsive table/cards, URL-driven filters/search, debounced URL writes, clear filters, empty and no-results states, add/edit/delete, cascade copy.
- `src/features/applications/__tests__/application-detail-view.test.tsx`
  - Detail rendering, timeline, status change, preselected interview, safe meeting link, linked-interview delete, application delete, not-found behaviour.
- `src/features/applications/__tests__/application-dialog.test.tsx`
  - Accessible dialog name, labels, inline errors, Escape close, and focus return.
- `src/features/pipeline/__tests__/pipeline-view.test.tsx`
  - Six columns, counts, empty states, shared offer definition, keyboard status menu, drop-status and drag-transition helpers.
- `src/features/interviews/__tests__/interviews-view.test.tsx`
  - Grouping, safe links, empty states, add/edit/delete flows.

### Coverage

Phase II baseline (narrower include set): **86.37% statements / 73.96% branches**.

Phase III final run (coverage include expanded to add the applications, pipeline, interviews, and shared add-dialog feature files): **88.93% statements / 78.78% branches / 88.10% functions / 89.87% lines**.

The scopes differ, so the after figure should be read as the Phase III tracked surface, not a like-for-like rescore of the Phase II files only. The pipeline view component is the lowest-covered Phase III file (59.32% statements) because dnd-kit pointer/keyboard event handlers are exercised manually in a browser rather than through synthetic drag tests. Its pure transition logic is unit tested.

## Verification

`npm run check` passes:

- ESLint passes with no warnings.
- `tsc --noEmit` passes.
- 21 test files / 142 tests pass.
- `next build` succeeds with Cache Components and the existing static/partial-prerender routes.

Production browser smoke test:

- Production build served with `next start` on port 3100.
- Headless Chrome 158 driven through the Chrome DevTools Protocol at 360, 768, 1024, and 1440 px.
- 35/35 checks passed:
  - Applications: no page overflow at all four widths; table/card switching; debounced search; URL composition with status filter; clear filters.
  - Application CRUD: add through the labelled dialog, edit, reload persistence, detail route, delete and return to list.
  - Detail: linked interview add, safe meeting link attributes, linked interview delete.
  - Pipeline: no page overflow at all four widths; keyboard/menu status change from Applied to Screening; trusted pointer drag from Screening to Interview.
  - Interviews: grouped page and no page overflow at all four widths.
  - Dashboard: reflects the new application and stays within all four widths.
  - Blocked writes: a forced `localStorage.setItem` failure keeps the change in the tab and shows the existing storage warning.
  - Console: no page exceptions, console errors, or hydration warnings.
- Screenshots were captured outside the repository under the session temp directory.

## Deviations and decisions

1. **Location is required for new applications.** Persisted Phase II records may still have `location: null`; new application input and forms require a non-empty location, matching the Phase III requirement.
2. **Interview application is immutable after creation.** This keeps a conversation attached to the role it was scheduled for and avoids accidental history moves.
3. **Editing an application's status calls `changeApplicationStatus` separately.** `ApplicationPatch` intentionally excludes status and history so status changes always append history.
4. **Pagination is enabled at 10 rows.** The page footer explains the page size and URL behaviour.
5. **No Undo for destructive actions.** Toasts confirm outcomes, but Undo is only safe when the full cascaded state can be restored. Phase III does not add a recovery snapshot mechanism.
6. **No Playwright.** The requested smoke verification was performed with headless Chrome/CDP as an external manual check; no browser-test dependency was added.
7. **`@dnd-kit/sortable` is installed but unused.** The approved dependency set includes it; no within-column ordering is needed.
8. **Dashboard Add Application uses the shared component.** No duplicate application form was introduced.

## Known issues

- Automated coverage of the pipeline view's actual dnd-kit event wiring is limited. The pure drop resolver and status transition logic are unit tested, and both menu and pointer drag paths were verified in the production browser smoke test. A future test effort could add a real-browser DnD test if browser automation is permitted.
- The full test run still emits a pre-existing Base UI warning from the Analytics view (`nativeButton`), unrelated to Phase III. It does not appear in the production browser smoke run for the Phase III routes.
- Drag-and-drop has no within-column reordering by design. `boardOrder` is only used to keep columns stable after status changes and new records.

## Phase IV recommendations

1. Add import/export and a settings data panel with a tested backup/restore path.
2. Extend analytics using the completed Phase III status history rather than adding new mutable fields.
3. Add automated browser-level DnD coverage (if tooling is approved) or a dedicated keyboard DnD test harness.
4. Consider an explicit recovery snapshot model before offering Undo for cascaded deletes.
5. Revisit pagination if local workspaces grow beyond a few hundred applications; virtualisation may be preferable to additional pages.
6. Keep the shared selectors as the single source of truth if server sync, notifications, or calendar integration are added.
