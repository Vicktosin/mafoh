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
On Supabase, use the session pooler (port 5432), not the transaction pooler (port 6543): postgres.js sends several
queries down one connection without waiting, and the transaction pooler stalls on that (measured 12 December 2026:
12 parallel queries never answered on 6543, 1.1 s on 5432).

## D3. Supabase Auth for sign-in (revised 12 December 2026)
Founder: use Supabase Auth, as in the founder's other apps, not SMS codes. The first build used phone codes through
Termii; that layer and the `otp_codes` table are removed.
- The browser signs in with Supabase (`@supabase/ssr`): email and password with an emailed 6-digit code (or link) to
  confirm the email, Google, and password reset by email. `proxy.ts` refreshes the Supabase cookies.
- `users.auth_id` links a Mafoh account to its Supabase user. `getSession()` (packages/identity/session.ts) returns
  the linked Mafoh account, so modules only see Mafoh user ids. Closed accounts are never a session, and closing an
  account deletes its Supabase login (service role key).
- After sign-in, `completeSignupAction` creates or links the account and saves the business, Check-up, invite and
  consents. An existing account is linked by email only when Supabase has confirmed that email.
- Phone is an optional contact number (WhatsApp reminders, pay currency), never a sign-in.
- Test logins (email only, signed cookie) stand in for Supabase when it is not set up, outside production, or on a
  staging server with `ALLOW_TEST_LOGIN=1`. The smoke test uses them.
- Supabase serves the `public` schema through its Data API; the database client enables row level security on every
  table at start-up (no policies), so only this server, connecting as the table owner, can read or write data.

## D4. Scripted engine first, live engine behind a flag
The prototype's scripted scenes are ported as typed pure functions. They power the preview, every
agent, and the fallback when AI is off or capped. The live engine (Anthropic through `@mafoh/ai`)
is added for `wa` and `sb` behind the `engine.live.<kind>` flag.

## D5. Client state for the funnel before sign-up
Check-up answers live in a signed anonymous cookie id plus a `checkups` row, so they survive
reloads and attach to the account at sign-up (spec 4, Check-up rules).

## D7. One harness for both modes
The harness chooses each next step through a `Policy`. The scripted policy (all 12 agents, no AI) and the model
policy (customer reply and sales agents when their live flag is on) both go through the same tool runner, phone
driver, recorder, safety rules and scoring, so they cannot drift apart. The pre-payment preview keeps using
pre-generated scripted scenes (no harness, no cost).

## D7a. The product must work fully with no AI keys (founder, 5 December 2026)
With no provider key, `packages/ai` uses the built-in `practice` provider: same request and response format,
deterministic answers (agent decisions from the scripted rules, a rule-based safety verdict, a rule-based judge score).
Live flags stay off. Every journey, including runs, safety checks and quality-based results, works and is tested with
no keys.

## D8. The phone queue is a virtual timeline, not a wall-clock lock
Agents compute their runs as fast as the models allow. Every phone action is given a slot on that
business's phone timeline (start and end times from the human-pace durations in spec 8.3); slots never overlap. The
PhonePlayer plays the timeline. Result: "only one agent uses the phone at a time" holds exactly, runs fit within
serverless time limits, and replay is deterministic. Slots are assigned in one transaction per business (row lock on
`twins`), so two agents triggered together are serialised and both finish.

## D9. Tool ids stay as in spec 7.4
The launch keeps the spec 7.4 tool ids already in the catalogue. Each tool gains a zod input schema and a
description written for the model. A grouped, MCP-exposed toolshed is later work (LATER.md).

## D10. Two model tiers, provider-neutral
Tiers live in `settings` (`ai.tiers`), each with a main and a backup model written as `provider:model`.
`strong` runs the agent's own turns; `fast` runs simulated customers, safety checks and the judge. Default with no key:
both tiers `practice:rules-v1`. When a key is added, for example `strong` = `anthropic:claude-sonnet-5-5` with backup
`anthropic:claude-opus-5-5`, and `fast` = `anthropic:claude-haiku-5-5` with backup `anthropic:claude-sonnet-5-5`.
Providers call their HTTP API with `fetch` inside `packages/ai` only; no provider SDK is imported elsewhere.

## D12. Business state replaces `sim_worlds`
`twins.state` (jsonb, versioned) holds the simulated business and `twins.start_state` its starting copy for
"Reset to start". Named snapshots and a template library are later work. The unused `sim_worlds` table is dropped in the same migration. The table name `twins` is internal only; the word
never appears in the product outside the twin intro page.

## D13. Phone control is never a model tool
Phone actions (open, tap, type, scroll, close) belong to the phone driver. The model only calls business tools and
receives a summary of what the screen shows.

## D14. Runs compute in the request for now
Scripted and practice-model runs finish in well under a second, so `POST /api/agents/:kind/runs` computes the run,
records it and returns its timeline; the player plays it at human pace. When a real provider is added, live runs move
to a background job (Inngest proposed, see QUESTIONS) with the same function, streaming over SSE.

## D15. One migration until the first deploy
Until a database is deployed anywhere, schema changes regenerate `packages/db/migrations/0000_init.sql`. From the
first deploy on, only new additive migrations are allowed.

## D16. Admin keys and secrets
Only the AI provider key can be set in admin (stored AES-256-GCM encrypted with ENCRYPTION_KEY); Paystack and SMS
keys stay in environment variables for now. Admin 2FA uses TOTP; the first super admin comes from ADMIN_EMAILS.

## D6. Fonts through next/font/google
Bricolage Grotesque and Plus Jakarta Sans are loaded with `next/font/google`, which self-hosts
the files at build time (no request to Google from the browser), subsets and uses `swap`.
