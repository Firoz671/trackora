# Trackora Phase V report

Release hardening, end-to-end coverage, accessibility/performance audits, and
documentation for the Phase V milestone.

- **Date:** 2026-12-08
- **Parent commit:** `48ef9ed feat(trackora): phase 4 analytics, data management and polish`
- **Scope:** Phase V only. No new product features, no backend, no deployment.
- **Environment:** Windows 11, Node.js 24.11.0, npm 11.18.0, Next.js 16.4.6,
  React 19.3.0, Playwright 1.65.2 with Chromium 1255, Vitest 4.1.12.

## 1. Summary

Phase V added a deterministic Playwright suite, axe accessibility coverage, a
preference audit, release metadata/assets, security headers, error boundaries,
a recruiter-facing README, architecture and decision records, optimized
screenshots, and this report. The product behavior is otherwise unchanged from
Phase IV.

Final state:

- `npm run check` passes: ESLint, strict TypeScript, 28 Vitest files / 210 tests,
  and a production build.
- Playwright passes on desktop (1280×800) and mobile (390×844): 110 passed,
  2 intentional mobile skips per full run. Two consecutive final runs were clean.
- Axe finds no serious or critical WCAG 2.2 AA violations across 9 routes,
  both themes, and both viewports (36 checks).
- Lighthouse desktop performance is 98–99 on every route; accessibility,
  best practices, and SEO are 100. Mobile performance is 65–81 and is documented
  as the main deviation from the 90 target.
- Clean `npm ci`, production build, responsive smoke at 360/768/1024/1440, and
  the export/import round trip all pass.

## 2. Constraints and decision compliance

The approved decisions D1–D14 were preserved. The Phase V work follows the
existing local-first architecture.

| Area | Result |
| --- | --- |
| D1 drag and drop | `@dnd-kit/core` retained; pointer, touch, and keyboard sensors plus a complete status-menu fallback. Phase V added E2E coverage, not a new library. |
| D2 testing | Vitest/Testing Library remain the unit/component stack; Playwright and `@axe-core/playwright` are the only new dependencies. |
| D3 UI primitives | Existing shadcn/Base UI primitives reused. No parallel component system. |
| D4 first-run seed | Seed behavior unchanged and covered by `e2e/smoke.spec.ts`. |
| D5 replace-only import | Import remains atomic and replace-only; rejection paths are covered end to end. |
| D6 theme in preferences | Pre-paint inline theme script retained; persistence is covered in both themes. |
| D7 App Router + dialogs | Route structure unchanged. Dialogs gained keyboard/focus coverage. |
| D8 separate interviews | Cascade delete and orphan rejection are covered by unit and E2E tests. |
| D9 ever-reached funnel | Metric definitions unchanged; documented in README and `docs/ARCHITECTURE.md`. |
| D10 date semantics | Date-only `appliedAt` and ISO instants unchanged; E2E uses a fixed clock. |
| D11 evergreen browsers | Playwright Chromium covers the supported desktop/mobile layout paths. No legacy browser work. |
| D12 v1 focus | No backend, auth, AI, calendar, notifications, i18n, PDF, virtualization, or merge import added. See amendments A1/A4. |
| D13 fictional seed | Seed content unchanged. |
| D14 Trackora identity | Brand mark, indigo palette, Inter, favicon, app icons, and OG image used consistently. |

### Phase V amendments carried into the release

- **A1 — CSV:** export-only CSV for applications and interviews, added in
  Phase IV. It is described in the README and is not importable.
- **A2 — year range:** the long analytics range is the current calendar year,
  not a floating 365-day window.
- **A3 — envelope:** the JSON envelope is self-describing with top-level
  `applications`, `interviews`, `profile`, and `preferences`; `schemaVersion` is
  the contract.
- **A4 — `defaultView` removed:** see the preference audit below.
- **A5 — real preferences:** `pageSize` and `weekStartsOn` are wired and tested.
- **A6 — `lastMutationAt` transient:** not persisted.
- **A7 — no storage-version bump:** persisted version stays `1`; legacy keys are
  stripped by the parser.
- **A8 — in-session import backup:** not persisted.

Full rationale is in [`docs/DECISIONS.md`](docs/DECISIONS.md).

## 3. Preference audit

Every preference exposed in Settings must affect the product or be removed.

| Preference | Verdict | Evidence |
| --- | --- | --- |
| Page size (`10/25/50`) | Wired | `ApplicationsView` reads `preferences.pageSize` and passes it to `paginateApplications`; the footer reports the active size. A keyboard E2E changes the setting and verifies "Showing up to 50 roles per page." Default constant is now `DEFAULT_APPLICATION_PAGE_SIZE = 25`, matching the default preference. |
| Default applications view | Removed | The app has separate `/applications` and `/pipeline` routes, so the preference never switched a view. It was removed from `Preferences`, defaults, Zod validation, Settings UI, tests, and exports. Because `preferencesSchema` strips unknown keys, old exports and old persisted payloads containing `defaultView` still import without a schema bump; a regression test covers this. |
| Week starts on | Wired | Weekly analytics buckets and the dashboard activity window both read `preferences.weekStartsOn`. Unit tests prove Monday and Sunday produce different bucket boundaries/windows. |
| Theme | Wired | Pre-paint script and provider are unchanged; theme persists and applies before paint (E2E). |
| Demo banner dismissed | Wired | Existing banner/restore behavior unchanged. |
| `lastMutationAt` (not a setting) | Not persisted | Persisting it would change the stored shape and require a `STORAGE_VERSION` bump plus migration. The timestamp remains a transient session value; Settings continues to explain that it is not restored after reload. This was intentionally skipped per the Phase V brief. |

Storage version remains `1`. No migration was added, and no existing export
format changed. The only preference-shape change is subtractive and tolerated by
the existing Zod object behavior.

## 4. End-to-end suite

### Setup

- Playwright runs against a production build started by `webServer` on
  `http://127.0.0.1:3100`; it builds with `npm run build && npm run start`.
- Projects: desktop Chromium at 1280×800 and mobile Chromium (Pixel 7 profile)
  at 390×844.
- Every test gets a fresh browser context. Storage is seeded with a valid
  version-1 persisted payload through `addInitScript`; no test depends on another
  test's mutations.
- A fixed clock (`2026-12-02T09:00:00Z`) is used wherever dates and ranges matter.
  No fixed sleeps or arbitrary timeouts are used.
- Pointer drag runs only on desktop; the keyboard walkthrough across the
  persistent sidebar is desktop-only. Those are the two intentional mobile
  skips.

### Required journeys covered

| Requirement | Spec |
| --- | --- |
| First-run seed and no re-seed after clearing | `smoke.spec.ts` |
| Application create/edit/reload/delete | `applications.spec.ts` |
| URL search, filter, sort, pagination, shared URL | `applications.spec.ts` |
| Keyboard status change and desktop pointer drag | `pipeline.spec.ts` |
| Interview create/edit/reload/delete and cascade | `interviews.spec.ts` |
| Analytics range/granularity in the URL | `analytics.spec.ts` |
| Export → clear → import identical workspace | `data.spec.ts` |
| Corrupt, newer, and orphaned imports leave state untouched | `data.spec.ts` |
| Corrupt/newer storage recovery without reseeding | `data.spec.ts` |
| Blocked storage warning without a crash | `data.spec.ts` |
| Pre-paint theme persistence and switching | `theme.spec.ts` |
| Unknown route and unknown application | `release.spec.ts` |
| 320 px reflow, 200% zoom equivalent, reduced motion | `release.spec.ts` |
| Skip link, dialog focus return, keyboard navigation, page size | `keyboard.spec.ts` |
| Axe on every route/theme/viewport | `a11y.spec.ts` |

### Results

Two consecutive full runs were executed after the final build. Both completed
without retries.

| Run | Desktop | Mobile | Total | Duration |
| --- | --- | --- | --- | --- |
| 1 | 56 passed | 54 passed, 2 skipped | 110 passed, 2 skipped | 1.7 m |
| 2 | 56 passed | 54 passed, 2 skipped | 110 passed, 2 skipped | 1.6 m |

Flake notes: no flaky results in the final runs. During implementation, early
diagnostic runs surfaced genuine issues — a narrow mobile overflow, contrast on
tinted avatars/labels, a `dl` semantics violation, stale locator assumptions, and
a drag activation threshold. Those were fixed in the app or tests, not hidden
with retries or widened assertions. Local retries are `0`; CI uses one retry only
as a safety net.

## 5. Accessibility

### Automated checks

- `@axe-core/playwright` with WCAG 2.0/2.1/2.2 A/AA tags runs on:
  dashboard, applications, application detail, pipeline, interviews, analytics,
  settings, an unknown route, and an unknown application.
- Each route runs in light and dark themes, on desktop and mobile: **36 checks**.
- Only `serious` and `critical` impacts fail the suite. Final result: zero
  serious/critical violations. Lighthouse accessibility is **100** on every
  route in both form factors.

### Manual and structural checks

- Keyboard: skip link, primary navigation, dialogs (open, Escape, focus return),
  pipeline status menu, settings selects, pagination, and search/filter controls.
- Reflow: no horizontal overflow at 320 px or at a 640 px layout viewport
  (200% zoom equivalent) on all primary routes; the add-application dialog also
  fits.
- Reduced motion: E2E verifies animation/transition durations collapse under
  `prefers-reduced-motion: reduce`.
- Semantics: one `h1` per page, landmarks, table/caption structure, metric
  definition list, and non-color status labels/icons. Metric cards were corrected
  from a nested `div`/`dl` pattern to valid `dt`/`dd` children.
- Names and contrast: avatar labels no longer override the visible trigger name;
  decorative avatars are hidden from assistive technology; muted labels and
  tinted destructive controls were darkened to meet contrast.
- Screen-reader caveat: no real NVDA/JAWS/VoiceOver session was run in this
  environment. The review is structural (roles, names, focus order, live
  regions) plus axe and keyboard automation; a real SR pass remains a manual
  follow-up.

## 6. Performance

### Methodology

- Production build served by `next start` on the local machine.
- Lighthouse (via `npx lighthouse`) on every primary route plus application
  detail, mobile preset (default Lighthouse throttling) and desktop preset. The
  first mobile Settings run hit a Lighthouse trace error (`NO_NAVSTART`); that
  single route was rerun successfully and the successful result is reported.
- First-load JS is the sum of document-listed `/_next/static/chunks/*.js`
  scripts, reported raw and gzip. Additional chunks fetched during hydration
  (charts/dialogs) are counted separately.
- Large-workspace benchmark: a valid persisted payload with **1,000 applications
  and 3,000 interviews**. Each route was loaded three times in a fresh context;
  the table reports the median time from navigation to the route's ready marker
  (plus chart render where applicable), and the total long-task duration observed
  through 750 ms after ready. No CPU throttling was applied to the benchmark.

### Lighthouse

| Route | Mobile perf | Mobile a11y/BP/SEO | Desktop perf | Desktop a11y/BP/SEO |
| --- | --- | --- | --- | --- |
| Dashboard | 65 | 100 / 100 / 100 | 98 | 100 / 100 / 100 |
| Applications | 70 | 100 / 100 / 100 | 99 | 100 / 100 / 100 |
| Application detail | 73 | 100 / 100 / 100 | 99 | 100 / 100 / 100 |
| Pipeline | 78 | 100 / 100 / 100 | 99 | 100 / 100 / 100 |
| Interviews | 76 | 100 / 100 / 100 | 99 | 100 / 100 / 100 |
| Analytics | 68 | 100 / 100 / 100 | 98 | 100 / 100 / 100 |
| Settings | 81 | 100 / 100 / 100 | 99 | 100 / 100 / 100 |

The Phase V target (desktop performance ≥ 90, accessibility/best practices/SEO
≥ 95) is met on every route. Mobile performance does not meet 90; see deviations.

### First-load JS

| Route | Document scripts | Raw | Gzip |
| --- | --- | --- | --- |
| Dashboard | 20 | 1,183 KiB | 376 KiB |
| Applications | 19 | 1,173 KiB | 373 KiB |
| Application detail | 18 | 1,183 KiB | 376 KiB |
| Pipeline | 20 | 1,203 KiB | 385 KiB |
| Interviews | 19 | 1,181 KiB | 376 KiB |
| Analytics | 20 | 1,179 KiB | 375 KiB |
| Settings | 20 | 1,197 KiB | 380 KiB |

Observations:

- The shared client runtime dominates the baseline. Recharts is split behind
  `next/dynamic` and is not present on unrelated routes; when the dashboard or
  analytics chart hydrates it adds roughly 120–180 KiB gzip, which is why the
  all-scripts measurement through network idle reaches ~535–554 KiB on those two
  routes.
- No new performance dependency was added. Fonts remain Inter plus Geist Mono via
  `next/font`.
- Desktop Lighthouse is stable at 98–99. Mobile is limited by hydration of the
  client-rendered shell on a throttled CPU (LCP is a client-rendered dashboard
  header; TBT is the Next/React runtime). Future work would split the static
  page header into server-rendered markup and defer the add-application form,
  but that is a larger refactor than Phase V’s release-hardening scope.

### Large workspace (1,000 applications / 3,000 interviews)

| Route | Ready (median) | Wall time | Long tasks | Long-task total |
| --- | --- | --- | --- | --- |
| Dashboard | 1,595 ms | 1,597 ms | 2 | 231 ms |
| Applications | 1,389 ms | 1,394 ms | 1 | 267 ms |
| Pipeline | 2,035 ms | 2,038 ms | 1 | 623 ms |
| Analytics | 1,566 ms | 1,569 ms | 2 | 254 ms |

All four routes rendered the full workspace without errors. The pipeline is the
slowest because it mounts 1,000 draggable cards; Applications stays fast because
it paginates to 25 rows. This validates the decision not to virtualize in v1
while documenting the pipeline as the first candidate if datasets grow.

## 7. Release hardening

### Metadata and assets

- Root metadata: title template `%s · Trackora`, default title, description,
  application name, keywords, authors, Open Graph (locale, URL, 1200×630 image,
  alt), Twitter `summary_large_image`, and `metadataBase` from
  `NEXT_PUBLIC_SITE_URL` with a `http://localhost:3000` fallback.
- `src/app/icon.png` (512), `src/app/apple-icon.png` (180), and
  `src/app/favicon.ico` (64) are generated from the Trackora mark.
- `public/og.png` is a static 1200×630 social card; no runtime image dependency.
- Theme-color metadata supplies light (`#F5F7FB`) and dark (`#0B1020`) values
  with media queries.
- `.env.example` documents the optional absolute `NEXT_PUBLIC_SITE_URL`; no
  secrets or required server variables exist.
- `package.json` now has a description, author placeholder, and Node/npm engines
  (`>=20.9`, `>=10`). The project is released under the MIT License.

### Error handling

- Existing route-level `src/app/(app)/error.tsx` retained; added a test that
  verifies the explanation, dashboard link, and reset action.
- New `src/app/global-error.tsx` renders a standalone, inline-styled recovery
  screen with "Try again" and "Reload Trackora". Inline styles avoid depending on
  the app shell or CSS that may have failed.
- Unknown routes and unknown application IDs retain polished not-found states;
  E2E asserts both.

### Headers and CSP

`next.config.ts` sets:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` disabling camera, microphone, geolocation, payment, USB
- `Cross-Origin-Opener-Policy: same-origin`
- `poweredByHeader: false`

CSP was intentionally **not** enabled. The pre-paint theme script and Next.js
inline bootstrap scripts would require a nonce/hash pipeline; a permissive
`unsafe-inline` policy would provide little protection. This is documented here
and in the README rather than shipping a misleading header.

Robots and sitemap routes were intentionally omitted: Trackora is a local-first
single-workspace app whose canonical origin is optional, so generating a sitemap
from a localhost fallback would be incorrect. Deployment can add them when a
real origin is chosen.

### Content cleanup

- Stale "preview"/"Phase II" copy and test titles were updated or removed.
- The application-detail metadata description now describes the shipped screen.
- No `console.log`, TODO, FIXME, or dead default-view code remains in `src/`.
  `console.error` remains only in error boundaries, where it is the intended
  diagnostic hook.

## 8. Documentation and screenshots

- `README.md` rewritten for recruiters and developers: pitch, feature tour, live
  demo placeholder (`<!-- add Vercel URL -->`), screenshots, stack, setup,
  scripts, data/export/schema policy, metric definitions, architecture summary,
  accessibility/testing, deployment, limitations, and author placeholders.
- `docs/ARCHITECTURE.md`: runtime shape, routes, state/persistence, dates,
  import/export, analytics, accessibility, testing, performance, deployment, and
  deliberate boundaries.
- `docs/DECISIONS.md`: D1–D14 with implemented behavior plus amendments A1–A8.
- `docs/screenshots/`: 18 optimized JPEGs — six primary routes in light and dark
  at 1280×800, plus six mobile captures at 390×844. Total ≈1.08 MB.
- `TRACKORA_PHASE_5_REPORT.md`: this document.
- `LICENSE` contains the MIT License.

## 9. Verification evidence

| Check | Result |
| --- | --- |
| Preflight tree | Clean; HEAD `48ef9ed` (Phase IV). |
| Preflight `npm run check` | Passed before changes: 27 files / 206 tests. |
| Final `npm run check` | Passed after a clean `npm ci`: ESLint, `tsc --noEmit`, 28 files / 210 tests, production build. |
| Unit/component suite | 28 files / 210 tests passed. |
| Coverage before | 89.56% statements / 79.07% branches / 89.43% functions / 90.56% lines. |
| Coverage after | 89.36% statements / 78.99% branches / 89.41% functions / 90.32% lines. |
| Coverage delta | −0.20 pp statements, −0.08 pp branches, −0.02 pp functions, −0.24 pp lines. |
| E2E run 1 | 110 passed, 2 skipped in 1.7 m; no retries. |
| E2E run 2 | 110 passed, 2 skipped in 1.6 m; no retries. |
| Production smoke | 28 checks passed at 360/768/1024/1440; one `h1` visible and no horizontal overflow on every route. |
| Fresh install | `npm ci` installed 691 packages with 0 vulnerabilities; the following `npm run check` and production build passed. |
| Export/import round trip | Covered by E2E: export → clear → import produces identical normalized data. |

The small coverage decrease is explained by removing the `defaultView` code
paths/tests and adding subtractive parsing branches. No test was weakened or
skipped to improve the number; the new error-boundary test is outside the V8
coverage include list (`src/app/**`).

## 10. Deviations and known limitations

1. **Mobile Lighthouse performance (65–81) is below 90.** Desktop meets the
   target at 98–99. Mobile is dominated by client hydration of the shared
   Next/React runtime under Lighthouse’s mobile CPU throttling. Mitigations
   already present: dynamic charts, route-level code splitting, no third-party
   scripts, and static shell rendering. A future change should server-render the
   static page header and defer the application form; that was outside the
   Phase V “no new features / release hardening” scope.
2. **No real screen-reader run.** Automated axe, keyboard, focus, and structural
   checks pass, but NVDA/JAWS/VoiceOver verification requires a manual session.
3. **`lastMutationAt` is not persisted.** Avoided a storage-version bump for a
   non-essential convenience value (A6).
4. **CSP is not enabled.** Documented rationale above and in the README.
5. **Robots/sitemap are not generated.** The deployment origin is optional and
   not yet chosen.
6. **No deployment URL.** The README keeps the requested `<!-- add Vercel URL -->`
   placeholder.
7. **Local-storage-only model.** No cross-tab sync, merge import, accounts, or
   cross-device sync. These remain explicit product boundaries.

## 11. Phase V definition of done

- [x] E2E covers seed, CRUD, URL state, pipeline keyboard/pointer, interviews and
      cascade, analytics URL, export/import, rejected imports, storage recovery,
      blocked storage, theme pre-paint, not-found, reflow, zoom, reduced motion,
      keyboard, and axe.
- [x] Axe serious/critical violations: zero, both themes, both viewports.
- [x] Preference audit completed; dead `defaultView` removed; old exports still
      import; `pageSize` and `weekStartsOn` proven wired.
- [x] `lastMutationAt` persistence skipped deliberately to avoid a migration.
- [x] Release metadata, icons, favicon, OG image, theme-color, error boundaries,
      security headers, package metadata, and optional env documentation.
- [x] README, architecture, decisions, screenshots, and report.
- [x] Two clean full E2E runs after the final build, no retries.
- [x] `npm run check`, production smoke, fresh install, and production build.
- [ ] Live deployment URL — intentionally not provided in this phase.
- [x] One commit, no push, no destructive git operations.
