/**
 * Turns what a worker or job seeker typed or said (their job, their problems) into career Check-up answers.
 * Keyword rules always work; the server refines them with an AI model from the key pool when one is set up.
 */
import { COMMON_TASKS, ROLES, WORK_TOOLS, type CareerAnswers } from "./content";

/** What they wrote: their job and problems, and (from the longer Check-up) their industry, company and typical workday. */
export interface CareerTexts { about: string; problem: string; workday?: string; companyDo?: string; industry?: number; industryOther?: string }

const ROLE_RULES: [RegExp, number][] = [
  [/looking for (a )?(job|work)|job ?seek|unemploy|graduate|nysc|corper|between jobs|apply(ing)? for jobs|job hunt|cv/, 6],
  [/customer (service|care|support)|call cent|help ?desk|complain|ticket|support agent/, 1],
  [/sales|sell|business develop|lead|prospect|account manager|marketer of|closing deals|target/, 2],
  [/marketing|social media|content|brand|digital market|advert|campaign|copywrit/, 3],
  [/account|finance|bookkeep|audit|invoice|reconcil|payroll|tax|treasury/, 4],
  [/\bhr\b|human resource|recruit|hiring|talent|people team|onboard/, 5],
  [/admin|secretar|office assist|receptionist|personal assist|\bpa\b|clerk|front desk|executive assist/, 0],
];

const COMMON_RULES: [RegExp, number][] = [
  [/email|inbox|mail|message|whatsapp/, 0], [/meeting|minute/, 1], [/report|document|letter|memo|proposal/, 2],
  [/excel|spreadsheet|sheet|data|figures|numbers/, 3], [/research|find information|look up|search/, 4], [/plan|schedul|calendar|deadline|to.?do|organis|organiz|time/, 5],
  [/slide|presentation|powerpoint|deck/, 6],
];

const TOOL_RULES: [RegExp, number][] = [
  [/gmail|outlook|email/, 0], [/word|google docs|document/, 1], [/excel|google sheets|spreadsheet/, 2], [/whatsapp/, 3], [/powerpoint|slides|presentation/, 4],
  [/teams|slack|zoom|google meet/, 5], [/crm|salesforce|hubspot|zoho|helpdesk|zendesk|freshdesk/, 6], [/quickbooks|sage|xero|accounting software|tally/, 7], [/linkedin|jobberman|indeed|myjobmag/, 8],
];

/** Words that point to each core task of each job (same order as ROLES[x].tasks). */
const TASK_WORDS: Record<string, RegExp[]> = {
  admin: [/schedul|diary|calendar|meeting/, /letter|memo|minute/, /fil(e|ing)|document|find/, /register|record/, /supplies|vendor|order/, /phone|call|email/],
  support: [/email|chat|repl|message/, /complain|refund|angry/, /ticket|log|tag/, /help article|template|faq/, /report|issue|trend/],
  sales: [/lead|prospect|find/, /outreach|cold|message/, /follow/, /quote|proposal/, /crm|report|target/],
  marketing: [/plan|calendar|campaign/, /post|ad|newsletter|caption|writ/, /image|design|graphic|video/, /report|result|analytic|metric/, /competitor|trend|research/],
  finance: [/match|reconcil|payment/, /chase|unpaid|owe|debt|overdue/, /expense|receipt/, /monthly report|report|close/, /budget|forecast/],
  hr: [/cv|screen|applica/, /interview|schedul/, /onboard|new staff/, /policy|question|leave/, /job advert|description|polic/],
  seeker: [/find|search|job site|vacanc/, /cv|cover letter|resume/, /interview/, /track|follow up|hear back|never hear/, /skill|course|learn/],
  other: [/email|message/, /document|report/, /excel|spreadsheet/],
};

export function inferCareer(x: CareerTexts, ai?: number): CareerAnswers {
  const about = x.about.toLowerCase(), prob = x.problem.toLowerCase();
  const all = `${x.about} ${x.workday ?? ""} ${x.companyDo ?? ""} ${x.problem}`.toLowerCase();
  const role = ROLE_RULES.find(([re]) => re.test(about))?.[1] ?? ROLE_RULES.find(([re]) => re.test(all))?.[1] ?? ROLES.length - 1;
  const roleId = ROLES[role].id;
  const words = TASK_WORDS[roleId] ?? [];
  let tasks = words.map((re, i) => (re.test(prob) ? i : -1)).filter((i) => i >= 0);
  if (!tasks.length) tasks = words.map((re, i) => (re.test(all) ? i : -1)).filter((i) => i >= 0);
  let common = COMMON_RULES.filter(([re]) => re.test(prob)).map(([, i]) => i);
  if (!common.length) common = COMMON_RULES.filter(([re]) => re.test(all)).map(([, i]) => i);
  const tools = TOOL_RULES.filter(([re]) => re.test(all)).map(([, i]) => i);
  const hours = /email.{0,30}(all day|whole day|too many|hours)|drown|flood|hundreds of (emails|messages)/.test(all) ? 3 : /email|inbox|message/.test(all) ? 2 : 1;
  const want = /replace|lose my job|take my job|job safe|redundan|sack|irrelevant/.test(all) ? 2
    : /promot|new job|better job|get a job|find (a )?job|hired/.test(all) || roleId === "seeker" ? 3
    : /better|quality|noticed|impress|grow/.test(all) ? 1 : 0;
  return {
    role, about: x.about.trim().slice(0, 1200), problem: x.problem.trim().slice(0, 1200),
    ...(x.workday?.trim() ? { workday: x.workday.trim().slice(0, 1200) } : {}),
    ...(x.companyDo?.trim() ? { companyDo: x.companyDo.trim().slice(0, 600) } : {}),
    ...(x.industry != null ? { industry: x.industry } : {}),
    ...(x.industryOther?.trim() ? { industryOther: x.industryOther.trim().slice(0, 80) } : {}),
    tasks: (tasks.length ? tasks : [0]).slice(0, 4), common: (common.length ? common : [0]).slice(0, 3),
    tools: tools.length ? tools : [0], hours, ai: ai ?? 0, want,
  };
}

/** Keeps only AI answers whose indexes fit the questions. */
export function clampCareer(a: Record<string, unknown>): Partial<CareerAnswers> {
  const int = (v: unknown, n: number) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v < n ? v : undefined);
  const role = int(a.role, ROLES.length);
  const many = (v: unknown, n: number, max: number) => {
    if (!Array.isArray(v)) return undefined;
    const ok = [...new Set(v.filter((x): x is number => Number.isInteger(x) && x >= 0 && x < n))].slice(0, max);
    return ok.length ? ok : undefined;
  };
  const out: Partial<CareerAnswers> = {
    role, tasks: role != null ? many(a.tasks, ROLES[role].tasks.length, 4) : undefined,
    common: many(a.common, COMMON_TASKS.length, 3), tools: many(a.tools, WORK_TOOLS.length, 9), hours: int(a.hours, 4), want: int(a.want, 4),
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined)) as Partial<CareerAnswers>;
}
