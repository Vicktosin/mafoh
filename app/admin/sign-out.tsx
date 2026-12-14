"use client";
import { useRouter } from "next/navigation";
import { logoutAction } from "../actions/auth";

/** Admin sign-out: back to the admin sign-in, never to the learner side. */
export function AdminSignOut() {
  const router = useRouter();
  return <button type="button" className="btn btn-ghost btn-sm" onClick={async () => { await logoutAction(); router.replace("/admin/login"); }}>Sign out</button>;
}
