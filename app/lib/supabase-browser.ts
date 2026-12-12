"use client";
import { createBrowserClient } from "@supabase/ssr";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** True when this build has a Supabase project; otherwise the sign-in pages offer the test login (development). */
export const supabaseReady = Boolean(url && key);

let client: ReturnType<typeof createBrowserClient> | null = null;
export function supabase() {
  if (!supabaseReady) throw new Error("Supabase Auth is not set up.");
  return (client ??= createBrowserClient(url, key));
}

/** Where Supabase sends people back to (Google sign-in, email links). */
export const callbackUrl = (next: string) => `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

/** Supabase's English error messages, in Mafoh's words. */
export function authError(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "That email and password do not match. Try again or reset your password.";
  if (m.includes("email not confirmed")) return "Confirm your email first: enter the code we sent you.";
  if (m.includes("already registered") || m.includes("already been registered")) return "This email already has an account. Log in instead.";
  if (m.includes("password") && (m.includes("at least") || m.includes("short") || m.includes("weak"))) return "Choose a stronger password: at least 8 characters.";
  if (m.includes("token has expired") || (m.includes("invalid") && m.includes("otp"))) return "That code is not right or has expired. Try again or send a new one.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many tries. Wait a minute, then try again.";
  return "Something went wrong. Check your connection and try again.";
}
