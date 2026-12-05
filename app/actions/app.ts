"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getSession } from "@mafoh/identity/session";
import { setGuide } from "@mafoh/engagement/server";
import { decideApproval } from "@mafoh/harness/service";

const Guide = z.object({ seen: z.boolean().optional(), toured: z.boolean().optional(), hidden: z.boolean().optional(), hint: z.string().max(20).nullable().optional() });

export async function setGuideAction(raw: unknown) {
  const s = await getSession();
  const p = Guide.safeParse(raw);
  if (!s || !p.success) return { ok: false };
  await setGuide(s.uid, p.data);
  revalidatePath("/home");
  return { ok: true };
}

export async function decideApprovalAction(id: unknown, approve: unknown) {
  const s = await getSession();
  const p = z.object({ id: z.string().uuid(), approve: z.boolean() }).safeParse({ id, approve });
  if (!s || !p.success) return { ok: false };
  const ok = await decideApproval(s.uid, p.data.id, p.data.approve);
  revalidatePath("/approvals");
  return { ok };
}
