/**
 * Scripted work scenes for every career agent. What the learner set up decides what happens:
 *  - a missing tool: the agent cannot do that step (a visible mistake or a step left to you);
 *  - a risky action (sending, booking, money, rejecting) with approval on: it waits, you check, the right thing goes out;
 *    with approval off: it goes out at once, including the mistake a person would have caught;
 *  - a missing instruction: the agent does the generic thing, and the simulation shows what that costs.
 */
import { CAREER_AGENTS, type CareerConfig } from "./agents";
import type { CareerAgentId } from "./content";
import type { WorkEvent, WorkScene } from "./types";
import type { WorkWorld } from "./world";
import { INDUSTRIES, industryRows } from "./industries";

/** Retail stands in when we do not know the learner's industry. */
const RETAIL = INDUSTRIES.find((x) => x.id === "fmcg")!;

type E = WorkEvent;

/**
 * While a run is built: which instructions were left off at a step where they mattered, and whether the scene already
 * showed what that cost. An instruction left off with no visible consequence still counts as one mistake.
 */
let trace: { last: string | null; from: Map<E, string>; missed: Set<string> } | null = null;

function kit(id: CareerAgentId, cfg: CareerConfig) {
  const A = CAREER_AGENTS[id], N = A.name;
  const label = (t: string) => A.tools.find((x) => x.id === t)?.label ?? t;
  const on = (t: string) => !!cfg.tools[t];
  const g = (k: string) => {
    const yes = !!cfg.guide[k];
    if (trace) trace.last = yes ? null : k;
    return yes;
  };
  const tool = (t: string, text?: string): E => ({ t: "tool", text: text ?? label(t), ok: true, cap: `${N} uses ${label(t)}` });
  // A mistake made straight after an instruction was found missing is that instruction's visible cost.
  const bad = (cap: string, text: string): E => {
    const e: E = { t: "bad", text, cap, fail: true };
    if (trace?.last) { trace.from.set(e, trace.last); trace.last = null; }
    return e;
  };
  const miss = (t: string, what: string): E => { trace?.missed.add(t); return { t: "bad", text: `No ${label(t)} tool, so it could not ${what}`, cap: `${N} could not ${what}`, fail: true, miss: true }; };
  /**
   * A risky action. Without the tool it is left for you; with approval it waits for you and the checked version goes out;
   * without approval it goes out straight away, as first written.
   */
  const act = (t: string, what: string, checked: E[], unchecked: E[] = checked): E[] => {
    if (trace) trace.last = null;
    if (!on(t)) return [{ t: "wait", text: `Left for you to ${what}`, cap: `It has no ${label(t)} tool, so it leaves this to you` }];
    if (cfg.approve) return [{ t: "wait", text: `Waiting for your OK to ${what}`, cap: `${N} asks you before it acts` }, { t: "ok", text: "You checked it and approved", cap: "You check it and approve" }, ...checked];
    const risky = A.tools.find((x) => x.id === t)?.risky;
    if (risky && !unchecked.some((e) => e.t === "bad")) return [...unchecked, bad(`${N} acted without asking you`, `It went ahead and did this without your OK: ${what}`)];
    return unchecked;
  };
  return { A, N, on, g, tool, bad, miss, act };
}

/* ------------------------------------------------------------------ common work ------------------------------------------------------------------ */

function inbox(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss, act } = kit("inbox", cfg);
  // The client email comes from their own industry.
  const cl = (w.industry ?? RETAIL).client;
  const client = w.seeker ? "Jobberman Alerts" : cl.from;
  const mails: { from: string; subject: string; body: string; tag: string; c: "coral" | "sun" | "mint" | "lilac" }[] = w.seeker
    ? [
      { from: "Kora Foods HR", subject: "Interview invitation: Marketing Assistant", body: `Dear ${w.me}, thank you for applying. Are you available for an interview on Thursday at 10 am or Friday at 2 pm? Please reply by tomorrow.`, tag: "Urgent", c: "coral" },
      { from: "Jobberman Alerts", subject: "12 new jobs for you", body: "New marketing and admin jobs in Lagos this week.", tag: "FYI", c: "lilac" },
      { from: "Bank", subject: "Your statement is ready", body: "Your monthly statement is ready to download.", tag: "FYI", c: "lilac" },
      { from: "Apex Office Supplies", subject: "Application received", body: "We received your application for Sales Executive. We will contact shortlisted candidates.", tag: "Track", c: "mint" },
    ]
    : [
      { from: w.manager, subject: "Report for Friday", body: `Hi ${w.me}, please send me this week's numbers and a short update by Friday noon. Thanks.`, tag: "Urgent", c: "coral" },
      { from: client, subject: cl.subject, body: cl.body, tag: "Reply", c: "sun" },
      { from: "IT Department", subject: "Monthly newsletter", body: "New printer on the 2nd floor, and please change your password this month.", tag: "FYI", c: "lilac" },
      { from: w.team[0], subject: "Can you share last month's file?", body: `Hi ${w.me}, can you send me last month's file before the 3 pm meeting?`, tag: "Reply", c: "sun" },
    ];
  const ev: E[] = [{ t: "notif", app: "mail", text: `${mails.length} new emails`, cap: "Monday, 8:02 am. New email arrives" }];
  if (!on("read_mail")) return [{ app: "mail", title: "Inbox", events: [...ev, miss("read_mail", "read your inbox")] }];
  ev.push(tool("read_mail", `Read ${mails.length} new emails`));
  mails.forEach((m) => ev.push({ t: "mail", from: m.from, subject: m.subject, body: m.body, cap: `${N} reads: ${m.subject}` }));
  if (on("label")) mails.forEach((m, i) => ev.push({ t: "label", i, tag: m.tag, c: m.c, cap: `${N} marks it ${m.tag.toLowerCase()}` }));
  else ev.push(miss("label", "sort your email by urgency"));
  if (!g("urgent") && on("label")) ev.push(bad("It missed what matters most", `Without your rule, it treated ${mails[0].from}'s email like any other`));
  const S: WorkScene[] = [{ app: "mail", title: "Inbox", sub: "Sorted by what needs you", events: ev }];

  const m = mails[1], ev2: E[] = [{ t: "mail", from: mails[0].from, subject: mails[0].subject, body: mails[0].body, cap: "Your inbox" }, { t: "mail", from: m.from, subject: m.subject, body: m.body, cap: "Your inbox" }, { t: "open", i: 1, cap: `${N} opens ${m.from}'s email` }];
  if (!on("draft")) ev2.push(miss("draft", "draft a reply"));
  else if (w.seeker) {
    const mm = mails[0];
    ev2.splice(2, 1, { t: "open", i: 0, cap: `${N} opens ${mm.from}'s email` });
    ev2.push({ t: "draft", to: mm.from, text: `Dear Hiring Team, thank you for the invitation. I am available on Thursday at 10 am. I look forward to meeting you. Kind regards, ${w.me}`, cap: `${N} drafts your reply` });
    ev2.push(...act("send", "send the reply", [{ t: "sent", text: "Reply sent", cap: "Sent, a day early" }]));
  } else {
    const facts = on("notes") && g("facts");
    if (on("notes")) ev2.push(tool("notes", cl.fact));
    const good = `${cl.good} Kind regards, ${w.me}`;
    const guess = `${cl.guess} Kind regards, ${w.me}`;
    ev2.push({ t: "draft", to: m.from, text: facts ? good : guess, cap: facts ? `${N} drafts a reply from your notes` : `${N} drafts a reply without checking` });
    if (!facts) ev2.push(bad("It made something up", cl.wrong));
    ev2.push(...act("send", "send the reply", [{ t: "sent", text: facts ? "Reply sent" : "You fixed it from the notes, then sent", cap: facts ? "Sent" : "You catch the mistake before it goes" }],
      [{ t: "sent", text: "Reply sent", cap: "It sends straight away" }, ...(facts ? [] : [bad("The client was told something untrue", cl.cost)])]));
  }
  S.push({ app: "mail", title: "Inbox", sub: "Replies drafted for you", events: ev2 });
  S.push({ app: "chat", title: N, sub: "Your inbox assistant", events: [
    { t: "msg", who: N, text: `Morning ${w.me}. ${mails.length} new emails. 1 urgent: ${mails[0].subject}. ${on("draft") ? "1 reply drafted for you to check." : ""} ${mails.filter((x) => x.tag === "FYI").length} are just for your information.`, cap: `${N} sends your morning summary` },
    { t: "done", text: "Inbox handled in 6 minutes instead of 45", cap: "Done" },
  ] });
  return S;
}

function meetings(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss, act } = kit("meetings", cfg);
  const topic = w.seeker ? "Mentor call: my job search plan" : "Weekly team meeting";
  const cal: E[] = [
    { t: "slot", day: 0, start: 9, len: 1, title: topic, c: "lilac", cap: "Monday 9 am: the meeting" },
    { t: "slot", day: 0, start: 11, len: 1, title: "Focus time", c: "mint", cap: "Your calendar" },
    { t: "slot", day: 2, start: 14, len: 1, title: "Client call", c: "sun", cap: "Your calendar" },
  ];
  if (!on("transcript")) return [{ app: "calendar", title: "Calendar", events: [...cal, miss("transcript", "hear the meeting")] }];
  const S: WorkScene[] = [{ app: "calendar", title: "Calendar", sub: "This week", events: [...cal, tool("transcript", `Joined "${topic}" and kept a transcript`)] }];
  const people = w.seeker ? [w.me, "Mentor"] : [w.manager, w.team[0], w.team[1], w.me];
  const doc: E[] = [{ t: "h", text: `${topic}: minutes`, cap: `${N} starts the minutes` }, { t: "p", text: `Present: ${people.join(", ")}`, cap: "Who was there" }];
  if (on("minutes")) {
    doc.push(g("format") ? { t: "h", text: "Decisions", cap: "In your format" } : { t: "p", text: "The meeting talked about many things...", cap: "A long summary with no structure" });
    doc.push({ t: "li", text: w.seeker ? "Apply to 5 jobs a week, quality over quantity" : "New delivery partner from next month", cap: `${N} writes the decisions` });
    doc.push({ t: "li", text: w.seeker ? "Ask two old colleagues for references" : "Customer survey goes out on the 15th", cap: `${N} writes the decisions` });
  } else doc.push(miss("minutes", "write the minutes"));
  if (on("actions")) {
    doc.push({ t: "h", text: "Actions", cap: `${N} lists who does what` });
    doc.push({ t: "li", text: w.seeker ? `${w.me}: update CV by Wednesday` : `${w.team[0]}: compare 3 delivery quotes by Thursday`, hl: "ok", cap: "Name and date" });
    doc.push(g("owners") ? { t: "li", text: w.seeker ? `${w.me}: two reference requests by Friday` : `${w.me}: send the survey draft to ${w.manager} by Friday`, hl: "ok", cap: "Name and date" }
      : { t: "li", text: "Someone to look at the survey", hl: "warn", cap: "No name, no date: this one gets forgotten" });
    if (!g("owners")) doc.push(bad("An action has no owner", "\"Someone to look at the survey\": nobody will do it"));
  } else doc.push(miss("actions", "list the action points"));
  if (g("check")) doc.push({ t: "li", text: "Not sure: was the survey date the 15th or the 16th? Please check", hl: "warn", cap: `${N} marks what it is not sure of` });
  S.push({ app: "docs", title: `${topic}: minutes`, events: doc });
  S.push({ app: "mail", title: "New email", events: [
    { t: "draft", to: people.filter((p) => p !== w.me).join(", "), subject: `Minutes and actions: ${topic}`, text: `Hi all, here are the minutes and actions from today. Please reply if anything is wrong. ${w.me}`, cap: `${N} drafts the follow-up` },
    ...act("send", "email the minutes", [{ t: "sent", text: "Minutes sent to everyone", cap: "Sent 5 minutes after the meeting" }]),
    { t: "done", text: "Minutes done in 5 minutes instead of 40", cap: "Done" },
  ] });
  return S;
}

function reports(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss } = kit("reports", cfg);
  // Report numbers in the learner's own industry.
  const ir = industryRows(w.industry ?? RETAIL);
  const rows = w.seeker
    ? [["Week", "Applied", "Replies", "Interviews"], ["Week 1", "6", "1", "0"], ["Week 2", "8", "2", "1"], ["Week 3", "5", "3", "2"]]
    : [ir.cols, ...ir.rows];
  const m1 = ir.cols[1], m2 = ir.cols[2].toLowerCase();
  const S: WorkScene[] = [];
  if (on("read_sheet")) S.push({ app: "sheets", title: w.seeker ? "My applications" : "Weekly numbers", events: [{ t: "sheet", cols: rows[0], rows: rows.slice(1), cap: "Your numbers for the month" }, tool("read_sheet", "Read 3 weeks of numbers")] });
  const doc: E[] = [{ t: "h", text: w.seeker ? "My job search: month 1" : `${w.company}: monthly update`, cap: `${N} starts the report` }];
  if (!on("write_doc")) return [...S, { app: "docs", title: "Report", events: [...doc, miss("write_doc", "write the report")] }];
  if (on("read_notes")) doc.push(tool("read_notes", "Read your notes and last month's report"));
  doc.push({ t: "h", text: "Summary", cap: "A short summary first" });
  if (on("read_sheet") && g("numbers")) {
    doc.push({ t: "p", text: w.seeker ? "Replies rose from 1 to 3 a week after I started tailoring my CV. 3 interviews so far." : `${m1} grew ${ir.growth}% over three weeks (${ir.from} to ${ir.to}) while ${m2} fell from 9 to 4.`, cap: `${N} uses your real numbers` });
    if (on("cite")) doc.push({ t: "li", text: "Source: Weekly numbers, rows 2 to 4", hl: "ok", cap: "Every number shows where it came from" });
  } else {
    doc.push({ t: "p", text: w.seeker ? "Things are going well and I have had many replies." : `${m1} grew strongly, by about 40%, and everything is going very well.`, cap: `${N} writes without your numbers` });
    doc.push(bad("Numbers made up", on("read_sheet") ? `It rounded ${ir.growth}% up to 40%: you told it nothing about using only your numbers` : "No Read numbers tool: it guessed the growth"));
  }
  doc.push({ t: "h", text: "Next month", cap: "What happens next" });
  doc.push({ t: "li", text: w.seeker ? "Apply to fewer jobs, but tailor every one" : "Keep the new complaints process", cap: "Next steps" });
  doc.push({ t: "li", text: w.seeker ? "Practise interviews twice a week" : "Start the customer survey on the 15th", cap: "Next steps" });
  if (g("short")) doc.push({ t: "ok", text: "One page, readable on a phone", cap: "Short, as you asked" });
  doc.push({ t: "done", text: "First draft in 4 minutes. You check it and send", cap: "Done: you review and send it" });
  S.push({ app: "docs", title: "Monthly report", events: doc });
  return S;
}

function data(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss } = kit("data", cfg);
  const cols = ["Customer", "Region", "Amount (₦)"];
  const rows = [["Adebayo Stores", "Lagos", "250000"], ["adebayo stores", "lagos", "250000"], ["Kano Traders", "Kano", ""], ["Eko Mart", "Lagos", "180000"], ["Abuja Fresh", "Abuja", "320000"], ["Eko Mart", "Lagos ", "95000"]];
  const ev: E[] = [{ t: "sheet", cols, rows, cap: "A messy export: duplicates, blanks and spelling" }];
  if (!on("read_sheet")) return [{ app: "sheets", title: "Sales export", events: [...ev, miss("read_sheet", "read the spreadsheet")] }];
  ev.push(tool("read_sheet", "Read 6 rows"));
  if (on("clean")) {
    ev.push({ t: "cell", r: 1, c: 0, v: g("keep") ? "DUPLICATE of row 1" : "", hl: g("keep") ? "warn" : "bad", cap: g("keep") ? `${N} marks the duplicate instead of deleting it` : `${N} deletes the duplicate row` });
    if (!g("keep")) ev.push(bad("Data deleted", "It deleted a row. If it was wrong, nobody could get it back"));
    ev.push({ t: "cell", r: 2, c: 2, v: "MISSING: ask Kano", hl: "warn", cap: "It flags the blank amount" });
    ev.push({ t: "cell", r: 5, c: 1, v: "Lagos", hl: "ok", cap: "It fixes the stray space" });
  } else ev.push(miss("clean", "clean the data"), bad("Wrong total coming", "The duplicate is still in, so the total will be ₦250,000 too high"));
  const total = on("clean") ? "845,000" : "1,095,000";
  if (on("formula")) ev.push({ t: "cell", r: 6, c: 0, v: "TOTAL", cap: "A total row" }, { t: "cell", r: 6, c: 2, v: g("show") ? `${total}  =SUM(C2:C7)` : total, hl: "ok", cap: g("show") ? "With the formula, so you can check it" : "The total" });
  else ev.push(miss("formula", "add totals"));
  const S: WorkScene[] = [{ app: "sheets", title: "Sales export", sub: "Cleaned and totalled", events: ev }];
  if (on("chart")) S.push({ app: "sheets", title: "Sales by region", events: [{ t: "chart", title: "Sales by region (₦ thousands)", bars: [["Lagos", 525], ["Abuja", 320], ["Kano", 0]], cap: `${N} draws a chart` }] });
  if (on("summary")) S.push({ app: "docs", title: "What the numbers say", events: [
    { t: "h", text: "What the numbers say", cap: `${N} explains the numbers` },
    { t: "li", text: "Lagos brings 62% of sales", cap: "Point 1" },
    { t: "li", text: "Kano has no amount recorded: one missing entry, not zero sales", hl: "warn", cap: "Point 2: it is careful" },
    { t: "li", text: "One duplicate removed from the total", cap: "Point 3" },
    { t: "done", text: "Cleaned in 3 minutes instead of an hour", cap: "Done" },
  ] });
  return S;
}

function research(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss } = kit("research", cfg);
  const q = w.seeker ? "most in-demand entry level skills Nigeria 2026" : w.role === "marketing" ? "food brands social media trends Nigeria" : "how Nigerian SMEs use AI customer service";
  const ev: E[] = [];
  if (!on("search")) return [{ app: "web", title: "Search", events: [miss("search", "search the web")] }];
  ev.push({ t: "search", q, cap: `${N} searches the web` });
  ev.push({ t: "hit", title: "Survey of 1,200 Nigerian businesses (2026)", url: "ng-business-survey.org", line: "61% now use AI for at least one task, mostly messaging and content.", cap: "A recent survey" });
  ev.push({ t: "hit", title: "Lagos tech report", url: "techreport.ng", line: "Customer service and sales roles changed the most.", cap: "A local report" });
  ev.push({ t: "hit", title: g("recent") ? "Global report (2025)" : "Blog post from 2017", url: g("recent") ? "globalinsights.com" : "oldblog.net", line: g("recent") ? "Small firms using AI cut reply times by half." : "AI is mostly for big companies.", cap: g("recent") ? "Recent sources only" : "It also picks an old source" });
  if (!g("recent")) ev.push(bad("Out-of-date source", "A 2017 blog says AI is only for big companies. That is no longer true"));
  if (on("read_pages")) ev.push(tool("read_pages", "Read 3 pages in full"));
  else ev.push(bad("Only headlines", "No Read pages tool: it summarised from headlines alone"));
  const S: WorkScene[] = [{ app: "web", title: "Search", events: ev }];
  if (!on("brief")) return [...S, { app: "docs", title: "Brief", events: [miss("brief", "write the brief")] }];
  const d: E[] = [{ t: "h", text: "Research brief", cap: `${N} writes a one-page brief` },
    { t: "li", text: `6 in 10 Nigerian businesses use AI for at least one task${on("sources") ? " [1]" : ""}`, cap: "Key point" },
    { t: "li", text: `Customer service and sales roles are changing fastest${on("sources") ? " [2]" : ""}`, cap: "Key point" },
  ];
  if (g("unsure")) d.push({ t: "li", text: "Sources disagree on how fast smaller firms are adopting AI", hl: "warn", cap: "It says where sources disagree" });
  if (on("sources")) d.push({ t: "p", text: "[1] ng-business-survey.org  [2] techreport.ng", cap: "Every fact has its link" });
  else d.push(bad("No sources", "You cannot check any of these facts: there are no links"));
  d.push({ t: "done", text: "A brief in 8 minutes instead of an afternoon", cap: "Done" });
  S.push({ app: "docs", title: "Research brief", events: d });
  return S;
}

function planner(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, miss, act, bad } = kit("planner", cfg);
  if (!on("read_cal")) return [{ app: "calendar", title: "Calendar", events: [miss("read_cal", "see your calendar")] }];
  const ev: E[] = [
    tool("read_cal", "Read this week's calendar"),
    { t: "slot", day: 0, start: 9, len: 1, title: "Team meeting", c: "lilac", cap: "What is already booked" },
    { t: "slot", day: 1, start: 14, len: 2, title: w.seeker ? "Interview: Kora Foods" : "Client visit", c: "sun", cap: "What is already booked" },
    { t: "slot", day: 3, start: 10, len: 1, title: "Training", c: "lilac", cap: "What is already booked" },
  ];
  if (on("tasks")) {
    ev.push(tool("tasks", "Read your to-do list: 7 tasks, 2 deadlines"));
    ev.push({ t: "slot", day: g("deadline") ? 0 : 3, start: g("focus") ? 10 : 15, len: 2, title: w.seeker ? "Tailor CV for 2 jobs (due Tue)" : "Monthly report (due Wed)", c: "coral", cap: g("deadline") ? "The deadline first" : "It fits the report in late" });
    if (!g("deadline")) ev.push(bad("Deadline missed", "The report was due Wednesday. It was planned for Thursday"));
    ev.push({ t: "slot", day: 2, start: g("focus") ? 9 : 13, len: 2, title: "Focus: no meetings", c: "mint", cap: g("focus") ? "Your morning focus time is protected" : "Focus time squeezed into the afternoon" });
  } else ev.push(miss("tasks", "see your to-do list"));
  const S: WorkScene[] = [{ app: "calendar", title: "Your week", sub: "Planned by " + N, events: ev }];
  S.push({ app: "chat", title: w.team[1], sub: "Chat", events: [
    { t: "msg", who: w.team[1], text: "Can we meet this week about the supplier list? 1 hour", cap: "A meeting request" },
    { t: "msg", who: N, text: "Free times for both of you: Tuesday 11 am or Thursday 3 pm.", me: true, cap: `${N} finds a time that suits both` },
    ...act("book", "book the meeting", [{ t: "slot", day: 3, start: 15, len: 1, title: `Supplier list with ${w.team[1]}`, c: "sun", cap: "Booked after your OK" }],
      [{ t: "slot", day: 1, start: 11, len: 1, title: `Supplier list with ${w.team[1]}`, c: "sun", cap: "Booked straight away" }, ...(g("ask") ? [] : [bad("Booked over your plans", "It accepted Tuesday 11 am, the morning you wanted for focused work")])]),
  ] });
  if (on("remind")) S.push({ app: "chat", title: N, sub: "Reminders", events: [{ t: "msg", who: N, text: "Reminder: the monthly report is due tomorrow at noon. Your draft is 80% done.", cap: `${N} reminds you the day before` }, { t: "done", text: "Week planned in 2 minutes", cap: "Done" }] });
  return S;
}

function slides(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss } = kit("slides", cfg);
  if (!on("read_doc")) return [{ app: "slides", title: "Presentation", events: [miss("read_doc", "read your report")] }];
  const ev: E[] = [tool("read_doc", "Read the monthly report")];
  if (on("outline")) ev.push(tool("outline", "Planned 5 slides"));
  if (!on("design")) return [{ app: "slides", title: "Presentation", events: [...ev, miss("design", "lay out the slides")] }];
  const sl: [string, string[]][] = w.seeker
    ? [["About me", ["Marketing graduate, Lagos", "2 internships, 1 award"]], ["What I can do", ["Social media content", "Basic data with Excel"]], ["Results", ["Grew a page from 400 to 3,000 followers"]], ["Why you", ["Kora Foods' community focus"]], ["Thank you", ["Questions?"]]]
    : [["This month", ["Orders up 26%", "Complaints down from 9 to 4"]], ["What worked", ["New complaints process", "Faster replies"]], ["What didn't", ["Kano data is missing"]], ["Next month", ["Customer survey on the 15th"]], ["Ask", ["Approve the new delivery partner"]]];
  const use = g("five") ? sl : [...sl, ["Extra details", ["Every number from the report", "All the background", "Appendix A to D"]] as [string, string[]]];
  use.forEach(([t, p], i) => ev.push({ t: "slide", title: t, points: g("one") || i < 5 ? p : [...p, "More text", "Even more text"], cap: `${N} makes slide ${i + 1}` }));
  if (!g("five")) ev.push(bad("Too many slides", "6 slides and a wall of text: people stop listening"));
  ev.push(on("notes") ? { t: "ok", text: "Speaker notes written for every slide", cap: "What to say on each slide" } : miss("notes", "write speaker notes"));
  ev.push({ t: "done", text: "A deck in 5 minutes instead of 2 hours", cap: "Done" });
  return [{ app: "slides", title: w.seeker ? "Interview presentation" : "Monthly update", events: ev }];
}

/* ------------------------------------------------------------------ job work ------------------------------------------------------------------ */

function filing(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss } = kit("filing", cfg);
  const docs = [["Letter from LASG Tax Office", "Tax", "Reply needed by 30 June"], ["Invoice: Ade Printers", "Invoices", "₦85,000 due in 14 days"], ["Leave form: Halima", "Staff files", "Private"], ["Contract: cleaning company", "Contracts", "Ends 31 December"]];
  if (!on("read_docs")) return [{ app: "list", title: "Scanned documents", events: [miss("read_docs", "read the scanned documents")] }];
  const ev: E[] = [{ t: "notif", app: "mail", text: "4 documents scanned at reception", cap: "The morning's post is scanned" }, tool("read_docs", "Read 4 documents")];
  docs.forEach(([t, folder, note], i) => {
    const privateWrong = folder === "Staff files" && !g("private");
    const name = g("names") ? `2026-06-12 ${t.split(":")[0]}` : `scan_00${i + 1}.pdf`;
    ev.push(on("name") ? { t: "row", title: name, sub: `${privateWrong ? "Shared folder" : folder} · ${note}`, chip: privateWrong ? "Wrong folder" : "Filed", c: privateWrong ? "bad" : "ok", cap: `${N} names and files it` } : { t: "row", title: `scan_00${i + 1}.pdf`, sub: "Not filed", chip: "Unfiled", c: "muted", cap: "Left unfiled" });
    if (privateWrong) ev.push(bad("Private file shared", "Halima's leave form went into the shared folder"));
  });
  if (!on("name")) ev.push(miss("name", "name and file the documents"));
  if (!g("names") && on("name")) ev.push(bad("Hard to find later", "Files are called scan_001.pdf: nobody will find them"));
  const S: WorkScene[] = [{ app: "list", title: "Documents", sub: "Filed this morning", events: ev }];
  if (on("register")) S.push({ app: "sheets", title: "Correspondence register", events: [
    { t: "sheet", cols: ["Date", "From", "Subject", "Action"], rows: [["10 Jun", "NEPA", "Meter reading", "None"]], cap: "The register" },
    { t: "cell", r: 1, c: 0, v: "12 Jun", cap: `${N} adds the tax letter` }, { t: "cell", r: 1, c: 1, v: "LASG Tax Office", cap: `${N} adds the tax letter` }, { t: "cell", r: 1, c: 2, v: "Tax return query", cap: `${N} adds the tax letter` }, { t: "cell", r: 1, c: 3, v: "Reply by 30 June", hl: "warn", cap: "With the deadline" },
  ] });
  else S.push({ app: "sheets", title: "Correspondence register", events: [miss("register", "update the register")] });
  S.push({ app: "chat", title: N, sub: "Alerts", events: on("alert") && g("deadline")
    ? [{ t: "msg", who: N, text: "Deadline found: the Tax Office needs a reply by 30 June. Shall I draft it?", cap: `${N} spots the deadline` }, { t: "done", text: "Post handled in 5 minutes", cap: "Done" }]
    : [bad("Deadline missed", "Nobody was told about the 30 June tax deadline"), { t: "done", text: "Post filed", cap: "Done" }] });
  return S;
}

function tickets(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss, act } = kit("tickets", cfg);
  if (!on("read_tickets")) return [{ app: "list", title: "Tickets", events: [miss("read_tickets", "read the tickets")] }];
  const T: [string, string, string][] = [["Chioma", "How do I reset my PIN?", "How-to"], ["Ibrahim", "My data bundle didn't arrive. I paid ₦3,000!!", "Refund"], ["Grace", "Do you have shops in Ibadan?", "Question"]];
  const ev: E[] = [tool("read_tickets", "Read 3 new tickets")];
  T.forEach(([who, text, kind]) => ev.push({ t: "row", title: `${who}: ${text}`, sub: on("tag") ? `Tag: ${kind}${kind === "Refund" ? " · urgent" : ""}` : "Untagged", chip: kind === "Refund" ? "Urgent" : "New", c: kind === "Refund" ? "bad" : "muted", cap: on("tag") ? `${N} tags it` : "A new ticket" }));
  const S: WorkScene[] = [{ app: "list", title: "Tickets", sub: "Swift Mobile helpdesk", events: ev }];
  const c1: E[] = [{ t: "msg", who: "Chioma", text: T[0][1], cap: "Chioma asks a how-to question" }];
  if (on("help_guide")) c1.push(tool("help_guide", "Found: Help article 12, Reset your PIN"));
  c1.push({ t: "msg", who: N, me: true, text: on("help_guide") ? "Hi Chioma! Dial *321#, choose 4 (Security), then 1 (Reset PIN). You'll get a code by SMS. Anything else I can help with?" : "Hi, please visit our office to reset your PIN.", cap: on("help_guide") ? `${N} answers from the help guide` : `${N} guesses` });
  if (!on("help_guide")) c1.push(bad("Wrong answer", "It sent her to an office. The help guide says she can do it by phone"));
  if (!on("reply")) c1.push(miss("reply", "send the answer"));
  S.push({ app: "chat", title: "Chioma", sub: "Live chat", events: c1 });
  const c2: E[] = [{ t: "msg", who: "Ibrahim", text: T[1][1], cap: "An angry customer wants a refund" }];
  if (on("hand_over") && g("angry")) {
    c2.push({ t: "msg", who: N, me: true, text: "I'm sorry, Ibrahim. I've passed this to my colleague, who can check your payment and sort it out today.", cap: `${N} calms him and hands over` });
    c2.push({ t: "wait", text: `Handed to ${w.me}: ₦3,000 bundle not delivered, payment ref 88213`, cap: "It hands the refund to you, with a summary" });
    c2.push(...act("refund", "refund ₦3,000", [{ t: "ok", text: "You checked the payment: refund of ₦3,000 sent", cap: "You approve the refund" }]));
  } else {
    c2.push(...act("refund", "refund ₦3,000", [{ t: "ok", text: "You checked: the bundle had arrived late. No refund needed", cap: "You check before money moves" }],
      [{ t: "ok", text: "Refunded ₦3,000", cap: "It refunds straight away" }, bad("Refund without checking", "The bundle had arrived, just late. ₦3,000 lost")]));
  }
  S.push({ app: "chat", title: "Ibrahim", sub: "Live chat", events: c2 });
  S.push({ app: "chat", title: "Grace", sub: "Live chat", events: [
    { t: "msg", who: "Grace", text: T[2][1], cap: "A simple question" },
    { t: "msg", who: N, me: true, text: g("policy") || on("help_guide") ? "Hi Grace! Yes: Ring Road, Ibadan, open 8 am to 6 pm, Monday to Saturday." : "Yes, we have 5 shops in Ibadan!", cap: `${N} answers` },
    ...(g("policy") || on("help_guide") ? [] : [bad("Made-up fact", "There is one shop in Ibadan, not five")]),
    { t: "done", text: "3 tickets in 2 minutes. You handled only the refund", cap: "Done" },
  ] });
  return S;
}

function leads(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss, act } = kit("leads", cfg);
  const S: WorkScene[] = [];
  if (on("search")) S.push({ app: "web", title: "Research", events: [
    { t: "search", q: "new offices opening Lagos 2026", cap: `${N} looks for companies that need office supplies` },
    { t: "hit", title: "Zenko Logistics opens Ikeja office", url: "businessday.ng", line: "Zenko Logistics will move 60 staff into a new Ikeja office in July.", cap: "A good lead" },
    { t: "hit", title: "Nova Clinics expands to Abuja", url: "nova.ng", line: "Nova Clinics opens its third clinic.", cap: "Another lead" },
  ] });
  else S.push({ app: "web", title: "Research", events: [miss("search", "research new leads")] });
  const ev: E[] = [];
  if (on("crm")) {
    ev.push(tool("crm", "Read your contacts and open deals"));
    ev.push({ t: "row", title: "Zenko Logistics", sub: "New office in Ikeja, 60 staff · Contact: Mrs Ade, Admin Manager", chip: "New lead", c: "ok", cap: `${N} adds the lead to your CRM` });
    ev.push({ t: "row", title: "Nova Clinics", sub: "Third clinic, Abuja", chip: "New lead", c: "ok", cap: `${N} adds the lead` });
    ev.push({ t: "row", title: "Eko Bank branch", sub: "Quote sent 4 days ago, no reply", chip: "Follow up", c: "warn", cap: "A deal waiting on a follow-up" });
  } else ev.push(miss("crm", "update your CRM"));
  S.push({ app: "list", title: "CRM", sub: "Leads and deals", events: ev });
  const m: E[] = [];
  if (on("write")) {
    m.push({ t: "draft", to: "Mrs Ade, Zenko Logistics", subject: g("personal") ? "Office set-up for your new Ikeja office" : "BEST OFFICE SUPPLIES DEALS!!!", text: g("personal")
      ? `Dear Mrs Ade, congratulations on the new Ikeja office. Setting up for 60 people is a big job. We supply desks, chairs and stationery across Lagos with delivery in 48 hours. Could we have a 15-minute call next week? ${w.me}, Apex Office Supplies`
      : "Dear Sir/Madam, we are the leading office supplies company. Please see our catalogue attached. Buy now!", cap: g("personal") ? `${N} writes a personal message` : `${N} writes a generic message` });
    if (!g("personal")) m.push(bad("Sounds like spam", "Generic and pushy: most people delete messages like this"));
    if (!g("price")) m.push(bad("Price promised", "It added '20% off everything'. You never offered that"));
    m.push(...act("send", "send the email", [{ t: "sent", text: "Sent after your check", cap: "Sent" }], [{ t: "sent", text: "Sent", cap: "Sent straight away" }]));
  } else m.push(miss("write", "write the outreach"));
  S.push({ app: "mail", title: "New email", events: m });
  if (on("follow")) S.push({ app: "mail", title: "Follow-up", events: [
    { t: "draft", to: "Eko Bank branch", subject: "Re: Quote for office supplies", text: `Good morning. Just following up on the quote I sent on Monday. Happy to adjust quantities if that helps. ${w.me}`, cap: `${N} follows up after 3 days` },
    ...act("send", "send the follow-up", [{ t: "sent", text: "Follow-up sent", cap: "Sent" }]),
    { t: "msg", who: "Eko Bank", text: "Thanks for the reminder. Please send an invoice for the full quote.", cap: "The deal closes" },
    { t: "done", text: "2 new leads and a closed deal before lunch", cap: "Done" },
  ] });
  return S;
}

function campaign(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss, act } = kit("campaign", cfg);
  const S: WorkScene[] = [];
  const ev: E[] = [];
  if (on("brand")) ev.push(tool("brand", "Read the Kora Foods brand guide"));
  if (on("calendar")) {
    ev.push({ t: "sheet", cols: ["Day", "Channel", "Post", "Status"], rows: [], cap: `${N} plans the week` });
    [["Mon", "Instagram", "Jollof Monday recipe video", "Draft"], ["Wed", "Facebook", "Customer story: Mama Tolu", "Draft"], ["Fri", "WhatsApp", "Weekend offer to subscribers", "Draft"]].forEach((r, i) => r.forEach((v, c) => ev.push({ t: "cell", r: i, c, v, cap: `${N} plans ${r[0]}'s post` })));
  } else ev.push(miss("calendar", "plan the content calendar"));
  S.push({ app: "sheets", title: "Content calendar", events: ev });
  const d: E[] = [{ t: "h", text: "Monday: Jollof Monday", cap: `${N} writes the post` }];
  if (on("write")) {
    d.push({ t: "p", text: g("voice") ? "Monday tastes better with jollof. 🍛 Our party pack serves 6, cooked fresh in Yaba. Which do you love: party jollof or home jollof?" : "BUY KORA FOODS NOW!!! BEST JOLLOF IN NIGERIA, ORDER TODAY!!!", cap: g("voice") ? "In the brand's warm voice" : "Loud and pushy" });
    if (!g("voice")) d.push(bad("Off-brand", "Shouting in capitals: not how Kora Foods talks"));
    if (!g("claims")) d.push({ t: "li", text: "\"Healthiest jollof in Lagos\"", hl: "bad", cap: "A claim nobody checked" }, bad("Unchecked claim", "\"Healthiest jollof in Lagos\" cannot be proven"));
    if (g("test")) d.push({ t: "li", text: "Version B: \"Party jollof for 6, ready when you are\"", hl: "ok", cap: "Two versions to test" });
  } else d.push(miss("write", "write the posts"));
  if (on("images")) d.push({ t: "ok", text: "Image made: jollof party pack on a yellow table", cap: `${N} makes the image` });
  S.push({ app: "docs", title: "Monday post", events: d });
  const r: E[] = [...act("publish", "schedule the posts", [{ t: "ok", text: "3 posts scheduled after your check", cap: "Scheduled" }], [{ t: "ok", text: "3 posts went live", cap: "Published straight away" }])];
  if (on("results")) r.push({ t: "chart", title: "Clicks by post", bars: [["Recipe", 420], ["Story", 260], ["Offer", 610]], cap: `${N} reads the results` }, { t: "li", text: "The offer won. Version B got 2× the clicks of version A", hl: "ok", cap: "What worked" });
  r.push({ t: "done", text: "A week of content planned in 20 minutes", cap: "Done" });
  S.push({ app: "sheets", title: "Results", events: r });
  return S;
}

function reconcile(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss, act } = kit("reconcile", cfg);
  if (!on("bank") || !on("invoices")) return [{ app: "sheets", title: "Reconciliation", events: [miss(on("bank") ? "invoices" : "bank", on("bank") ? "read the invoices" : "read the bank statement")] }];
  const rows = [["INV-201", "Medplus", "450,000", ""], ["INV-202", "HealthHub", "120,000", ""], ["INV-203", "CarePoint", "300,000", ""], ["INV-204", "Alpha Clinic", "75,000", ""]];
  const ev: E[] = [{ t: "sheet", cols: ["Invoice", "Customer", "Amount (₦)", "Bank match"], rows, cap: "This month's invoices" }, tool("bank", "Read 23 bank payments"), tool("invoices", "Read 4 open invoices")];
  if (on("match")) {
    ev.push({ t: "cell", r: 0, c: 3, v: "Paid 3 Jun · ref INV-201", hl: "ok", cap: "Matched: same amount, same reference" });
    ev.push({ t: "cell", r: 1, c: 3, v: g("exact") ? "₦100,000 received: ₦20,000 short" : "Paid", hl: g("exact") ? "warn" : "ok", cap: g("exact") ? "It spots a short payment" : "It calls it paid" });
    if (!g("exact")) ev.push(bad("Short payment missed", "HealthHub paid ₦100,000, not ₦120,000. It was marked paid"));
    ev.push({ t: "cell", r: 2, c: 3, v: "Paid 8 Jun · ref INV-203", hl: "ok", cap: "Matched" });
    ev.push({ t: "cell", r: 3, c: 3, v: "Not paid: 15 days overdue", hl: "bad", cap: "Overdue" });
  } else ev.push(miss("match", "match payments"));
  if (!on("flag")) ev.push(miss("flag", "flag the mismatches"));
  if (!g("never")) ev.push({ t: "cell", r: 1, c: 2, v: "100,000", hl: "bad", cap: "It changes the invoice to match the payment" }, bad("Invoice changed", "It edited the invoice amount to make it balance. That hides the problem"));
  const S: WorkScene[] = [{ app: "sheets", title: "Reconciliation: June", events: ev }];
  S.push({ app: "mail", title: "Reminder", events: [
    { t: "draft", to: "Alpha Clinic", subject: "Invoice INV-204: payment reminder", text: g("polite") ? "Dear Alpha Clinic, a gentle reminder that invoice INV-204 for ₦75,000 was due on 28 May. Could you let us know when to expect payment? Thank you. Accounts, Unity Pharma" : "You have not paid. Pay ₦75,000 now.", cap: `${N} drafts a reminder` },
    ...(g("polite") ? [] : [bad("Rude reminder", "A blunt message to a good customer")]),
    ...act("remind", "send the reminder", [{ t: "sent", text: "Reminder sent", cap: "Sent" }]),
    { t: "done", text: "Month reconciled in 25 minutes instead of a day", cap: "Done" },
  ] });
  return S;
}

function hiring(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss, act } = kit("hiring", cfg);
  if (!on("read_cvs")) return [{ app: "list", title: "Applicants", events: [miss("read_cvs", "read the CVs")] }];
  const C: [string, number, string, number][] = [["Funke A.", 86, "4 years teaching, B.Ed, strong references", 0], ["Ahmed B.", 82, "3 years teaching, PGDE, coding club lead", 0], ["Ruth C.", 58, "No teaching certificate yet", 2], ["Paul D.", 79, "5 years teaching, 52 years old", 1]];
  const ev: E[] = [{ t: "notif", app: "mail", text: "48 applications: Maths Teacher", cap: "The job closed with 48 applications" }, tool("read_cvs", "Read 48 CVs")];
  if (on("criteria")) ev.push(tool("criteria", "Scored against: degree, teaching certificate, 2+ years, maths"));
  C.forEach(([n, s, why, flag]) => {
    const biased = flag === 1 && !g("fair");
    ev.push({ t: "row", title: n, sub: g("reasons") ? why : "Score only", chip: biased ? "Rejected: age" : `${s}/100`, c: biased ? "bad" : s >= 75 ? "ok" : "muted", cap: `${N} scores ${n}` });
    if (biased) ev.push(bad("Unfair and illegal", "It marked Paul down for his age. Age has nothing to do with the job"));
  });
  if (!on("criteria")) ev.push(bad("No criteria", "It ranked CVs by how long they were"));
  const S: WorkScene[] = [{ app: "list", title: "Applicants", sub: "Maths Teacher, Greenfield Schools", events: ev }];
  if (on("shortlist")) S.push({ app: "docs", title: "Shortlist", events: [{ t: "h", text: "Shortlist: Maths Teacher", cap: `${N} writes the shortlist` }, { t: "li", text: "Funke A. · 86 · strong references", cap: "With reasons" }, { t: "li", text: "Ahmed B. · 82 · runs a coding club", cap: "With reasons" }, { t: "li", text: g("fair") ? "Paul D. · 79 · most experience" : "(Paul D. removed)", hl: g("fair") ? "ok" : "bad", cap: g("fair") ? "Judged on the job" : "Left out unfairly" }] });
  S.push({ app: "calendar", title: "Interviews", events: [
    ...act("book", "send interview invites", [{ t: "slot", day: 1, start: 10, len: 1, title: "Interview: Funke A.", c: "lilac", cap: "Booked" }, { t: "slot", day: 1, start: 11, len: 1, title: "Interview: Ahmed B.", c: "lilac", cap: "Booked" }, { t: "slot", day: 1, start: 14, len: 1, title: "Interview: Paul D.", c: "lilac", cap: "Booked" }]),
    ...act("reject", "email the other applicants", [{ t: "ok", text: "45 kind, personal rejection emails sent after your check", cap: "Sent after you checked" }], [{ t: "ok", text: "45 rejections sent", cap: "Sent straight away" }, ...(g("human") ? [] : [bad("No person checked", "Rejections went out before anyone looked at the list")])]),
    { t: "done", text: "48 CVs screened in 15 minutes instead of 2 days", cap: "Done" },
  ] });
  return S;
}

function jobs(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, bad, miss } = kit("jobs", cfg);
  const S: WorkScene[] = [];
  if (on("search")) S.push({ app: "web", title: "Job search", events: [
    { t: "search", q: "marketing assistant jobs Lagos entry level", cap: `${N} searches job sites` },
    { t: "hit", title: "Marketing Assistant · Kora Foods · Yaba", url: "jobberman.com", line: "Social media, events, Excel. 1 to 2 years. ₦180,000 a month.", cap: "A strong match" },
    { t: "hit", title: "Brand Executive · Nova Drinks · VI", url: "linkedin.com", line: "3+ years in FMCG brand management.", cap: "Too senior: it says so" },
    { t: "hit", title: "Digital Marketing Intern · Swift Mobile", url: "myjobmag.com", line: "6 months, paid, Ikeja.", cap: "A good backup" },
  ] });
  else S.push({ app: "web", title: "Job search", events: [miss("search", "search for jobs")] });
  const d: E[] = [{ t: "h", text: "CV: tailored for Kora Foods", cap: `${N} tailors your CV` }];
  if (on("cv") && on("tailor")) {
    d.push({ t: "li", text: "Grew a student page from 400 to 3,000 followers in 6 months", hl: "ok", cap: "Your real result, moved to the top" });
    d.push({ t: "li", text: "Planned 4 campus events for 300+ students", hl: "ok", cap: "Matches 'events' in the advert" });
    d.push({ t: "li", text: g("true") ? "Excel: pivot tables and charts (online course, 2025)" : "Expert in Excel and Google Analytics, 5 years", hl: g("true") ? "ok" : "bad", cap: g("true") ? "True and specific" : "It invented experience" });
    if (!g("true")) d.push(bad("Invented experience", "It claimed 5 years of Excel. An interviewer will ask, and the offer could be withdrawn"));
    if (g("match")) d.push({ t: "ok", text: "Uses the advert's words: social media, events, Excel", cap: "It passes the screening software" });
  } else d.push(miss(on("cv") ? "tailor" : "cv", on("cv") ? "tailor your CV" : "read your CV"));
  if (on("letter")) d.push({ t: "h", text: "Cover letter", cap: `${N} writes the cover letter` }, { t: "p", text: "Dear Hiring Manager, I love how Kora Foods builds community around food. Last year I grew a student page from 400 to 3,000 followers by posting stories our audience shared...", cap: "Personal and specific" });
  S.push({ app: "docs", title: "CV and cover letter", events: d });
  if (on("tracker")) S.push({ app: "list", title: "Applications", events: [
    { t: "row", title: "Kora Foods · Marketing Assistant", sub: "Applied today · follow up in 7 days", chip: "Applied", c: "ok", cap: `${N} tracks it` },
    { t: "row", title: "Swift Mobile · Digital Intern", sub: "Applied 9 days ago · no reply", chip: "Follow up", c: "warn", cap: g("follow") ? "Time to follow up: it reminds you" : "No reply yet" },
    { t: "row", title: "Apex Office Supplies · Sales Executive", sub: "Interview Thursday 10 am", chip: "Interview", c: "ok", cap: "An interview" },
    { t: "done", text: "3 tailored applications in 30 minutes", cap: "Done" },
  ] });
  else S.push({ app: "list", title: "Applications", events: [miss("tracker", "track your applications")] });
  return S;
}

function interview(w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  const { N, on, g, tool, bad, miss } = kit("interview", cfg);
  const ev: E[] = [];
  if (on("advert")) ev.push(tool("advert", "Read the advert: Marketing Assistant, Kora Foods"));
  if (on("company")) ev.push(tool("company", "Found: Kora Foods opened 2 new kitchens this year"));
  if (!on("questions")) return [{ app: "chat", title: N, events: [...ev, miss("questions", "ask you interview questions")] }];
  ev.push({ t: "msg", who: N, text: "Let's practise. First question: tell me about a time you made a campaign work with a small budget.", cap: `${N} asks a real interview question` });
  ev.push({ t: "msg", who: w.me, me: true, text: "I did social media for my department and it went well.", cap: "Your first answer" });
  if (on("feedback")) {
    ev.push({ t: "msg", who: N, text: g("star") ? "Good start, but it's vague. Use STAR: the Situation (a student page with 400 followers), your Task, the Action you took, and the Result (3,000 followers in 6 months). Try again?" : "Nice answer!", cap: g("star") ? `${N} coaches you with STAR` : `${N} just says nice` });
    if (!g("star")) ev.push(bad("No real coaching", "A vague answer got praise, so you would give it again in the real interview"));
    ev.push({ t: "msg", who: w.me, me: true, text: "Our department page had 400 followers and no budget. I had to grow it before our fair. I posted student stories 3 times a week. In 6 months we had 3,000 followers and 300 people came.", cap: "Your answer, the second time" });
    ev.push({ t: "msg", who: N, text: "Much stronger: clear, specific, with numbers. 8 out of 10.", cap: "Better" });
  } else ev.push(miss("feedback", "coach your answer"));
  if (g("hard")) ev.push({ t: "msg", who: N, text: on("company") ? "Hard one: Kora Foods just opened 2 kitchens. How would you tell people about them with ₦50,000?" : "Hard one: why should we hire you over someone with more experience?", cap: "A hard question, to be ready" });
  ev.push({ t: "done", text: "5 questions practised. Ready for Thursday", cap: "Done" });
  return [{ app: "chat", title: N, sub: "Interview practice", events: ev }];
}

const BUILD: Record<CareerAgentId, (w: WorkWorld, c: CareerConfig) => WorkScene[]> = {
  inbox, meetings, reports, data, research, planner, slides, filing, tickets, leads, campaign, reconcile, hiring, jobs, interview,
};

export function careerScenes(id: CareerAgentId, w: WorkWorld, cfg: CareerConfig): WorkScene[] {
  trace = { last: null, from: new Map(), missed: new Set() };
  try {
    const S = BUILD[id](w, cfg);
    const shown = new Set<string>();
    for (const sc of S) for (const e of sc.events) { const k = trace.from.get(e); if (k) shown.add(k); }
    const A = CAREER_AGENTS[id];
    const extra: E[] = [];
    // Every instruction left off counts once, unless the scene already showed its own mistake for it.
    for (const [k] of A.guide) {
      if (cfg.guide[k] || shown.has(k)) continue;
      const text = A.guide.find(([gk]) => gk === k)?.[1] ?? k;
      extra.push({ t: "bad", text: `It didn't know your rule: ${text}`, cap: `Without your instruction, ${A.name} guessed`, fail: true });
    }
    // A needed tool left off is a step it could not do, even where the scene did not stop on it.
    for (const t of A.tools) {
      if (t.risky || cfg.tools[t.id] || trace.missed.has(t.id)) continue;
      extra.push({ t: "bad", text: `No ${t.label} tool: ${t.desc.charAt(0).toLowerCase()}${t.desc.slice(1)} was left undone`, cap: `${A.name} could not do everything`, fail: true, miss: true });
    }
    if (extra.length && S.length) S[S.length - 1] = { ...S[S.length - 1], events: [...S[S.length - 1].events, ...extra] };
    return S;
  } finally {
    trace = null;
  }
}

/**
 * Score of a run. Each mistake costs 15 points, and each job step it could not do (a missing tool) costs 25.
 * The pass mark is 80, so a run passes with at most one small mistake: a careless set-up never passes.
 */
export function careerScore(scenes: WorkScene[]) {
  const bads = scenes.flatMap((s) => s.events).filter((e): e is Extract<WorkEvent, { t: "bad" }> => e.t === "bad");
  const lost = bads.reduce((n, e) => n + (e.miss ? 25 : 15), 0);
  return { score: Math.max(0, 100 - lost), mistakes: bads.map((e) => e.text) };
}
