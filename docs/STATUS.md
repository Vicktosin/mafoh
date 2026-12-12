# Status

Updated: 4 December 2026

## Done
- M0 foundation (partial): Next.js 16.5 App Router, TypeScript strict, Tailwind 4, module folders with `@mafoh/*` aliases,
  design tokens and component styles ported from the prototype (light and dark), Foh in all 7 moods, Logo, icons,
  spot illustrations, confetti, Drizzle schema for the spec 14.3 tables, first migration, idempotent seed
  (levels, 33 lessons with placeholder video segments and timestamped questions, 12 agent templates, tools, tasks,
  prices, flags, settings), PGlite locally / Postgres by `DATABASE_URL`, sign-in (now Supabase Auth, see DECISIONS D3), PWA manifest.
- Scripted simulation engine for all 12 agents (`packages/simulation`), 45 unit tests passing.
- PhonePlayer (`packages/ui/phone`): phone workspace at human pace, 14 apps, notifications, explore mode.
- Funnel screens: welcome, goal (career waitlist), Check-up (9 questions), building, Business Map, opportunities,
  imagine, imagine build, preview with swipe cues and phone player, sign-up, log-in, twin intro.
- Billing: Paystack initialise, server verify, signed webhook, idempotent entitlements, instalments, test mode dialog,
  pay, pay failed, callback, welcome after payment.
- Learning module server functions (roadmap, lesson, answers, progress, placement, certificates).

- Agent system for launch (scope correction, 5 December 2026), all working with NO AI key:
  1. Model adapter `packages/ai`: provider-neutral format, tiers fast and strong in settings, retry once then
     backup, every call recorded with tokens and cost, per-user and daily caps with fallback to scripted mode.
     Practice provider built in; Anthropic adapter ready for a key. 10 unit tests.
  2. Harness `packages/harness`: tool loop, allow-list and zod checks, `{ok, data | error, hint}`, limits
     (steps, 2 retries, cost, time), clean stop reasons, recorder with a why note per step. 28 unit tests.
  3. Phone driver and one phone queue per business (timeline slots, no overlap).
  4. Saved business state with "Reset to start" (learner progress untouched).
  5. Safety checks: code rules plus model check on instructions, replies, posts and image prompts.
  6. Quality-based seeded results: rule checks plus judge scale the simulated results.
  - Agent builder `/build/[kind]` (7 steps) with runs and results inside the phone; switch on.
  - End-to-end smoke test `tests/smoke.mjs`: 20 checks pass against a production build.
- Production safety: test codes and test payments are refused in production unless a staging server opts in
  (`ALLOW_TEST_LOGIN`, `ALLOW_TEST_PAYMENTS`); `/dev` pages are not served in production.

- All launch screens built (5 December 2026):
  - App shell (side panel, bottom tabs, rail, Phone button, install), Home with Your guide, journey overview,
    spotlight tour (phone and desktop), "Take me there" hints, guide state on the server.
  - Business data: 7 upload cards, spreadsheet and CSV reading with review and confirm, price list editor,
    how you work; owner prices flow into every agent run.
  - Reassure, placement with result and free level choice.
  - Roadmap, level, lesson player (video segment with resume, questions from the video with timestamp,
    explanation and "rewatch this part", practise, all 9 labs, simulate, celebration), challenge (5 questions,
    pass with 4, retry wait), level-up, certificate, public /verify page, share card image, referrals with
    first-payment discount.
  - Simulators, Your phone (all agents, explore, background notifications), approvals, toolkit, profile (plan,
    business, certificates, theme, sound, low-data, reminders, marketing consent, delete business data, close
    account, journey and replay tour, log out).
  - Admin: 2FA (TOTP), roles, audited Admin API; overview; levels and lessons with video segments, timestamped
    questions, draft/review/published, history and rollback; agent templates (reach the builder); AI tiers, model
    prices, encrypted API key, caps, run limits, prices, feature flags (enforced); learners with access fixes and
    roles; audit log. Admin MCP server (/api/admin/mcp) for the content agent, drafts only.
  - Offline: service worker for the shell, offline page and banner.
- Phone queue: a run the learner starts by hand cuts short their own unwatched earlier run (founder: best experience).

## Paused until the machine has free memory (founder, 5 December 2026)
- `tests/smoke.mjs` extended to the full journey (learner screens, owner prices, placement, all Level 1 lessons,
  challenge, certificate, verify, share image, delete data, admin 2FA, settings, audit, MCP limits). It needs a
  production server, which runs out of memory while ffmpeg holds about 9.5 GB. Run it with a fresh PGLITE_DIR and
  SMOKE_EMAIL listed in ADMIN_EMAILS, with ALLOW_TEST_LOGIN=1 (see the script header).
- `packages/harness/service.test.ts` and `packages/db/db.test.ts` (PGlite inside the test runner).
- Browser checks at 360, 390 and 1280 px (Playwright).

## Next
- Run the paused tests; fix what they find.
- CI pipeline, Sentry and PostHog wiring, Playwright suite.
- Refund flow with Paystack live keys; Google sign-in once a client id exists.

## Blocked or at risk
- Local machine memory: another program (ffmpeg, about 9.5 GB) leaves almost no memory free, so PGlite tests and the
  dev server can crash locally. Not a code problem; re-run when memory is free.

## Phase 2 progress (2026-12-05)
- Parts 1, 6: done (curriculum content, public /curriculum page).
- Parts 2, 3: done (mission framework, lenient Level 1 and 2 rules, admin-editable thresholds and per-level rules).
- Part 4: Level 1 simulator built (learner-held phone, Ask AI app, 12 missions, score card, live Ask AI behind `live_ask_ai`).
  Not yet checked in a browser: the machine has about 0.1 GB free while the video export runs.
- Part 7: celebrations, XP, ranks and badges built.
- Part 5 (Level 2 Agent Workshop): built (12 missions, scripted). Live mode per mission not built yet.

## Since phase 2 (2026-12-12)
- Lesson videos by role (main, second, backups), US dollar prices, phone numbers from any country, Supabase Storage
  for uploads.
- Sign-in moved to Supabase Auth (email and password, Google, email code, password reset); SMS codes removed
  (DECISIONS D3). Needs a Supabase project: see `.env.example`.
