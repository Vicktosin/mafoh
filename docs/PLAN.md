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

## Order of work

1. M0 foundation (one owner, before parallel work).
2. Port the prototype's content and pure logic into typed, tested modules:
   funnel (CUQ, PARTS, OPPS), agents (AGENT_KINDS, GEN, TOOLINFO), learning (LEVELS),
   simulation (respond, personas, sceneFor, taskScene, impactData, impactScene, makePosts).
3. PhonePlayer React component (scripted scenes) used by preview and the builder.
4. Funnel screens (M1), then pay and onboarding (M2), learning (M3), builder (M4), admin (M5).
