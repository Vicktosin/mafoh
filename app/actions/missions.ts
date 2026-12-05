"use server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@mafoh/db/client";
import { getSession } from "@mafoh/identity/session";
import { hasBusinessPlan } from "@mafoh/billing/server";
import { getBusiness } from "@mafoh/business/server";
import { latestAnswers } from "@mafoh/funnel/server";
import { getOrCreateTwin } from "@mafoh/simulation/store";
import { submitMission, markShownHow, getMission, allBests } from "@mafoh/missions/server";
import { levelGate, lessonFor } from "@mafoh/learning/server";
import { addToolkit, touchStreak } from "@mafoh/engagement/server";
import { awardXp } from "@mafoh/engagement/rewards";
import type { MissionResult } from "@mafoh/missions/types";
import type { LevelCode } from "@mafoh/learning/curriculum";

const Id = z.string().regex(/^L[1-4]-\d{2}$/);

/** The learner may play a mission only if its lesson is open to them (free lessons or the Business plan). */
async function lessonOpen(userId: string, missionId: string) {
  const db = await getDb();
  const [l] = await db.select({ id: schema.lessons.id }).from(schema.lessons).where(and(eq(schema.lessons.missionId, missionId), eq(schema.lessons.status, "published")));
  if (!l) return false;
  const v = await lessonFor(userId, l.id, await hasBusinessPlan(userId));
  return !!v && !v.locked;
}

async function worldFor(uid: string) {
  const t = await getOrCreateTwin(uid, async () => ({ bizName: (await getBusiness(uid))?.name ?? "Your business", answers: (await latestAnswers(uid)) ?? {} }));
  return t.state;
}

export async function submitMissionAction(missionId: unknown, answers: unknown): Promise<MissionResult | { error: string }> {
  const s = await getSession();
  const id = Id.safeParse(missionId);
  if (!s || !id.success) return { error: "Please log in." };
  if (!(await lessonOpen(s.uid, id.data))) return { error: "This mission is locked." };
  try {
    const { result, def, toolkitBody } = await submitMission(s.uid, id.data, answers, await worldFor(s.uid));
    if (result.passed) {
      for (const t of def.toolkit) await addToolkit(s.uid, t.kind, t.title, { ...(toolkitBody ?? {}), mission: def.id });
      await touchStreak(s.uid, 0);
    }
    let levelBadge: string[] = [];
    if (result.firstPass) {
      const gate = await levelGate(s.uid, def.level as LevelCode);
      result.levelDone = gate.passed && gate.verifyCode ? { code: def.level, verifyCode: gate.verifyCode } : null;
      if (result.levelDone) levelBadge = [`level_${def.level}`];
    }
    result.xp = await awardXp(s.uid, result.firstPass ? 20 + result.stars * 10 : result.stars > 0 ? 5 : 2, `mission:${def.id}`, levelBadge, await allBests(s.uid));
    revalidatePath("/home");
    return result;
  } catch (e) {
    return { error: e instanceof z.ZodError ? "Something was missing. Try again." : "We could not check your mission. Try again." };
  }
}

export async function showMeAction(missionId: unknown) {
  const s = await getSession();
  const id = Id.safeParse(missionId);
  if (!s || !id.success) return { error: "Please log in." };
  if (!(await getMission(id.data))) return { error: "Unknown mission." };
  await markShownHow(s.uid, id.data);
  return { ok: true };
}
