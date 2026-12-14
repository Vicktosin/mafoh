/** The learner's simulated workplace, built from the career Check-up. Pure data. */
import { roleIdOf, roleOf, type CareerAnswers, type RoleId } from "./content";

export interface WorkWorld {
  me: string;
  role: RoleId;
  roleLabel: string;
  company: string;
  manager: string;
  team: string[];
  about: string;
  seeker: boolean;
}

export function makeWorkWorld(p: { name?: string; company?: string; answers: CareerAnswers }): WorkWorld {
  const roleId = roleIdOf(p.answers);
  const role = roleOf(roleId);
  const me = (p.name ?? "").trim().split(" ")[0] || "You";
  const company = (p.company ?? "").trim() || role.company;
  return {
    me, role: roleId, roleLabel: role.label, company, manager: "Mrs Okafor", team: ["Tunde", "Halima", "Segun"],
    about: (p.answers.about ?? "").trim(), seeker: roleId === "seeker",
  };
}
