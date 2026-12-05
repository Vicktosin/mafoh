import { NextResponse } from "next/server";

/** Invite link: remembers the inviter's code for 30 days, then opens the free Check-up. */
export async function GET(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const res = NextResponse.redirect(new URL("/checkup", req.url));
  if (/^[a-z0-9]{4,12}$/.test(code)) res.cookies.set("mafoh_ref", code, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30, secure: process.env.NODE_ENV === "production" });
  return res;
}
