# Mafoh build plan

Sources of truth
- Screens, words, order and behaviour: `reference/Mafoh_Prototype.html` (live: https://claude.ai/artifact/MN54NUz7PvqhyRvA93PQDH)
- Data, security, money, AI, admin: `reference/Mafoh_Product_and_Technical_Spec_v2.0.docx` (text copy alongside)
- How to build: `reference/Mafoh_Build_Prompts_v1.0.docx`
- Agent system scope: the founder's scope correction of 5 December 2026 (below). Deferred work: `docs/LATER.md`.

If the prototype and the spec conflict on a screen, the prototype wins. On data, money, security or AI, the spec wins.
Anything unclear goes in `docs/QUESTIONS.md`.

## Hard requirement: everything works with no AI keys
No AI provider key is available yet. The product must work completely and give correct results without one:
- Every agent runs in scripted mode through the same harness, phone queue, safety code rules and scoring.
- The model-shaped steps (agent turns, safety check, judge) use the built-in **practice model** adapter, which
  answers in the same request and response format as a real provider, using deterministic rules.
- Adding a provider later means adding one adapter file in `packages/ai` and setting the tier models in settings.
- Tests run with no keys and must cover the full journey.

## Repo layout

```
app/                 Next.js App Router routes (learner app, /admin, /api)
packages/
  db/                Drizzle schema, client (PGlite locally, Postgres in prod), seed
  identity/          users, sessions, roles, consents, OTP
  funnel/            Check-up, Map rules, opportunities, imagine, preview
  business/          business profile, uploads, extraction
  learning/          levels, lessons, questions, progress, challenges, certificates, placement
  agents/            agent templates, tools catalogue, user agents and versions
  ai/                model adapter: tiers, router, providers (practice model now), retry and fallback, metering, caps
  harness/           the one agent engine: tool loop, limits, stop reasons, recorder, policies (scripted, model)
  simulation/        business state, scripted content, phone driver, phone queue, safety rules, quality and results
  billing/           plans, prices, Paystack, entitlements
  engagement/        guide, streaks, share cards, analytics
  admin/             admin API, audit log, flags, settings
  ui/                design system, Foh, Logo, PhonePlayer
reference/  docs/  tests/
```

## Agent system for launch (scope correction, 5 December 2026)

Build order:
1. **Model adapter** (`packages/ai`): one request and response format; tiers `fast` and `strong` in settings
   (main and backup model each); retry once then backup; every call recorded in `ai_calls` (tokens, cost in kobo,
   tier, run, step); per-user and daily spend caps, and when a cap is hit the run falls back to scripted mode with a
   reason. Providers: `practice` (built in, no key). Real providers are added later as one file each.
2. **Business state**: `twins` table (state, version, start copy), created from the business profile; runs change
   it; "Reset to start" restores the start copy and never touches learner progress. Replaces `sim_worlds`.
3. **Harness** (`packages/harness`): tool loop with allow-list check and zod validation on every call; tool results
   `{ok, data | error, hint}`; max steps, max 2 retries, max cost, max time; clean stop with a reason; recorder in
   `run_steps` (tool, result, time, cost, one-line why). Policies: scripted (all 12 agents) and model (customer
   reply and sales, behind `engine.live.wa` and `engine.live.sb`).
4. **Phone driver and phone queue**: tool calls become human-pace phone actions (spec 8.3); one queue per business as
   a timeline of non-overlapping slots; the model never taps screen positions.
5. **Safety checks**: code rules plus a cheap model check (fast tier) on learner instructions before saving, and on
   posts, replies and image prompts before they appear; image prompts with people must show Africans;
   recorded in `guard_checks`.
6. **Quality-based results**: run score = rule checks + short judge prompt (fast tier); the score scales simulated
   likes, DMs and orders; seeded randomness stored per run so replays match.

Demo: the customer reply agent built in the builder, given a task, running through the harness (practice model),
queued on the phone, checked by safety, scored, and its results shown inside the phone. Then the sales agent.

## Milestones

| Milestone | What is done | Phone check |
|---|---|---|
| M0 Foundation | Repo, design tokens, UI kit, Foh, Logo, database and seed, auth, flags, PWA shell, CI | Installs to home screen, sign-in works |
| M1 Funnel | Welcome, goal, Check-up, Map, board, imagine, preview with the phone player and swipe cues | Ad link to preview in under 4 minutes |
| M2 Pay and onboard | Sign-up, Paystack, entitlements, twin intro, data upload, placement, Home with guide | Pay in test mode, see journey and tour |
| M3 Learn | Roadmap, lessons, questions from video, labs, challenges, certificates | Finish one lesson and one challenge |
| M4 Build and simulate | Agent system above; builder; 12 agents scripted; wa and sb live by flag; results in phone; approvals; Your phone | Build an agent, remove a tool, watch the difference |
| M5 Admin and content | Content studio, agent templates, tier and cap settings, API connections, Admin MCP for content, audit | Add a video and questions, publish, see it in the app |
| M6 Launch check | QA, security review, performance, analytics, production deploy | Full journey on a cheap Android over mobile data |

## Phase 2: new curriculum, Level 1 and 2 simulators, public curriculum page (5 December 2026)

Source: `reference/Mafoh_Curriculum_and_Simulators_v1.0.docx` (text copy alongside) plus the Phase 2 prompt. Where they
differ on pass rules or scoring, the prompt wins (for example Levels 1 and 2 pass on 1 star, not 2).
Phase 1 tests remain paused until the machine has free memory (STATUS.md); building continues.

1. **Curriculum content.** New Level 1 and 2 lessons and a draft Level 4 (8 lessons), each with habit, outcome,
   video brief (admin only), mission id. New questions per lesson (placeholder segments until real videos).
   Habit and outcome on lesson cards and pages; Level 4 "Coming soon, included in your plan" until published;
   video brief beside the segment editor in admin. Level 3 unchanged (habits assigned: see DECISIONS D17).
2. **Mission framework** (`packages/missions`). Missions as data in a `missions` table (seeded, edited in admin):
   snapshot, goal, steps, success rules, scripted responses, star thresholds, Foh hint, worked example, Toolkit items.
   `mission_attempts` stores every try. A score card in the Mafoh app inside the phone. Toolkit saves automatic.
3. **Leniency** (`packages/missions/score.ts`). Fuzzy, generous scoring; 1 star passes in Levels 1 and 2; hint after
   2 tries, "Show me how" after 3, never blocked after that. Level pass rules and every threshold are per-level admin
   settings. Certificates go through one `levelGate()`.
4. **Level 1 simulator "AI on your phone".** Ask AI app (original design) with word-by-word replies, send to, saved
   prompts, attach from Files, business brief and show-guesses switches; learner-driven phone (no agent finger).
   Scripted rubric scorer picks weak, okay or strong replies built from the learner's own business. Live mode behind
   `live_ask_ai` (fast model, judge, allowance, scripted fallback). All 12 missions.
5. **Level 2 simulator "Agent Workshop".** Tiles that unlock by lesson, Run opens the phone (harness, phone queue,
   finger), Run 1 versus Run 2 in the Mafoh app, chatbot mode, rule builder, memory switch, Control Room with Pause and
   Correct, attack messages, handoff. All 12 missions, scripted by default, live by per-mission flags.
6. **Public curriculum page** `/curriculum` (no login): four levels, expandable lessons with outcome and mission,
   habit tags, "How every lesson works", Check-up call to action and price, SEO, `#level-n` anchors, analytics.

7. **Celebrations and gamification** (founder, 5 December 2026). Tiered celebrations: small (step or task: toast,
   confetti burst, chime, Foh quick cheer), medium (lesson or mission: stars filling one by one with sounds, confetti,
   Foh gestures), big (level or certificate: full screen, fanfare, Foh with medal, badge). XP, badges, streak
   milestones. Sounds made with the Web Audio API (no audio files). Celebration sounds on by default with their own
   switch; low-data and reduced motion tone everything down.

Order: 1, 6 (small, independent), 2 and 3, 7, 4, 5. A short report after each part.

## Order of work (phase 1, done)
1. Review and finish the PhonePlayer (its worker was interrupted).
2. Agent system items 1 to 6, then the builder (M4) on top of it.
3. Launch screens M2 and M3 alongside.
