# Status

Updated: 4 December 2026

## Done
- M0 foundation (partial): Next.js 16.5 App Router, TypeScript strict, Tailwind 4, module folders with `@mafoh/*` aliases,
  design tokens and component styles ported from the prototype (light and dark), Foh in all 7 moods, Logo, icons,
  spot illustrations, confetti, Drizzle schema for the spec 14.3 tables, first migration, idempotent seed
  (levels, 33 lessons with placeholder video segments and timestamped questions, 12 agent templates, tools, tasks,
  prices, flags, settings), PGlite locally / Postgres by `DATABASE_URL`, signed sessions, phone OTP (Termii adapter,
  dev mode), PWA manifest.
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
  (`ALLOW_TEST_OTP`, `ALLOW_TEST_PAYMENTS`); `/dev` pages are not served in production.

## In progress
- M2: business data page, placement screens, app shell and Home with guide.

## Next
- M3 learning screens, M4 agent builder and Your phone, M5 admin, CI and Playwright suite.

## Blocked or at risk
- Local machine memory: another program (ffmpeg, about 9.5 GB) leaves almost no memory free, so PGlite tests and the
  dev server can crash locally. Not a code problem; re-run when memory is free.
