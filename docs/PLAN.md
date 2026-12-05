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

## Order of work now
1. Review and finish the PhonePlayer (its worker was interrupted).
2. Agent system items 1 to 6, then the builder (M4) on top of it.
3. Launch screens M2 and M3 alongside.
