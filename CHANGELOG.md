# Changelog

## Unreleased

## 0.1.5 - 2026-12-22

**Highlights:** Prevent invalid dashboard filters from showing all statistics, keep malformed appcast requests from counting toward the wrong app, and wrap chart dates on narrow screens.

- Show a reset link for invalid dashboard filters instead of loading unfiltered statistics. Wrap chart date labels on narrow screens.
- Reject blank or repeated appcast identifiers before falling back to a different app, and reject whitespace-only bundle identifiers on direct ingest.
- Update Supabase JS, Oxfmt and Oxlint while retaining the supported Node.js range.

## 0.1.4 - 2026-12-21

**Highlights:** Count reports on the correct UTC day across midnight, block unsafe HTML in Sparkle feeds, enforce 24-hour realtime event retention, and fix security issues in build and test tools.

- Count Sparkle and direct reports on the UTC day they arrived even when app lookup crosses midnight. Direct ingest now returns 500 for registry parsing failures while still rejecting malformed request JSON with 400.
- Refuse upstream HTML from the appcast proxy while preserving plain-text XML feeds and sandboxing browser rendering with CSP and `nosniff`. Thanks @SebTardif. (#394)
- Remove realtime events older than 24 hours after event inserts. Thanks @SebTardif. (#395)
- Patch the transitive source-map-js denial-of-service vulnerability in Tailwind's build dependency chain.
- Remove the vulnerable cross-env/cross-spawn test launcher and run Vitest through Node directly, retaining warning suppression and Windows compatibility.
- Update Next.js, Radix Tooltip, Supabase, Framer Motion, TypeScript, and development tools while retaining Node.js 24.15 support. Thanks @dependabot. (#424–#433)
- Refresh Next.js, Supabase, Radix Tooltip, Recharts, test utilities, and build tooling while preserving supported Node.js versions and security overrides. Thanks @dependabot.
- Refresh Recharts, Testing Library, Vitest, Vite, type definitions, and lint tooling with compatible fixes while preserving supported Node.js versions and security overrides. Thanks @dependabot.
- Refresh Supabase, Recharts, tailwind-merge, Testing Library user-event, Vitest, PostCSS, Oxfmt, and Oxlint with compatible updates while retaining the supported Node.js range. Thanks @dependabot. (#407)
- Refresh Next.js, Supabase, animation, CSS, test, and lint dependencies while preserving the supported Node.js range. Thanks @dependabot. (#396–#405)
- Refresh Next.js, Framer Motion, PostCSS, Oxfmt, and Oxlint while preserving the supported Node.js range. Thanks @dependabot. (#387, #388, #389, #390, #391)
- Refresh Framer Motion, Vite, PostCSS, formatter, and type-aware lint tooling while preserving the supported Node.js range. Thanks @dependabot. (#381, #382, #383, #384, #385, #386)
- Refresh Next.js, React, Supabase, Radix, Framer Motion, and test tooling while retaining the supported Node.js range. Thanks @dependabot.
- Move macOS CI to the macOS 27 `xcode-27` runner.

## 0.1.3 - 2026-10-16

**Highlights:** Refresh Next.js, Supabase, and dashboard dependencies while retaining the supported Node.js runtime range.

- Refresh Next.js, Supabase, Radix Tooltip, Framer Motion, and development tooling while retaining the supported Node.js range. Thanks @dependabot.
- Refresh Framer Motion, Vite, and Node.js 24 types while preserving the supported runtime range. Thanks @dependabot.

## 0.1.2 - 2026-10-01

**Highlights:** Reliable stable app downloads, refreshed dependencies and security fixes, and verified Node.js 24 compatibility.

- Keep app downloads on the latest stable GitHub release even when more than 30 newer prereleases exist; fall back to prereleases only when no stable release exists.

- Refresh Next.js, Vitest, formatter, lint tooling, and pnpm while keeping Node.js 24 types aligned with the supported runtime.

- Update Next.js to 16.3.6 for the upstream `next/og` security fix and refresh Supabase, Framer Motion, Vite, and type-aware lint tooling. Thanks @dependabot.

- **Compatibility:** Align the supported Node range with the existing jsdom requirement: Node 24.15+ (24.x) or 26+; verify the exact minimum in CI and refresh runtime/development dependencies and pnpm. Thanks @dependabot.

## 0.1.1 - 2026-09-14

**Highlights:** Privacy-focused Sparkle appcast proxying and a live analytics dashboard, with complete report aggregation, reliable live filters, and consistent UTC calendar-day handling.

This first tagged release summarizes the existing service and its maintenance updates.

- Proxy Sparkle update checks identified by bundle identifier, app name, or User-Agent, preserving custom stable XML feed URLs and prerelease channel mapping.
- Show daily users, version adoption, macOS versions, CPU architecture, hardware models, languages, memory, core counts, and hourly activity in a redesigned light and dark dashboard with app and date filters.
- Hash client IPs per UTC day without storing raw addresses, and keep Vercel Web Analytics opt-in.
- Redirect registered GitHub app download links to a DMG release asset, preferring stable releases over prereleases.
- Keep filtered KPIs and charts consistent during live updates, isolate subscription lifetimes, connect the activity feed, and render zero values and keyboard-accessible KPI explanations.
- Bound long-range charts to 1,000 intervals without dropping totals, distinguish years and bucket widths, and label report counts accurately.
- Count every report and daily client hash and load complete long-range chart series beyond PostgREST row limits, with an aggregate RPC and pagination for deployments awaiting the migration.
- Keep receipt timestamps, daily IP hashes, event totals, and milestone dates aligned when telemetry writes cross UTC midnight.
- Accept large numeric build versions and order numeric version notifications correctly; serialize concurrent check-ins so one daily client emits one new-user event.
- Resolve GitHub download and feed URLs by their actual host, normalize clone URLs, and match download identifiers literally.
- Finish appcast telemetry writes after responding, match app names literally, and record the identifier that actually resolved the app.
- Reject malformed direct-ingest payloads and invalid integer fields before database access, and return a client error for unknown applications.
- Restore the version-adoption timeline, validate app filters, and handle partial dashboard data failures independently.
- **Compatibility:** Use UTC calendar days consistently in dashboard filters, chart labels, and SQL buckets; prevent browser time zones from shifting selected dates and accept UUID v7 app filters.
- Build tooling now requires pnpm 12.4.1 to use the current stable package-manager toolchain; Node.js 24 remains supported.
- Update tailwind-merge to 3.7.0, align Recharts' react-is peer with React 19.3, and refresh transitive dependencies; verify Node.js 26 and PostgreSQL 18 alongside the existing Node.js 24 and PostgreSQL 17 checks.
- Refresh runtime and development dependencies, including Next.js 16.3.5, React 19.3, Supabase JS 2.116, Supabase SSR 0.12.7, Lucide 1.45, Zod 4.6, and TypeScript 7, and align CI with pnpm 11.26.0 while retaining Node.js 24 support. Thanks @dependabot.
- Remove unused UI dependencies, update testing to Vitest 5, and consolidate CI while retaining Linux, macOS, and Windows checks.
- Clarify Supabase bootstrap and migration order, public dashboard access, app registration, direct-ingest versus feed URLs, and self-hosting configuration.
