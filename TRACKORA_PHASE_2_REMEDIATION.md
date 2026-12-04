# Trackora Phase II Remediation Report

**Date:** 2026-12-05

**Repository:** `D:\trackora`

**Baseline implementation:** `ed58862` — `feat(trackora): implement phase 2 foundation and dashboard`

**Audit report:** `3e35005` — `docs(trackora): add phase 2 final audit report`

**Remediation commit:** this commit — `fix(trackora): harden persistence and resolve phase 2 audit findings`

**Scope:** Phase II remediation only. Phase III CRUD, import, cascade, and new product features were not started.

---

## 1. Verdict

The three High-severity persistence defects and the Phase II route, offers, clear-data, and test-coverage gaps are remediated. Corrupt, newer-version, wrong-shape, read-only, and failed-write storage paths now preserve existing data, report the condition to the store, and show a visible, actionable notice.

`npm run check` passes with **15 test files / 82 tests**, and the production build prerenders all seven product routes, including `/applications/[id]`. Coverage rose from **68.82% to 86.37% statements** and from **55.2% to 73.96% branches**.

The remaining Medium item (M-2, the Phase II store-action checklist conflict) is explicitly deferred to Phase III, consistent with the approved “no feature CRUD in Phase II” scope and the remediation instructions. No Phase III work was started.

---

## 2. Finding status

| Finding | Severity | Status | Resolution |
| --- | --- | --- | --- |
| H-1. Corrupt/newer state silently replaced; no recovery notice | High | **Fixed in this commit** | `merge` tolerates the first-run `undefined` payload; recovery errors are set through a reliable store reference; the raw payload is backed up through the injected storage; the notice explains corrupt JSON, newer versions, and wrong shapes, and offers a backup download plus dismissal. |
| H-2. Workspace write failures are silent | High | **Fixed in this commit** | `safeStateStorage` reports write results to the store; a persistent `role="status"` warning explains session-only changes; repeated failures do not re-trigger writes; the warning clears after the next successful write. |
| H-3. Write-blocked readable storage hides existing data | High | **Fixed in this commit** | Hydration now separates `canRead` from `canWrite`, rehydrates readable data first, never seeds over persisted data, and shows a read-only warning instead of “unavailable”. |
| M-1. `/applications/[id]` placeholder missing | Medium | **Fixed in this commit** | Added the server page, client detail placeholder, local `not-found`, route metadata, and tests. `instant = false` is set so the shell’s client `usePathname()` can block-render the dynamic segment under Next.js 16 Cache Components. |
| M-2. Store-action checklist only partially implemented | Medium | **Deferred to Phase III** | No CRUD, cascade, or import actions were added, per the approved Phase II “no feature CRUD” scope and the remediation brief. This is an explicit deferral, not an accidental omission. `replaceApplications` / `replaceInterviews` remain as foundation. |
| M-3. Offers metric inconsistent between dashboard and pipeline | Medium | **Fixed in this commit** | Added one shared `getOfferCount` / `selectOfferCount` definition based on “ever reached offer”. Dashboard, applications, and pipeline now use it. |
| M-4. Clearing the workspace resets the profile | Medium | **Fixed in this commit** | `clearData()` now removes only applications and interviews; profile, preferences, and theme are preserved. The test asserts preservation. |
| M-5. Error-path, route, and accessibility tests missing | Medium | **Fixed for the requested scope** | Added corrupt/newer/wrong-shape, failed-write/recovery, read-only, no-reseed, offers, clear-profile, route smoke, detail/not-found, storage-notice, and basic accessibility tests. Axe was not added because new dependencies were out of scope; see remaining issues. |
| m-1. Dead or unused foundation code | Minor | **Partially addressed** | Removed the unused `useReducedMotion` hook. `getStorageSize`, `lastMutationAt`, and `replace*` are retained and documented as Phase III foundation. `@testing-library/user-event` remains available for future interaction tests. |
| m-2. Blocked-storage theme bootstrap can flash light | Minor | **Fixed in this commit** | The pre-paint catch path now falls back to `prefers-color-scheme` instead of forcing light. |
| m-3. Clear-workspace toast assumes demo data | Minor | **Fixed in this commit** | Toast copy is now workspace-neutral: applications and interviews removed; profile and theme kept. |
| m-4. Corrupt-backup read coupled to global localStorage | Minor | **Fixed in this commit** | Backup reads/writes go through the storage instance injected into `createTrackoraStore`, with a safe fallback for production. |
| m-5. Settings does not show storage size or last-updated time | Minor | **Deferred** | Explicitly out of scope for this remediation; the underlying `getStorageSize` and `lastMutationAt` values remain available for the Phase III Settings panel. |

---

## 3. What changed

### Persistence and hydration

- `src/store/trackora-store.ts`
  - `merge` returns the current state when the persisted payload is `undefined`/`null` (first run), instead of throwing.
  - Rehydration errors are reported through `storeRef`, so the notice is set even when Zustand supplies no state to the error callback.
  - Corrupt payloads are backed up through the injected storage instance.
  - Writes report success/failure; transient state updates (`hasHydrated`, `storageError`, `storageWarning`) are suppressed from persistence to avoid overwriting corrupt data and to prevent warning recursion.
- `src/store/hydrate.ts` (new)
  - Read-first hydration: `canRead` controls rehydration; `canWrite` only controls the warning.
  - Existing readable data is hydrated even when writes are blocked.
  - Seeding happens only when storage is genuinely empty and the store is uninitialized.
  - Corrupt/newer data is left untouched; an intentional clear is not reseeded.
- `src/providers/store-hydrator.tsx`
  - Delegates to `hydrateTrackoraStore` with `getLocalStorageAccess()` and `safeGetItem`.
- `src/lib/storage.ts`
  - Added `getLocalStorageAccess()` with independent read/write results.
  - Added write reporting and a persistence suppression gate to `createSafeStateStorage`.
  - Memory fallback is preferred for same-tab reads after a failed write.
  - Backup helper accepts an injected storage.
  - Added write-failure, read-only, and unavailable warning copy.
- `src/store/migrations.ts`
  - Added typed `InvalidPersistedStateError` and `UnsupportedStorageVersionError` so the UI can explain the failure precisely.
- `src/store/slices/meta-slice.ts`
  - Added `storageWarning` and transient setters that do not trigger persistence.
- `src/store/slices/settings-slice.ts`
  - `clearData()` preserves profile and preferences.

### Recovery UI

- `src/components/layout/storage-notice.tsx`
  - Separate `role="status"` warning for session-only changes.
  - `role="alert"` recovery notice with explanation.
  - “Download backup” action when a backup exists.
  - Dismiss action with an accessible name.

### Routes and metrics

- `src/app/(app)/applications/[id]/page.tsx` (new)
- `src/app/(app)/applications/[id]/not-found.tsx` (new)
- `src/features/applications/application-detail-view.tsx` (new)
- `src/lib/dashboard.ts` — added `getOfferCount`.
- `src/store/selectors.ts` — added `selectOfferCount`.
- `src/features/pipeline/pipeline-view.tsx` — uses the shared offers selector.
- `src/lib/theme.ts` — system-preference fallback in the bootstrap catch path.
- `src/features/settings/settings-view.tsx` — neutral clear toast.
- `src/hooks/use-reduced-motion.ts` — removed (unused).

### Tests

New files:

- `src/store/__tests__/hydrate.test.ts`
- `src/features/applications/__tests__/application-detail-view.test.tsx`
- `src/features/pipeline/__tests__/pipeline-view.test.tsx`
- `src/components/layout/__tests__/storage-notice.test.tsx`
- `src/app/__tests__/routes.test.tsx`

Updated files:

- `src/store/__tests__/trackora-store.test.ts`
- `src/lib/__tests__/storage.test.ts`
- `src/lib/__tests__/dashboard.test.ts`
- `src/lib/__tests__/theme.test.ts`

Coverage of the required scenarios:

- Corrupt JSON: raw value kept, backup written, recovery error set, no demo seed.
- Newer version: rejected, backed up, no seed over it.
- Wrong shape: rejected, backed up, recovery error set.
- Write/quota failure: persistent warning shown; clears after a later success.
- Read-ok/write-blocked: existing workspace hydrated, read-only warning, no reseed.
- Clear then restart: no reseed; profile and theme preserved.
- Offers: offer-then-rejected counts as one offer in dashboard, applications, and pipeline.
- Routes: dashboard, applications, interviews, pipeline, analytics, settings, detail, unknown detail, plus shell landmarks and accessible names.
- Theme: blocked-storage bootstrap follows the system preference.

---

## 4. Coverage

| Metric | Before (`3e35005` baseline) | After | Change |
| --- | ---: | ---: | ---: |
| Test files | 10 | 15 | +5 |
| Tests | 46 | 82 | +36 |
| Statements | 68.82% | **86.37%** | +17.55 pp |
| Branches | 55.20% | **73.96%** | +18.76 pp |
| Functions | 71.31% | **86.80%** | +15.49 pp |
| Lines | 71.25% | **88.83%** | +17.58 pp |

Key files:

| File | Before | After |
| --- | --- | --- |
| `src/lib/storage.ts` | 57.44% stmts / 44.44% branches | 85.07% / 70.83% |
| `src/store/trackora-store.ts` | 66.66% / 50% | 88.40% / 80.55% |
| `src/store/hydrate.ts` | — (new) | 88.23% / 81.81% |
| `src/store/migrations.ts` | 86.66% / 82.60% | 89.47% / 83.33% |
| `src/store/selectors.ts` | 71.42% / 50% | 75.00% / 50% |
| `src/lib/dashboard.ts` | 100% statements | 100% / 92.85% branches |

`src/lib/format.ts` (66.66%) and `src/lib/ids.ts` (0%) remain below the rest of the codebase. They are not persistence or Phase II release blockers and were not expanded in this targeted remediation.

---

## 5. Verification

### Automated

```text
npm run check
  ESLint: pass
  TypeScript: pass
  Vitest: 15 files / 82 tests pass
  next build: pass
    /, /applications, /applications/[id], /interviews,
    /pipeline, /analytics, /settings

npm run test:coverage
  Statements 86.37% | Branches 73.96% | Functions 86.80% | Lines 88.83%
```

### Browser verification

Production build served with `next start -p 3311`; Chrome headless driven through the DevTools protocol with a fresh profile. Results:

| Scenario | Observed result |
| --- | --- |
| Healthy first load | Demo workspace seeded (14 applications), version 1 persisted, one `h1`, no notice |
| Corrupt JSON (`{invalid json`) | Raw value unchanged, backup kept, alert explains invalid JSON, demo not seeded over it |
| Newer storage version (`version: 99`) | Raw value unchanged, backup kept, alert explains the newer version |
| Wrong shape (`applications: "nope"`) | Raw value unchanged, backup kept, alert explains the shape mismatch |
| Read-only storage with valid data | Profile and empty workspace hydrated from storage, read-only status warning shown, no demo reseed, stored payload still valid |
| Quota/write failure | Warning “could not be saved” appeared; theme still applied in-session |
| Recovery after successful write | Warning cleared on the next successful write |
| All routes (`/`, `/applications`, `/applications/demo-app-01`, `/applications/unknown-id`, `/interviews`, `/pipeline`, `/analytics`, `/settings`) | One `h1` each; detail renders; unknown detail shows not-found; no error alert |
| Console and hydration | 0 console errors/warnings; 0 hydration mismatch signals |

The temporary browser script and profile were created outside the repository and were not committed.

---

## 6. Remaining issues and explicit deferrals

1. **Phase III store actions (M-2):** `addApplication`, `updateApplication`, `deleteApplication`, status changes, board moves, interview actions, cascade delete, and `importData` are still absent. Phase III should add each action with its tests in the same change.
2. **Automated axe/keyboard traversal:** Basic landmark, heading, and accessible-name assertions are now automated. A full axe integration and tab-order/focus-return test were not added because new dependencies were out of scope.
3. **Settings data panel (m-5):** Storage-size and last-updated display remain deferred. `getStorageSize()` and `lastMutationAt` are retained for that work.
4. **Coverage tail:** `src/lib/format.ts` and `src/lib/ids.ts` remain lightly covered; expand when their behavior changes or when Phase III uses more formatting/ID paths.
5. **Unused dev dependency:** `@testing-library/user-event` is still installed but unused; it is a reasonable fit for Phase III interaction tests.
6. **Cross-browser/screen-reader QA:** Verification used headless Chrome and automated DOM checks, not a full cross-browser or assistive-technology audit.

---

## 7. Commit and push status

- Baseline implementation: `ed58862`
- Audit report: `3e35005`
- Remediation: `fix(trackora): harden persistence and resolve phase 2 audit findings` (this commit)
- No push was performed. Phase III has not started and awaits explicit approval.
