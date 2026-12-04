# Architecture audit: the 16-layer agent system

Date: 4 December 2026. Baseline: commit `a4d17f3`.
This audits the codebase against the founder-approved 16-layer agent architecture, which replaces spec v2.0
sections 7, 8 and 14.6 where they differ. No code was changed for this audit.

## Summary

The codebase today is a **scripted simulation**, not an agent system. A pure TypeScript engine
(`packages/simulation`) produces finished phone scenes directly from the learner's tool switches and rules. There is
no model call, no agent loop, no persisted business state, no phone queue and no blueprint concept anywhere.

What is reusable:
- The **scene and event format** (`packages/simulation/types.ts`) and the **PhonePlayer** (`packages/ui/phone`).
  They become the output of the new phone driver, so the player stays as it is.
- The **scripted engine's content**: the customer lines, personas, posts, impact numbers and per-agent stories.
  They become the scripted steps of all-scripted blueprints.
- The **database tables** for runs, events, versions, flags and settings, which need columns added rather than a redesign.

Overall risk if nothing changes: launch can ship on scripted mode (the learner experience is the same). But nothing
the learner writes in Instructions has a real effect, live AI cannot be switched on, and the level gates and
guardrails in the new architecture cannot exist.

| # | Layer | Exists now | Status |
|---|---|---|---|
| 1 | Models | `ai_calls` table only | Missing |
| 2 | Harness | Regex reply engine `respond()` | Missing |
| 3 | Context | Instructions text, regex-checked for "pidgin" etc | Missing |
| 4 | Memory | In-memory `World`; separate `progress` table | Mostly missing |
| 5 | Environment | `World` (items, orders, refunds); seeded `rnd` | Partial |
| 6 | Toolshed | `TOOLS` catalogue (label, description) | Partial |
| 7 | Agents | Catalogue templates, `user_agents`, `agent_versions` | Partial, no blueprints |
| 8 | Sub-agents | None | Missing (after launch) |
| 9 | Super agents | None | Missing (after launch) |
| 10 | Orchestration | Trigger labels as strings | Missing |
| 11 | Guardrails | zod on server actions; 2 rules hard-coded in `respond()` | Mostly missing |
| 12 | Testing | 45 engine unit tests; `runSummary` flags | Partial |
| 13 | Monitoring | `track()` stub | Missing |
| 14 | Improvement | None | Missing |
| 15 | Admin | `feature_flags`, `settings`, `api_connections`, `audit_log` tables | Tables only |
| 16 | Export | None | Missing (later by design) |

## Layer by layer

### 1. Models (`/packages/ai`)
- **Exists:** `ai_calls` table in `packages/db/schema.ts` with user, run, purpose, provider, model, tokens,
  `cost_kobo`, latency and cached. `api_connections` table for encrypted keys. No `/packages/ai` folder, no provider
  SDK installed, no Anthropic client.
- **Missing:**
  - A request and response format shared by every provider.
  - Tiers in settings: large, fast, creative, guard, simulator, judge.
  - `router(role, stepType)`.
  - Retry, then fallback to the backup model in the same tier.
  - Call recording.
  - `ai_calls` lacks `tier`, `agent` and `step` columns.
- **Risk:** live mode cannot exist. Any later shortcut that calls a provider from a feature module would break the
  rule that only `/packages/ai` talks to providers, and would bypass cost recording.

### 2. Harness (`/packages/harness`)
- **Exists:** `packages/simulation/respond.ts`. `respond(agent, world, msg, log)` matches the customer's message
  against regular expressions and returns a fixed reply plus flags, writing a `ToolLog`. `sceneFor` in `scenes.ts`
  then builds finished scenes per agent kind. There is no loop, no stop reasons, no limits and no per-step record.
  The `runs` and `run_events` tables exist but nothing writes to them.
- **Missing:** the agent loop, tool runner (`{ ok, data | error, hint }`), context manager, memory manager, blueprint
  runner, rules enforcer, stop controller with a clean final report, and recorder with a "why I did this" note per step.
- **Risk:** the highest risk. Without one harness, each agent kind stays hand-coded in `scenes.ts`, about 600 lines
  of per-kind branches. Each new agent multiplies that, and live and scripted mode would drift apart.

### 3. Context
- **Exists:** `AgentConfig.instr` (`packages/simulation/agent.ts`) is the learner's instructions as one string. It is
  only read by `has_()` regex checks in `respond.ts`, for example whether "pidgin" appears.
- **Missing:**
  - The 6 ordered layers: system rules, agent definition (untrusted), business profile, task with success criteria,
    working state, and retrieved knowledge.
  - A versioned prompt library for the system rules.
  - Token budgeting and summarising older steps.
  - Sub-agent briefs.
- **Risk:** prompt-injection exposure the moment live mode starts, unless layer 1 is fixed and the learner's text is
  fenced as untrusted.

### 4. Memory
- **Short-term memory (per run):** none. The `ToolLog[]` arrays inside `respond` are the closest thing.
- **`agent_memory`:** no table, no UI.
- **Twin state:** `World` (`packages/simulation/world.ts`) is rebuilt in memory on every render by `makeWorld()` from
  the Check-up answers and the sample price list. `respond()` mutates a clone. Nothing persists, there are no versions
  and no snapshots. A `sim_worlds` table exists in the schema but is unused, and it has no followers, posts, DMs or
  sales history.
- **Learner progress:** `progress`, `attempts`, `placements` and `certificates` are separate tables owned by
  `packages/learning`. Agents never read them. This already meets the rule that agents never see learner progress.
- **Risk:** without persisted state, an agent's results in one run (orders, followers, stock) vanish. "Reset to a
  snapshot" and the level test scenarios cannot work.

### 5. Environment (`/packages/simulation`)
- **Exists:**
  - `World` with items (name, price, stock, reorder level), orders, handoffs and refunds.
  - Seeded randomness: `rnd(seed)` in `packages/shared/format.ts`, used by `impact.ts` and `notifications.ts`.
  - A crude quality signal: `csQuality(a)` in `preview.ts` scales post likes by tools switched on and instruction length.
  - `makePosts` invents likes, comments and reach. `trafficNotif` invents background notifications.
- **Missing:**
  - The full data model: customers, followers, sales history, posts, DMs, calendar and money.
  - A world simulator that turns quality signals (judge score, timing, brand fit, price shown, reply speed) into outcomes.
  - The **phone action queue**, one per business.
  - The **phone driver**, which turns tool calls into open, tap, type, scroll and close actions. Today scenes are
    authored as whole screens.
  - Snapshots (save, restore, reset) and the template library.
- **Partly there:** in `packages/ui/phone` the PhonePlayer already plays one scene list strictly one step at a time
  at human pace (`timing.ts`: `humanDur`, `buildSteps`). It does this on the client, for one scene list only. Two
  agents cannot share it.
- **Risk:** the acceptance test "two agents never use the phone at the same time" is impossible today. Only the
  player's pacing would carry over.

### 6. Toolshed (`/packages/toolshed`)
- **Exists:**
  - `TOOLS` in `packages/agents/catalogue.ts`: 54 tools with a label, a short description for the learner, and
    `risk: "approval"` on 3 of them.
  - A seeded `tools` table with `schema jsonb` left empty `{}`.
  - Allow-lists exist per agent template (`AgentTemplate.tools`) and per learner choice (`AgentConfig.tools`).
- **Missing:**
  - Descriptions written for the model.
  - JSON schemas.
  - Groups (social, studio, business, team, knowledge).
  - The new tools named in the upgrade: `add_caption`, `publish_post`, `read_comments`, `reply_comment`,
    `read_dms`, `reply_dm`, `generate_image`, `generate_video`, `create_pdf`, `create_epub`, `apply_brand_style`,
    `view_orders`, `update_order_status`, `update_stock`, `create_invoice`, `read_sales_report`, `assign_task`,
    `send_report`, `request_approval`, `search_business_profile`, `search_past_results`.
  - Tool implementations against stored state.
  - An MCP server.
- **Naming overlap to resolve:** spec 7.4 names such as `create_post`, `schedule_post` and `design_image` versus the
  new group names such as `publish_post` and `generate_image`. See D9 in DECISIONS.md.
- **Risk:** without schemas and model-facing descriptions the model cannot call tools reliably. Without an MCP
  boundary, export later means rewriting agent definitions.

### 7. Agents (definition, builder, blueprints)
- **Exists:**
  - `AgentTemplate` in the catalogue: kind, title, default name, goal, tools, triggers, example instructions, tasks,
    and the scripted events and metrics for 8 kinds.
  - Tables: `agent_templates`, `user_agents` (name, live, draft, step), and `agent_versions` (purpose, instructions,
    `knowledge_refs`, tools, rules, triggers).
  - The 7-step builder UI is **not built yet** (planned for M4).
- **Missing:**
  - The 8-field definition: name, role, goal, instructions, tools, blueprint, triggers, limits. `agent_versions`
    lacks `goal`, `blueprint_id` and `limits`, and there is no `role`.
  - Blueprint templates. None exist; the Content Creator story is hard-coded in `scenes.ts` (`sceneFor` for `create`).
  - A `blueprints` table and the admin editor.
- **Risk:** low, provided it is done before the builder UI is written. It is cheaper to build the builder on the
  8-field model than to migrate it later.

### 8. Sub-agents
- **Exists:** nothing.
- **Missing:** the task brief `{task, why, inputs, done_when, limits}`, the report
  `{status, what_i_did, results, problems, suggestion}`, and the `team_tasks` table.
- **Risk:** none for launch. It sits behind the `teams` flag, after launch.

### 9. Super agents
- **Exists:** nothing.
- **Missing:** the Business Manager on the large tier (plan, delegate to at most 4, review, replan or escalate,
  summary), and showing its plan in replay.
- **Risk:** none for launch, behind the `teams` flag. Its prerequisites are layers 1, 2 and 10.

### 10. Orchestration
- **Exists:**
  - Trigger labels as display strings in the catalogue, such as "Every Monday at 9 am".
  - The `runs.status` text column, defaulting to `queued`.
- **Missing:**
  - An event bus (new DM, new order, low stock, scheduled time, approval decided).
  - A trigger and scheduler runtime.
  - Conflict claims on a customer or order.
  - Run states `waiting_for_approval` and `stopped`.
  - Tables `events`, `triggers` and `phone_queue`.
  - A job runner. None is installed; runs must not block requests.
- **Risk:** "Switch {name} on" can only be cosmetic until this exists. Running two switched-on agents risks
  overlapping phone use.

### 11. Guardrails
- **Exists:**
  - zod validation on every server action (`app/actions/*.ts`).
  - Server-side session checks.
  - Tool rules inside `respond()`: discount above `maxDisc` refused; refund held for approval when `refundApproval` is on.
  - An `approvals` table.
- **Missing:**
  - A guard-model check on learner instructions before saving.
  - A pre-action permission and allow-list check inside a harness.
  - A guard check on public outputs, including that generated images of people show Africans.
  - Step, retry, cost and time limits with clean stops.
  - Per-level approval defaults.
  - A `guard_checks` table.
- **Risk:** **high for live mode.** This must ship together with live mode, not after it.

### 12. Testing and scoring
- **Exists:**
  - `packages/simulation/engine.test.ts`: 45 tests. They cover price quoting, missing-tool failure, discount limit,
    refund approval, 12 agents with all tools and with none, seed stability, and no "twin" or emoji in output.
  - `runSummary()` in `preview.ts` returns pass/n, a 0-100 score and flags such as `wrong_price`, `broke_limit` and
    `refund_no_approval`.
  - `personas()` gives 4 fixed customers.
- **Missing:**
  - Test scenarios as business snapshots, such as an angry customer, low stock during a sale, a slow week and a haggler.
  - Three-part scoring: automatic checks, an AI judge with a fixed guide, and a results score.
  - Tables `test_scenarios` and `scores`.
  - **Level gates.** `issueCertificate()` in `packages/learning/server.ts` is called after the quiz challenge alone.
  - Replay with "why I did this" notes.
- **Risk:** certificates could be issued without the agent target. It must be fixed before the challenge screens ship (M3).

### 13. Monitoring
- **Exists:** `track()` in `packages/engagement/analytics.ts`, a no-op unless PostHog is on the page.
- **Missing:** Sentry; dashboards for error rates, cost per learner and per agent, slow models, common failures and
  guard blocks; alerts; an anonymised failure log.
- **Risk:** AI spend could run away unseen. The daily spend cap is set in settings
  (`ai.daily_spend_cap_kobo` is seeded), but nothing enforces it yet.

### 14. Improvement
- **Exists:** nothing beyond the unit tests.
- **Missing:** a regression suite of test scenarios that re-runs on any change to a prompt, blueprint, tier or model,
  plus "cheapest model that passes" selection per step.
- **Risk:** prompt and model changes cannot be checked for safety without it.

### 15. Admin
- **Exists:** tables only: `feature_flags` (seeded with `engine.live.*` and `agent.*`), `settings`, `api_connections`
  and `audit_log`. No `/admin` route and no Admin API (planned for M5).
- **Missing (additions):** model tier settings and fallbacks, blueprint templates, a tool registry editor, limits and
  approvals per level, the twin library and test scenarios, an agent memory viewer, and a run trace viewer.
- **Risk:** without the admin, tiers and limits can only be changed by a code release. That fails the first
  acceptance test.

### 16. Export
- **Exists:** nothing. This is correct for now: spec 1.2 lists "Go live" as later.
- **Missing:** only the MCP boundary in layer 6, which makes export a later swap of simulated tools for real ones.
- **Risk:** low, provided layer 6 is built in MCP format from the start.

## Cross-cutting findings
1. **Scene authoring will move behind a phone driver.** Today scenes are authored. In the new design, tools act on
   stored state, and the phone driver emits scenes from tool calls. The scripted content stays, as scripted
   blueprint steps.
2. **The preview funnel is safe.** Pre-payment preview stays on pre-generated scripted scenes (spec 4, cost control).
   It does not need the harness.
3. **Two dependency gaps.** No job runner or queue, and no AI provider SDK, are installed.
4. **Local resources.** The development machine is currently short of memory, so PGlite-backed tests crash. This
   does not block design work, but it does block local end-to-end checks until memory is free.
