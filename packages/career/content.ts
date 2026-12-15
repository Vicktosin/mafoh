/**
 * Mafoh for careers: content for people with jobs and people looking for work.
 * Two kinds of work are covered:
 *  - COMMON_TASKS: everyday work that every office job shares (email, meetings, documents, spreadsheets, research,
 *    planning, presentations), each done by one of the common agents.
 *  - ROLES[x].tasks: the core tasks of each job, done by that job's own agent or a common one.
 * Pure data, no React. Answers store option indexes, like the business Check-up.
 */

export type RoleId = "admin" | "support" | "sales" | "marketing" | "finance" | "hr" | "seeker" | "other";

export type CareerAgentId =
  // common to every job
  | "inbox" | "meetings" | "reports" | "data" | "research" | "planner" | "slides"
  // one job's core work
  | "filing" | "tickets" | "leads" | "campaign" | "reconcile" | "hiring" | "jobs" | "interview";

/** A part of someone's working week, shown on the Career Map. */
export type AreaId = "core" | "email" | "meetings" | "docs" | "data" | "research" | "planning" | "slides";

export interface Task { label: string; agent: CareerAgentId; area: AreaId }

export interface RoleDef {
  id: RoleId;
  label: string;
  /** Short name used in sentences ("your sales work"). */
  short: string;
  /** Example employer for the simulation when the learner gives none. */
  company: string;
  /** The job's own agents, best first. */
  agents: CareerAgentId[];
  /** The core tasks of this job. */
  tasks: Task[];
  /** How ready this job's core work is for AI today: 0 high, 1 medium, 2 low priority. */
  ready: 0 | 1 | 2;
}

export const ROLES: RoleDef[] = [
  {
    id: "admin", label: "Admin or office assistant", short: "office", company: "Brightway Logistics", agents: ["filing"], ready: 0,
    tasks: [
      { label: "Scheduling meetings and diaries", agent: "planner", area: "planning" },
      { label: "Writing letters, memos and minutes", agent: "meetings", area: "docs" },
      { label: "Filing and finding documents", agent: "filing", area: "core" },
      { label: "Keeping registers and records up to date", agent: "filing", area: "core" },
      { label: "Ordering supplies and dealing with vendors", agent: "inbox", area: "email" },
      { label: "Answering the office email and phone", agent: "inbox", area: "email" },
    ],
  },
  {
    id: "support", label: "Customer service", short: "customer service", company: "Swift Mobile", agents: ["tickets"], ready: 0,
    tasks: [
      { label: "Answering customer emails and chats", agent: "tickets", area: "core" },
      { label: "Handling complaints and refunds", agent: "tickets", area: "core" },
      { label: "Logging and tagging tickets", agent: "tickets", area: "core" },
      { label: "Writing help articles and reply templates", agent: "reports", area: "docs" },
      { label: "Reporting on customer issues", agent: "data", area: "data" },
    ],
  },
  {
    id: "sales", label: "Sales", short: "sales", company: "Apex Office Supplies", agents: ["leads"], ready: 0,
    tasks: [
      { label: "Finding and researching new leads", agent: "leads", area: "core" },
      { label: "Writing outreach messages", agent: "leads", area: "core" },
      { label: "Following up with prospects", agent: "leads", area: "core" },
      { label: "Preparing quotes and proposals", agent: "reports", area: "docs" },
      { label: "Updating the CRM and sales reports", agent: "data", area: "data" },
    ],
  },
  {
    id: "marketing", label: "Marketing or social media", short: "marketing", company: "Kora Foods", agents: ["campaign"], ready: 0,
    tasks: [
      { label: "Planning content and campaigns", agent: "campaign", area: "core" },
      { label: "Writing posts, ads and newsletters", agent: "campaign", area: "core" },
      { label: "Making images and designs", agent: "campaign", area: "core" },
      { label: "Reporting campaign results", agent: "data", area: "data" },
      { label: "Researching competitors and trends", agent: "research", area: "research" },
    ],
  },
  {
    id: "finance", label: "Accounts or finance", short: "accounts", company: "Unity Pharma", agents: ["reconcile"], ready: 1,
    tasks: [
      { label: "Matching payments to invoices", agent: "reconcile", area: "core" },
      { label: "Chasing unpaid invoices", agent: "reconcile", area: "core" },
      { label: "Recording expenses and receipts", agent: "reconcile", area: "core" },
      { label: "Preparing monthly reports", agent: "reports", area: "docs" },
      { label: "Budgets and forecasts", agent: "data", area: "data" },
    ],
  },
  {
    id: "hr", label: "HR or people", short: "HR", company: "Greenfield Schools", agents: ["hiring"], ready: 1,
    tasks: [
      { label: "Screening CVs", agent: "hiring", area: "core" },
      { label: "Scheduling interviews", agent: "hiring", area: "core" },
      { label: "Onboarding new staff", agent: "hiring", area: "core" },
      { label: "Answering staff questions about policy", agent: "inbox", area: "email" },
      { label: "Writing job adverts and policies", agent: "reports", area: "docs" },
    ],
  },
  {
    id: "seeker", label: "I'm looking for work", short: "job search", company: "your next employer", agents: ["jobs", "interview"], ready: 0,
    tasks: [
      { label: "Finding jobs that fit me", agent: "jobs", area: "core" },
      { label: "Writing my CV and cover letters", agent: "jobs", area: "core" },
      { label: "Preparing for interviews", agent: "interview", area: "core" },
      { label: "Tracking my applications", agent: "jobs", area: "core" },
      { label: "Learning skills employers want", agent: "research", area: "research" },
    ],
  },
  {
    id: "other", label: "Another office job", short: "work", company: "Northstar Services", agents: [], ready: 0,
    tasks: [
      { label: "Email and messages", agent: "inbox", area: "email" },
      { label: "Writing documents and reports", agent: "reports", area: "docs" },
      { label: "Working with spreadsheets", agent: "data", area: "data" },
    ],
  },
];

export const roleOf = (id: RoleId | undefined | null) => ROLES.find((r) => r.id === id) ?? ROLES[ROLES.length - 1];

/** Everyday work shared by every office job, whatever the career. */
export const COMMON_TASKS: Task[] = [
  { label: "Reading, sorting and answering email", agent: "inbox", area: "email" },
  { label: "Meetings: notes, minutes and follow-ups", agent: "meetings", area: "meetings" },
  { label: "Writing documents and reports", agent: "reports", area: "docs" },
  { label: "Spreadsheets: cleaning data and totals", agent: "data", area: "data" },
  { label: "Researching and summarising information", agent: "research", area: "research" },
  { label: "Planning my week and my to-do list", agent: "planner", area: "planning" },
  { label: "Making presentations and slides", agent: "slides", area: "slides" },
];

export const AREAS: Record<AreaId, { k: string; ic: string; ready: 0 | 1 | 2; note: string }> = {
  core: { k: "Your core job", ic: "Customers", ready: 0, note: "The work your job is for" },
  email: { k: "Email and messages", ic: "Customers", ready: 0, note: "Reading, sorting and replying" },
  meetings: { k: "Meetings", ic: "People", ready: 0, note: "Notes, minutes and follow-ups" },
  docs: { k: "Documents and reports", ic: "Marketing", ready: 0, note: "Writing, editing and checking" },
  data: { k: "Spreadsheets and data", ic: "Money", ready: 1, note: "Cleaning, totals and charts" },
  research: { k: "Research", ic: "Sales", ready: 0, note: "Finding and summarising information" },
  planning: { k: "Planning and scheduling", ic: "Stock", ready: 1, note: "Your week, diaries and to-dos" },
  slides: { k: "Presentations", ic: "Marketing", ready: 1, note: "Slides from your reports" },
};

export const WORK_TOOLS = [
  "Email (Gmail or Outlook)", "Word or Google Docs", "Excel or Google Sheets", "WhatsApp", "PowerPoint or Slides",
  "Teams, Slack or Zoom", "A CRM or helpdesk", "Accounting software", "Job sites like LinkedIn or Jobberman",
];

export type CareerQuestionId = "role" | "about" | "tasks" | "common" | "tools" | "hours" | "ai" | "want" | "problem";
export interface CareerQuestion {
  id: CareerQuestionId;
  q: string;
  /** Wording for job seekers, when different. */
  qSeek?: string;
  sub?: string;
  type: "one" | "many" | "text";
  max?: number;
  /** Fixed options. The tasks question takes its options from the chosen job. */
  opts: string[];
  ph?: string;
  phSeek?: string;
}

export const CAREER_QUESTIONS: CareerQuestion[] = [
  { id: "role", q: "What kind of work do you do?", type: "one", opts: ROLES.map((r) => r.label) },
  { id: "about", q: "Describe your job in one sentence.", qSeek: "Describe the job you want in one sentence.", sub: "Type it, or record a voice note.", type: "text", opts: [],
    ph: "I handle customer emails and complaints for a mobile phone company in Lagos", phSeek: "An entry-level marketing job in Lagos where I can grow" },
  { id: "tasks", q: "Which parts of your job take most of your week?", qSeek: "Which parts of your job search take most of your time?", sub: "Pick up to 4.", type: "many", max: 4, opts: [] },
  { id: "common", q: "Which everyday work eats your time?", sub: "Every job has these. Pick up to 3.", type: "many", max: 3, opts: COMMON_TASKS.map((t) => t.label) },
  { id: "tools", q: "What do you work with most?", sub: "Pick all that apply.", type: "many", opts: WORK_TOOLS },
  { id: "hours", q: "Roughly how many hours a week go on email and messages?", type: "one", opts: ["Under 5", "5 to 10", "10 to 20", "More than 20"] },
  { id: "ai", q: "Do you use AI tools at work today?", qSeek: "Do you use AI tools today?", type: "one", opts: ["Never", "Sometimes", "Daily"] },
  { id: "want", q: "What do you want from AI most?", type: "one", opts: ["Save time on boring tasks", "Do better work and get noticed", "Keep my job safe as AI grows", "Get a new job or a promotion"] },
  { id: "problem", q: "What is the hardest part of your work right now?", qSeek: "What is the hardest part of finding work right now?", sub: "Type it, or record a voice note.", type: "text", opts: [],
    ph: "Too many emails, and my reports always take the whole of Friday", phSeek: "I apply to many jobs and never hear back" },
];

export interface CareerAnswers {
  role?: number;
  about?: string;
  /** Index into INDUSTRIES (packages/career/industries.ts); the list length means "something else". */
  industry?: number;
  /** The industry in their words, when it is not on the list. */
  industryOther?: string;
  /** What their company does (or, for job seekers, the kind of company they want to join). */
  companyDo?: string;
  /** Their typical workday and workflow, from arriving to leaving. */
  workday?: string;
  tasks?: number[];
  common?: number[];
  tools?: number[];
  hours?: number;
  ai?: number;
  want?: number;
  problem?: string;
}

export const roleIdOf = (a: CareerAnswers): RoleId => ROLES[a.role ?? ROLES.length - 1]?.id ?? "other";
export const isSeeker = (a: CareerAnswers) => roleIdOf(a) === "seeker";

/** The question text for this learner (job seekers get their own wording). */
export const questionText = (q: CareerQuestion, a: CareerAnswers) => (isSeeker(a) && q.qSeek ? q.qSeek : q.q);
export const questionOpts = (q: CareerQuestion, a: CareerAnswers) => (q.id === "tasks" ? roleOf(roleIdOf(a)).tasks.map((t) => t.label) : q.opts);

/** What the career plan includes, for the pay page. */
export const CAREER_PLAN_LINES = [
  "Level 1: use AI yourself for everyday work",
  "Level 2: build small agents, one part at a time",
  "Career Level 3: agents for your own job, tested on a work laptop simulator",
  "Every common workflow: email, meetings, reports, spreadsheets, research, planning and slides",
  "Your Toolkit of saved prompts and three certificates for your CV",
];
