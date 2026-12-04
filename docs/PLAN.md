# Mafoh build plan

Sources of truth
- Screens, words, order and behaviour: `reference/Mafoh_Prototype.html` (live: https://claude.ai/artifact/MN54NUz7PvqhyRvA93PQDH)
- Data, security, money, AI, admin: `reference/Mafoh_Product_and_Technical_Spec_v2.0.docx` (text copy alongside)
- How to build: `reference/Mafoh_Build_Prompts_v1.0.docx`

If the prototype and the spec conflict on a screen, the prototype wins. On data, money, security or AI, the spec wins.
Anything unclear goes in `docs/QUESTIONS.md`.

## Repo layout

```
app/                 Next.js App Router routes (learner app, /admin, /api)
packages/
  db/                Drizzle schema, client (PGlite locally, Postgres in prod), seed
  identity/          users, sessions, roles, consents, OTP
  funnel/            Check-up questions, Map rules, opportunities, imagine, preview scenes
  business/          business profile, uploads, extraction, sim_world
  learning/          levels, lessons, segments, questions, progress, challenges, certificates, placement
  agents/            agent templates, tools catalogue, user agents and versions
  simulation/        scripted engine (ported from the prototype), runs, events, impact, approvals
                     live/ : agent runtime on the AI gateway
  ai/                AI gateway, prompt library, usage meter (only place that calls a provider)
  billing/           plans, prices, Paystack, entitlements, coupons, referrals
  engagement/        guide, streaks, badges, share cards, notifications
  admin/             admin API helpers, audit log, flags, api connections
  ui/                design system, Foh, Logo, PhonePlayer
reference/           prototype and spec (never shipped)
docs/                plan, decisions, status, questions, QA and security reviews
tests/               Playwright end-to-end tests (360, 390, 1280 px)
```

Modules are imported as `@mafoh/<module>`. UI never touches the database directly; route handlers
and server actions call a module's exported functions. Modules never read another module's tables.

## Milestones

| Milestone | What is done | Phone check |
|---|---|---|
| M0 Foundation | Repo, design tokens, UI kit, Foh, Logo, database and seed, auth, flags, PWA shell, CI | Installs to home screen, sign-in works |
| M1 Funnel | Welcome, goal, Check-up, Map, board, imagine, preview with the scripted phone player and swipe cues | Ad link to preview in under 4 minutes |
| M2 Pay and onboard | Sign-up, Paystack, entitlements, twin intro, data upload, placement, Home with guide | Pay in test mode, see journey and tour |
| M3 Learn | Roadmap, lessons, questions from video, labs, challenges, certificates | Finish one lesson and one challenge |
| M4 Build and simulate | 12 agents scripted; live for wa and sb behind a flag; Studio; results in phone; approvals; Your phone | Build an agent, remove a tool, watch the difference |
| M5 Admin and content | Content studio, agent templates, API connections, Admin MCP, costs, audit | Add a video and questions, publish, see it in the app |
| M6 Launch check | QA, security review, performance, analytics, production deploy | Full journey on a cheap Android over mobile data |

Launch slice first (spec 15.1). Everything else goes behind feature flags.

## Agent system (16-layer architecture, approved 4 December 2026)

The approved architecture replaces spec sections 7, 8 and 14.6 where they differ. Gaps are listed in
`docs/ARCH-AUDIT.md`, and design choices are recorded in `docs/DECISIONS.md` (D7 to D14). The work runs as two
tracks, so launch work does not stop.

### Track L: launch screens (continues now)
- M1: review and finish the PhonePlayer (unreviewed work from an interrupted worker), then check the funnel end to end.
- M2: business data, placement, app shell, Home with guide.
- M3: roadmap, lessons, labs, challenge. Certificates go through a `levelGate()` hook (D11), so agent targets plug in
  later without changing the screens.

### Track A: one agent end to end (upgrade items 1 to 7, Content Creator first)

| Step | Upgrade item | Package | Delivers | Migrations |
|---|---|---|---|---|
| A1 | 1 Model adapter | `packages/ai` | Common request and response format, tiers in `settings` (`ai.tiers`), `router(role, stepType)`, retry once then backup model, call recording, Anthropic adapter, fake adapter for tests | `ai_calls` + tier, agent_kind, step_seq |
| A2 | 6 Toolshed (core) | `packages/toolshed` | Tool registry with model-facing description, zod and JSON schema, risk, group; social and studio groups plus `search_business_profile`, `search_past_results`; allow-list check | `tools` + group, model_description |
| A3 | 5 Environment | `packages/simulation` | Business state (products, stock, customers, followers, orders, sales, posts, DMs, calendar, money); snapshots (save, restore, reset, templates); world simulator with quality signals and seeded randomness; phone driver (tool call to phone actions to spec 8.2 events); phone queue as a virtual timeline per business (D8) | `twins`, `twin_snapshots`, `phone_queue`, `events` |
| A4 | 2 Harness | `packages/harness` | Agent loop, tool runner `{ok, data or error, hint}`, blueprint runner (scripted, agent, check, approval, simulate, report; branches; at most 2 retries), rules enforcer, stop controller with a final report, recorder with a "why I did this" note | `run_steps`; `runs.status` adds `waiting_for_approval` and `stopped` |
| A5 | 3 Context and 4 Memory | `packages/harness` | 6-layer context builder with token budget and step summaries; versioned system rules in the prompt library; short-term memory per run; `agent_memory` capped notes | `agent_memory`, `prompts` |
| A6 | 9 Guardrails (minimum for A) | `packages/harness` | Pre-action permission and allow-list check, limits (steps, 2 retries, cost, time) with clean stops; guard checks on learner instructions and public outputs (incl. Africans in images of people) | `guard_checks` |
| A7 | 7 Definition, builder, blueprint | `packages/agents`, `app/(app)/build` | 8-field definition; 7-step builder mapped to it; Content Creator blueprint (10 steps); run API with SSE into the PhonePlayer; scripted mode as an all-scripted blueprint (D7) | `blueprints`, `agent_versions` + goal, role, blueprint_id, limits; `triggers` |

Demo at the end of Track A: build the Content Creator in the builder, give it "Design a flyer and post it".
Watch it decide, write, create in Studio, fail the brand check on a wrong colour, fix it, wait for approval, post
through the phone queue at human pace, receive results as notifications, and write its report. Replay shows a
"why I did this" note on each decision.

### Track B: rest of the single-agent system (items 8 to 11, before launch where marked)
- **B1, item 8 testing and scoring:** test scenarios as snapshots; auto checks, judge and results score; level gates
  through `levelGate()`; replay notes. Before launch.
- **B2, item 9 guardrails:** per-level approval defaults and limits in admin. Before launch.
- **B3, item 10 other agents:** blueprints and scenarios for Sales (`sb`), Operations (`ops`), Customer Care (`wa`)
  and Analyst (`advisor`), then the other 7. The scripted blueprints for all 12 ship at launch. Which agents run live
  at launch is in QUESTIONS.md.
- **B4, item 11 orchestration:** event bus, triggers and scheduler, conflict claims, run states. Before launch for
  "Switch {name} on".

### Track C: after launch
- Item 12 teams: behind the `teams` flag; `team_tasks` table.
- Item 13 monitoring and improvement. The daily spend cap and cost alerts ship with live mode, before launch; the
  dashboards and regression suite come after.
- Item 14 admin additions: built inside M5. Tier settings and the limits editor are needed before launch for the
  first acceptance test.

## Order of work

1. M0 foundation (one owner, before parallel work).
2. Port the prototype's content and pure logic into typed, tested modules:
   funnel (CUQ, PARTS, OPPS), agents (AGENT_KINDS, GEN, TOOLINFO), learning (LEVELS),
   simulation (respond, personas, sceneFor, taskScene, impactData, impactScene, makePosts).
3. PhonePlayer React component (scripted scenes) used by preview and the builder.
4. Funnel screens (M1), then pay and onboarding (M2), learning (M3), builder (M4), admin (M5).
