import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "@mafoh/identity/supabase";
import { getSession } from "@mafoh/identity/session";

/** Only paths on this site, never another site. */
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : null);

/**
 * Supabase sends people here after Google sign-in, the email confirmation link and the password reset link.
 * New people (no Mafoh account yet) finish sign-up first, so their Check-up and business are saved.
 */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = safeNext(req.nextUrl.searchParams.get("next"));
  const fail = () => NextResponse.redirect(new URL("/login?error=auth_callback_failed", req.url));
  if (!code) return fail();
  try {
    const supabase = await serverClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) { console.error("Sign-in callback:", error.message); return fail(); }
    if (next === "/reset-password") return NextResponse.redirect(new URL(next, req.url));
    if (await getSession()) return NextResponse.redirect(new URL(next && !next.startsWith("/signup") ? next : "/home", req.url));
    const finish = new URL("/signup/finish", req.url);
    if (next) finish.searchParams.set("next", next);
    return NextResponse.redirect(finish);
  } catch (e) {
    console.error("Sign-in callback failed:", e);
    return fail();
  }
}
