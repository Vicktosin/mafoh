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

## In progress
- M2: business data page, placement screens, app shell and Home with guide.

## Next
- M3 learning screens, M4 agent builder and Your phone, M5 admin, CI and Playwright suite.

## Blocked or at risk
- Local machine memory: another program (ffmpeg, about 9.5 GB) leaves almost no memory free, so PGlite tests and the
  dev server can crash locally. Not a code problem; re-run when memory is free.
