/**
 * Supabase Auth clients (decision D3, revised December 2026). Server only.
 * - serverClient: acts as the signed-in visitor, reading and refreshing the Supabase session cookies.
 * - adminClient: uses the service role key, for closing accounts. Never send it to the browser.
 * The browser client lives in app/lib/supabase-browser.ts.
 */
import { cookies } from "next/headers";
import { io } from "next/cache";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";

export const supabaseUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "";
const publishableKey = () => process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** True when the Supabase project's URL and publishable key are set. */
export const supabaseConfigured = () => Boolean(supabaseUrl() && publishableKey());

export async function serverClient() {
  if (!supabaseConfigured()) throw new Error("Supabase Auth is not set up: add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.");
  const jar = await cookies();
  // Supabase reads the clock (Date.now) to check the session; with Cache Components that must be request-time only.
  await io();
  return createServerClient(supabaseUrl(), publishableKey(), {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(list) {
        try { for (const c of list) jar.set(c.name, c.value, c.options); } catch { /* Server Components cannot set cookies; proxy.ts refreshes them. */ }
      },
    },
  });
}

export function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl() || !key) return null;
  return createClient(supabaseUrl(), key, { auth: { autoRefreshToken: false, persistSession: false } });
}

/** The signed-in Supabase user, checked with Supabase Auth, or null. */
export async function authUser() {
  if (!supabaseConfigured()) return null;
  const { data, error } = await (await serverClient()).auth.getUser();
  return error ? null : data.user;
}
