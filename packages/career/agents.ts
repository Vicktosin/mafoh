/**
 * Career agents: one per common workflow, and one or two per job. Each has the tools a learner switches on in the
 * builder; a missing tool shows up in the simulation as a step the agent could not do. `risky` tools act for the
 * learner (sending email, money, rejecting a candidate) and should wait for approval.
 */
import type { CareerAgentId } from "./content";

export type WorkApp = "mail" | "docs" | "sheets" | "chat" | "calendar" | "web" | "slides" | "list";

export interface CareerTool { id: string; label: string; desc: string; risky?: boolean }

export interface CareerAgentDef {
  id: CareerAgentId;
  title: string;
  /** One or two words, for tabs and buttons. */
  short: string;
  name: string;
  /** What it does, in one line. */
  does: string;
  /** Opportunity line on the agents page. */
  pitch: string;
  common: boolean;
  apps: WorkApp[];
  tools: CareerTool[];
  /** Minutes a week the task takes without and with the agent (for the results). */
  before: number;
  after: number;
  effort: "Low" | "Medium";
  /** Instruction ideas the builder offers as one-tap chips. */
  guide: [string, string][];
}

const T = (id: string, label: string, desc: string, risky?: boolean): CareerTool => ({ id, label, desc, ...(risky ? { risky } : {}) });

export const CAREER_AGENTS: Record<CareerAgentId, CareerAgentDef> = {
  inbox: {
    id: "inbox", title: "Inbox assistant", short: "Inbox", name: "Ada", common: true, apps: ["mail", "chat"], before: 420, after: 150, effort: "Low",
    does: "Sorts your email, drafts replies and flags what is urgent",
    pitch: "Clear your inbox in minutes: sorted, drafted and flagged",
    tools: [T("read_mail", "Read email", "Reads new email in your inbox"), T("label", "Sort and label", "Labels email as urgent, to reply or FYI"), T("draft", "Draft replies", "Writes a reply for you to check"), T("send", "Send email", "Sends a reply for you", true), T("notes", "Your notes", "Reads your notes and templates for facts")],
    guide: [["tone", "Write politely and briefly, the way I write"], ["urgent", "Anything from my manager or a client is urgent"], ["facts", "Never make up dates, prices or promises. Ask me"]],
  },
  meetings: {
    id: "meetings", title: "Meeting notes assistant", short: "Meetings", name: "Tola", common: true, apps: ["calendar", "docs", "mail"], before: 180, after: 45, effort: "Low",
    does: "Writes the minutes, lists who does what by when, and sends the follow-up",
    pitch: "Minutes and action points ready before you leave the meeting",
    tools: [T("transcript", "Meeting transcript", "Reads what was said in the call"), T("minutes", "Write minutes", "Writes notes in your format"), T("actions", "Action points", "Lists who does what by when"), T("send", "Send follow-up", "Emails the notes to everyone", true)],
    guide: [["format", "Use our minutes format: decisions, actions, next meeting"], ["owners", "Every action needs a name and a date"], ["check", "Mark anything you are not sure about"]],
  },
  reports: {
    id: "reports", title: "Report writer", short: "Reports", name: "Femi", common: true, apps: ["docs", "sheets"], before: 300, after: 90, effort: "Low",
    does: "Turns your notes and numbers into a clear first draft",
    pitch: "Your weekly report drafted from your notes and numbers",
    tools: [T("read_notes", "Read notes", "Reads your notes and last report"), T("read_sheet", "Read numbers", "Reads the numbers in your spreadsheet"), T("write_doc", "Write document", "Writes the report in Docs"), T("cite", "Show sources", "Links each number to where it came from")],
    guide: [["short", "One page, headings, plain English"], ["numbers", "Use only numbers from my sheet"], ["reader", "Written for my manager, who reads it on her phone"]],
  },
  data: {
    id: "data", title: "Spreadsheet analyst", short: "Spreadsheets", name: "Kemi", common: true, apps: ["sheets", "docs"], before: 240, after: 60, effort: "Low",
    does: "Cleans messy data, adds totals and a chart, and explains what changed",
    pitch: "Messy spreadsheets cleaned, totalled and explained",
    tools: [T("read_sheet", "Read sheet", "Reads the rows in your spreadsheet"), T("clean", "Clean data", "Fixes duplicates, spelling and blank cells"), T("formula", "Formulas", "Adds totals and averages with real formulas"), T("chart", "Chart", "Draws a chart"), T("summary", "Summary", "Writes what the numbers say")],
    guide: [["keep", "Never delete rows. Mark them instead"], ["show", "Show the formula you used"], ["plain", "Explain the numbers in 3 short points"]],
  },
  research: {
    id: "research", title: "Research assistant", short: "Research", name: "Bisi", common: true, apps: ["web", "docs"], before: 240, after: 60, effort: "Low",
    does: "Searches the web, reads the pages and writes a short brief with sources",
    pitch: "A one-page brief with sources, instead of an afternoon of searching",
    tools: [T("search", "Web search", "Searches the web"), T("read_pages", "Read pages", "Opens and reads results"), T("sources", "Keep sources", "Lists the link for every fact"), T("brief", "Write brief", "Writes a one-page summary")],
    guide: [["recent", "Only use sources from the last 2 years"], ["local", "Prefer Nigerian and African sources where they exist"], ["unsure", "Say when sources disagree"]],
  },
  planner: {
    id: "planner", title: "Planner", short: "Planner", name: "Zara", common: true, apps: ["calendar", "chat"], before: 120, after: 30, effort: "Low",
    does: "Plans your week, finds meeting times that suit everyone and reminds you",
    pitch: "A week planned around what matters, with no double bookings",
    tools: [T("read_cal", "Read calendar", "Sees your meetings and free time"), T("tasks", "Read to-do list", "Reads your tasks and deadlines"), T("book", "Book meetings", "Sends invites for free slots", true), T("remind", "Reminders", "Reminds you before deadlines")],
    guide: [["focus", "Keep mornings free for focused work"], ["ask", "Ask me before accepting anything new"], ["deadline", "Put deadlines first"]],
  },
  slides: {
    id: "slides", title: "Slide maker", short: "Slides", name: "Dayo", common: true, apps: ["slides", "docs"], before: 180, after: 45, effort: "Low",
    does: "Turns a report into a short, clean presentation with speaker notes",
    pitch: "A clear 5-slide deck from your report, with speaker notes",
    tools: [T("read_doc", "Read document", "Reads the report"), T("outline", "Outline", "Plans the slides"), T("design", "Design slides", "Lays out the slides in your company style"), T("notes", "Speaker notes", "Writes what to say on each slide")],
    guide: [["five", "No more than 5 slides"], ["one", "One idea per slide, few words"], ["brand", "Use our company colours"]],
  },
  filing: {
    id: "filing", title: "Filing and records assistant", short: "Filing", name: "Musa", common: false, apps: ["list", "docs", "mail"], before: 240, after: 60, effort: "Low",
    does: "Reads incoming documents, names and files them, and keeps the register up to date",
    pitch: "Every letter and invoice named, filed and logged in the register",
    tools: [T("read_docs", "Read documents", "Reads scanned letters, invoices and forms"), T("name", "Name and file", "Names each file and puts it in the right folder"), T("register", "Update register", "Adds a line to the register"), T("alert", "Alert me", "Tells you about deadlines it finds")],
    guide: [["names", "Name files: date, sender, type"], ["deadline", "Any date in a letter is a possible deadline"], ["private", "Staff files go only in the HR folder"]],
  },
  tickets: {
    id: "tickets", title: "Support ticket assistant", short: "Tickets", name: "Joy", common: false, apps: ["list", "chat", "mail"], before: 600, after: 240, effort: "Low",
    does: "Answers common customer questions from your help guide and hands the hard ones to you",
    pitch: "Routine tickets answered from your help guide, hard ones handed to you",
    tools: [T("read_tickets", "Read tickets", "Reads new tickets and chats"), T("help_guide", "Help guide", "Answers from your help articles and policies"), T("tag", "Tag tickets", "Tags the topic and urgency"), T("reply", "Reply", "Sends the answer to the customer"), T("hand_over", "Hand to me", "Passes complaints and refunds to you with a summary"), T("refund", "Issue refund", "Sends money back", true)],
    guide: [["policy", "Only promise what the help guide says"], ["angry", "Angry customers and refunds go to me"], ["warm", "Warm, short, and use the customer's name"]],
  },
  leads: {
    id: "leads", title: "Lead and follow-up assistant", short: "Leads", name: "Chidi", common: false, apps: ["web", "list", "mail"], before: 480, after: 150, effort: "Medium",
    does: "Researches leads, writes personal outreach and follows up on time",
    pitch: "Researched leads and personal follow-ups that go out on time",
    tools: [T("search", "Research leads", "Looks up companies and contacts"), T("crm", "CRM", "Reads and updates your contacts and deals"), T("write", "Write outreach", "Writes a personal first message"), T("send", "Send email", "Sends emails for you", true), T("follow", "Follow-up timer", "Follows up after 3 days with no reply")],
    guide: [["personal", "Mention something real about their business"], ["short", "Under 100 words, one clear ask"], ["price", "Never quote a price. Offer a call"]],
  },
  campaign: {
    id: "campaign", title: "Campaign assistant", short: "Campaigns", name: "Ife", common: false, apps: ["docs", "web", "sheets"], before: 480, after: 150, effort: "Low",
    does: "Plans a content calendar, writes posts and emails, and reports what worked",
    pitch: "A month of on-brand posts planned, written and measured",
    tools: [T("brand", "Brand guide", "Reads your brand voice and rules"), T("calendar", "Content calendar", "Plans what goes out when"), T("write", "Write posts", "Writes posts, ads and emails"), T("images", "Make images", "Makes images for each post"), T("publish", "Publish", "Schedules posts to go live", true), T("results", "Read results", "Reads likes, clicks and sales")],
    guide: [["voice", "Friendly, local, and never pushy"], ["claims", "No health or price claims without checking"], ["test", "Try two versions and keep the winner"]],
  },
  reconcile: {
    id: "reconcile", title: "Reconciliation assistant", short: "Payments", name: "Ngozi", common: false, apps: ["sheets", "mail", "list"], before: 480, after: 120, effort: "Medium",
    does: "Matches bank payments to invoices, flags what doesn't match and drafts reminders",
    pitch: "Bank payments matched to invoices, with every mismatch flagged",
    tools: [T("bank", "Bank statement", "Reads the bank statement"), T("invoices", "Invoices", "Reads the invoice list"), T("match", "Match payments", "Matches payments to invoices"), T("flag", "Flag mismatches", "Marks payments that do not match"), T("remind", "Send reminders", "Emails customers who owe money", true)],
    guide: [["exact", "A match needs the same amount and reference"], ["never", "Never change an amount. Flag it"], ["polite", "Reminders are polite and give the invoice number"]],
  },
  hiring: {
    id: "hiring", title: "Hiring assistant", short: "Hiring", name: "Amaka", common: false, apps: ["list", "calendar", "mail"], before: 600, after: 180, effort: "Medium",
    does: "Screens CVs against the job, books interviews and prepares onboarding",
    pitch: "CVs screened fairly against the job, and interviews booked",
    tools: [T("read_cvs", "Read CVs", "Reads applications"), T("criteria", "Job criteria", "Scores CVs only against the job's skills"), T("shortlist", "Shortlist", "Makes a shortlist with reasons"), T("book", "Book interviews", "Sends interview invites", true), T("reject", "Send rejections", "Emails candidates who were not shortlisted", true)],
    guide: [["fair", "Ignore age, gender, religion, tribe and photos"], ["reasons", "Give a reason for every score"], ["human", "A person makes every final decision"]],
  },
  jobs: {
    id: "jobs", title: "Job search assistant", short: "Job search", name: "Tobi", common: false, apps: ["web", "docs", "list"], before: 600, after: 180, effort: "Low",
    does: "Finds jobs that fit you, tailors your CV and cover letter, and tracks every application",
    pitch: "Jobs that fit you, a CV tailored to each one, and every application tracked",
    tools: [T("search", "Job search", "Searches job sites for roles that fit"), T("cv", "Your CV", "Reads your CV and experience"), T("tailor", "Tailor CV", "Rewrites your CV for each job, truthfully"), T("letter", "Cover letter", "Writes a cover letter for each job"), T("tracker", "Tracker", "Tracks applications and follow-ups")],
    guide: [["true", "Never invent experience or skills"], ["match", "Use the words from the job advert"], ["follow", "Remind me to follow up after a week"]],
  },
  interview: {
    id: "interview", title: "Interview coach", short: "Interviews", name: "Sade", common: false, apps: ["chat", "docs"], before: 240, after: 90, effort: "Low",
    does: "Asks you real interview questions for the job and coaches your answers",
    pitch: "Practise real interview questions and get coached on every answer",
    tools: [T("advert", "Read job advert", "Reads the job you are applying for"), T("questions", "Ask questions", "Asks likely interview questions"), T("feedback", "Feedback", "Coaches your answers with the STAR method"), T("company", "Company research", "Finds facts about the employer")],
    guide: [["star", "Coach me to answer with Situation, Task, Action, Result"], ["hard", "Include one hard question"], ["honest", "Be honest about weak answers"]],
  },
};

export const COMMON_AGENTS: CareerAgentId[] = ["inbox", "meetings", "reports", "data", "research", "planner", "slides"];
export const careerAgent = (id: string) => (CAREER_AGENTS as Record<string, CareerAgentDef | undefined>)[id] ?? null;

/** Every tool on, with approval: the agent at its best (used in the free preview). */
export const idealConfig = (id: CareerAgentId): CareerConfig => ({
  tools: Object.fromEntries(CAREER_AGENTS[id].tools.map((t) => [t.id, true])),
  approve: true,
  guide: Object.fromEntries(CAREER_AGENTS[id].guide.map(([k]) => [k, true])),
});

/** What the learner set up in the builder. */
export interface CareerConfig { tools: Record<string, boolean>; approve: boolean; guide: Record<string, boolean> }
