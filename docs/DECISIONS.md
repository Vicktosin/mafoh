# Decisions

Choices made where the spec gives options. Each can be revisited; record the change here.

## D1. One Next.js app with module folders, not a multi-package workspace
`/packages/<module>` are plain folders imported through TypeScript path aliases (`@mafoh/<module>`),
compiled by Next.js directly. This keeps the spec's module boundaries without per-package build
steps, which are slow and fragile on Windows and in CI. Boundaries are kept by convention plus a
lint rule (later). Splitting into real packages later is a mechanical change.

## D2. Postgres through Drizzle ORM; PGlite for local development
Drizzle has a small runtime, typed queries and SQL-first migrations. Locally the app runs on
PGlite (Postgres compiled to WebAssembly, stored in `.data/pglite`), so a developer needs no
database install or Docker. In staging and production `DATABASE_URL` points to Neon (preferred:
serverless, branches per preview) or Supabase; the same schema and migrations apply.

## D3. Own session and OTP layer instead of Supabase Auth or Auth.js
Phone OTP through Termii is the main sign-in and must be rate limited and audited. A small
`identity` module issues signed session cookies (jose, HS256), stores OTP hashes with expiry and
attempt counts, and has a provider adapter. With no SMS key set, the dev adapter logs the code
and accepts it (prototype behaviour: any 6 digits only in dev). Google sign-in is added with the
same session layer.

## D4. Scripted engine first, live engine behind a flag
The prototype's scripted scenes are ported as typed pure functions. They power the preview, every
agent, and the fallback when AI is off or capped. The live engine (Anthropic through `@mafoh/ai`)
is added for `wa` and `sb` behind the `engine.live.<kind>` flag.

## D5. Client state for the funnel before sign-up
Check-up answers live in a signed anonymous cookie id plus a `checkups` row, so they survive
reloads and attach to the account at sign-up (spec 4, Check-up rules).

## D7. One harness for both modes
Scripted mode runs as a blueprint whose agent steps are replaced by scripted steps that carry the prototype content
already ported in `packages/simulation`. Both modes go through the same tool runner, phone driver, recorder and
scoring, so they cannot drift apart. The pre-payment preview keeps using pre-generated scripted scenes (no harness,
no cost).

## D8. The phone queue is a virtual timeline, not a wall-clock lock
Agents compute their runs in background jobs as fast as the models allow. Every phone action is given a slot on that
business's phone timeline (start and end times from the human-pace durations in spec 8.3); slots never overlap. The
PhonePlayer plays the timeline. Result: "only one agent uses the phone at a time" holds exactly, runs fit within
serverless time limits, and replay is deterministic. Slots are assigned in one transaction per business (row lock on
`twins`), so two agents triggered together are serialised and both finish.

## D9. Toolshed names are canonical; spec 7.4 names become aliases
The upgrade's tool groups define the canonical tool ids (for example `publish_post`, `generate_image`). The spec 7.4
ids stay as aliases mapped to a canonical tool (`schedule_post` to `publish_post`, `design_image` to `generate_image`),
so seeded templates and the builder keep working. The labels learners see do not change.

## D10. Model tiers and defaults
Tiers live in `settings.ai.tiers`, editable in admin, each with a primary and a backup model:
large `claude-opus-5-5` (backup `claude-sonnet-5-5`), fast `claude-sonnet-5-5` (backup `claude-haiku-5-5`),
guard, simulator and judge `claude-haiku-5-5` (backup `claude-sonnet-5-5`). The creative tier has no provider yet
(see QUESTIONS); until one is set, Studio uses designed post tiles. Text tiers use the official Anthropic SDK, which is
imported only inside `packages/ai`. Tests use a fake adapter.

## D11. Level gates apply where a level has agent test scenarios
A level passes when its quiz challenge is passed AND, if the level has test scenarios, the learner's agent meets the
admin target on them. Level 1 (AI basics) has no agents, so it gates on the quiz only. Level 2 and Business Level 3
gate on both. Implemented as `levelGate(userId, level)` in `packages/learning`, which reads scores through the
simulation module's public function.

## D12. Business state replaces `sim_worlds`
`twins.state` (jsonb, versioned) holds the simulated business; `twin_snapshots` hold saved states and admin templates.
The unused `sim_worlds` table is dropped in the same migration. The table name `twins` is internal only; the word
never appears in the product outside the twin intro page.

## D13. MCP boundary for the Toolshed
Tool definitions live once in `packages/toolshed`. The harness calls them in process (no network hop). The same
registry is exposed through an internal MCP server route for exported agents later. The phone control actions are
never in the model's tool list.

## D14. Background jobs
Runs, scoring and scheduled triggers run as background jobs. Launch choice: Inngest (works on Vercel, retries,
schedules, concurrency keys per business). Locally, the same job functions run in process. Recorded as a decision for
the engineering lead to confirm.

## D6. Fonts through next/font/google
Bricolage Grotesque and Plus Jakarta Sans are loaded with `next/font/google`, which self-hosts
the files at build time (no request to Google from the browser), subsets and uses `swap`.
