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

## D6. Fonts through next/font/google
Bricolage Grotesque and Plus Jakarta Sans are loaded with `next/font/google`, which self-hosts
the files at build time (no request to Google from the browser), subsets and uses `swap`.
