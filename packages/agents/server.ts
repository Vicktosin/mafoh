/** Agents module: user agents and frozen agent versions (spec 14.3). */
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@mafoh/db/client";
import type { AgentKind } from "./catalogue";

export interface AgentDefinition {
  name: string;
  goal: string;
  instructions: string;
  tools: string[];
  rules: { maxDisc: number; refundApproval: boolean };
  knowledge?: Record<string, boolean>;
  trigger?: number;
}

/** Saves the agent and freezes a new version. Call only after the instructions passed the safety check. */
export async function saveAgentVersion(userId: string, kind: AgentKind, d: AgentDefinition) {
  const db = await getDb();
  const [ua] = await db.insert(schema.userAgents).values({ userId, kind, name: d.name })
    .onConflictDoUpdate({ target: [schema.userAgents.userId, schema.userAgents.kind], set: { name: d.name } }).returning();
  const [v] = await db.insert(schema.agentVersions).values({
    userAgentId: ua.id, purpose: d.goal, instructions: d.instructions, knowledgeRefs: d.knowledge ?? {},
    tools: d.tools, rules: d.rules, triggers: { index: d.trigger ?? 0 },
  }).returning();
  await db.update(schema.userAgents).set({ currentVersionId: v.id }).where(eq(schema.userAgents.id, ua.id));
  return { userAgentId: ua.id, versionId: v.id };
}

export async function setLive(userId: string, kind: AgentKind, live: boolean) {
  const db = await getDb();
  await db.update(schema.userAgents).set({ live }).where(and(eq(schema.userAgents.userId, userId), eq(schema.userAgents.kind, kind)));
}

export async function userAgents(userId: string) {
  const db = await getDb();
  return db.select().from(schema.userAgents).where(eq(schema.userAgents.userId, userId));
}
