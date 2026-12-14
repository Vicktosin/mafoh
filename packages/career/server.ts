/** Server helpers for the career pathway: the learner's simulated workplace and which agent a "role" lab means. */
import { latestCareer } from "@mafoh/funnel/server";
import { getUser } from "@mafoh/identity/users";
import { CAREER_AGENTS } from "./agents";
import { roleOf, roleIdOf, type CareerAgentId, type CareerAnswers } from "./content";
import { makeWorkWorld, type WorkWorld } from "./world";

export async function careerContext(userId: string): Promise<{ answers: CareerAnswers; world: WorkWorld }> {
  const [c0, u] = await Promise.all([latestCareer(userId), getUser(userId)]);
  const c = c0 ?? {};
  const name = u?.name;
  const { company, ...answers } = c as CareerAnswers & { company?: string };
  return { answers, world: makeWorkWorld({ name: name ?? undefined, company, answers }) };
}

/** A lesson's csim value is an agent id, or "role" for the main agent of the learner's own job. */
export function resolveCsim(csim: string | null | undefined, answers: CareerAnswers): CareerAgentId | null {
  if (!csim) return null;
  if (csim === "role") return roleOf(roleIdOf(answers)).agents[0] ?? "inbox";
  return csim in CAREER_AGENTS ? (csim as CareerAgentId) : null;
}
