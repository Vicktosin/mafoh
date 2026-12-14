/**
 * The signed-in learner's summary for app screens (server only). Composes each module's public functions.
 */
import { redirect } from "next/navigation";
import { getSession } from "@mafoh/identity/session";
import { getUser } from "@mafoh/identity/users";
import { hasBusinessPlan, levelAccess } from "@mafoh/billing/server";
import { getBusiness, businessFiles } from "@mafoh/business/server";
import { roadmap, getPlacement } from "@mafoh/learning/server";
import { getGuide, getStreak } from "@mafoh/engagement/server";
import { userAgents } from "@mafoh/agents/server";
import { runStats } from "@mafoh/harness/service";
import { xpTotal, myBadges, rankOf, BADGES } from "@mafoh/engagement/rewards";
import { levelRules } from "@mafoh/missions/server";

export async function requireLearner() {
  const s = await getSession();
  if (!s) redirect("/login");
  const user = await getUser(s.uid);
  if (!user) redirect("/login");
  return { session: s, user };
}

export interface GuideStep { id: string; t: string; d: string; done: boolean; go: string; hint: string; routes: string[] }

export async function learnerSummary() {
  const { session, user } = await requireLearner();
  const uid = session.uid;
  const [paid, access, biz, files, guide, streak, agents, runs, placement, xpN, badgeRows] = await Promise.all([
    hasBusinessPlan(uid), levelAccess(uid), getBusiness(uid), businessFiles(uid), getGuide(uid), getStreak(uid), userAgents(uid), runStats(uid), getPlacement(uid), xpTotal(uid), myBadges(uid),
  ]);
  // Each path has its own Level 3: business owners see BL3 (and L4), careers learners see CL3.
  const career = user.mode === "career";
  const levels = (await roadmap(uid, access)).filter((l) => (career ? l.code !== "BL3" && l.code !== "L4" : l.code !== "CL3"));
  const first = levels[0];
  const need = (await levelRules(first?.code ?? "L1")).challengePass;
  const xp = { total: xpN, rank: rankOf(xpN) };
  const badges = badgeRows.filter((b) => BADGES[b.badge]).map((b) => ({ id: b.badge, ...BADGES[b.badge] }));
  const steps: GuideStep[] = [
    { id: "tour", t: "Take the quick tour", d: "See what each page is for, in under a minute.", done: guide.toured, go: "tour", hint: "", routes: [] },
    career
      ? { id: "data", t: "Look at your Career Map", d: "See where your week goes and which agents help your work most.", done: !!guide.steps.data, go: "/career/map", routes: [], hint: "" }
      : { id: "data", t: "Bring in your business data", d: "Add your price list, products and customers so everything is about your business.", done: files.length > 0 || !!guide.steps.data, go: "/data", routes: ["data"], hint: "Upload your price list, products or customer list. Skip anything you don't have yet." },
    { id: "lesson", t: "Watch your first lesson", d: `Start Level ${first?.n ?? 1}: short videos, then questions from the video.`, done: levels.some((l) => l.lessons.some((x) => x.done)), go: "/roadmap", routes: ["roadmap", "lesson", "level"], hint: "Open the first lesson in your current level. Watch it, then answer the questions." },
    { id: "build", t: "Build your first AI agent", d: "Pick a simulator, give your agent instructions, knowledge and tools.", done: agents.length > 0, go: "/sims", routes: ["sims", "build"], hint: "Pick any agent below. Your guide suggests the customer reply agent: it saves the most time." },
    { id: "watch", t: "Give it a task and watch it work", d: "Your phone opens and you watch the agent do the job, then the results.", done: runs.length > 0, go: "/sims", routes: ["sims", "build"], hint: "Open the agent you built, go to Task and pick one. Then watch your phone." },
    { id: "live", t: "Switch your agent on", d: "Let it keep working on your business in the simulation.", done: agents.some((a) => a.live), go: "/sims", routes: ["sims", "build"], hint: "On the Results step, tap Switch it on." },
    { id: "pass", t: `Pass the Level ${first?.n ?? 1} challenge`, d: `Pass every mission, then get ${need} of 5 in the challenge to earn your first certificate.`, done: !!first?.passed, go: "/roadmap", routes: ["roadmap", "challenge", "level"], hint: "Finish the lessons in this level, then take its challenge." },
    { id: "all", t: "Finish every level", d: "Then you can take your agents into your real business.", done: levels.filter((l) => !l.comingSoon).every((l) => l.passed), go: "/roadmap", routes: ["roadmap"], hint: "Keep going level by level. Each one ends with a challenge and a certificate." },
  ];
  const start = placement?.chosen ?? "L1";
  return { uid, user, career, paid, access, biz, files, guide, streak, agents, runs, levels, steps, start, xp, badges };
}

export type LearnerSummary = Awaited<ReturnType<typeof learnerSummary>>;

/** Next lesson to do: first not-done lesson from the chosen starting level onward. */
export function nextLesson(s: LearnerSummary) {
  const startIdx = Math.max(0, s.levels.findIndex((l) => l.code === s.start));
  for (const l of s.levels.slice(startIdx).filter((x) => !x.comingSoon)) {
    const x = l.lessons.find((ls) => !ls.done);
    if (x) return { level: l, lesson: x };
    if (!l.passed) return { level: l, lesson: null };
  }
  return null;
}
