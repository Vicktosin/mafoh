/** The learner's simulated workplace, built from the career Check-up. Pure data. */
import { roleIdOf, roleOf, type CareerAnswers, type RoleId } from "./content";
import { industryOf, type Industry } from "./industries";

export interface WorkWorld {
  me: string;
  role: RoleId;
  roleLabel: string;
  company: string;
  manager: string;
  team: string[];
  about: string;
  seeker: boolean;
  /** The learner's industry (null: not on our list). Shapes the client email and the report numbers. */
  industry: Industry | null;
  industryLabel: string;
  /** What the company does, and their typical workday, in their words. */
  companyDo: string;
  workday: string;
}

export function makeWorkWorld(p: { name?: string; company?: string; answers: CareerAnswers }): WorkWorld {
  const roleId = roleIdOf(p.answers);
  const role = roleOf(roleId);
  const me = (p.name ?? "").trim().split(" ")[0] || "You";
  const industry = industryOf(p.answers.industry);
  const company = (p.company ?? "").trim() || industry?.company || role.company;
  return {
    me, role: roleId, roleLabel: role.label, company, manager: "Mrs Okafor", team: ["Tunde", "Halima", "Segun"],
    about: (p.answers.about ?? "").trim(), seeker: roleId === "seeker",
    industry, industryLabel: industry?.label ?? (p.answers.industryOther ?? "").trim(),
    companyDo: (p.answers.companyDo ?? "").trim(), workday: (p.answers.workday ?? "").trim(),
  };
}
