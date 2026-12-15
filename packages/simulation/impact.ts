/**
 * Impact model (spec 8.5; prototype: impactData, sceneFails, impactScene, impactPlayScene).
 * Deterministic for a given seed, so results never change on replay.
 */
import type { AgentKind } from "@mafoh/agents/catalogue";
import { naira, rnd } from "@mafoh/shared/format";
import type { AgentConfig } from "./agent";
import { worldMoney } from "./generic";
import { sceneFor } from "./scenes";
import type { Scene, SceneList } from "./types";
import type { World } from "./world";

export type Stat = [string, number, string];
export interface ImpactNotif { day: number; app: string; text: string }
export interface ImpactData { notifs: ImpactNotif[]; stats: Stat[]; chart: number[] }

/** Share of steps without mistakes, as a quality factor (minimum 0.15). */
export function sceneFails(sc: Scene[]) {
  let f = 0, n = 0;
  sc.forEach((sg) => sg.events.forEach((e) => { if (e.cap) n++; if (e.fail) f++; }));
  return { f, n, q: n ? Math.max(0.15, 1 - (f * 1.6) / n) : 1 };
}

export function impactData(k: AgentKind, a: AgentConfig, q: number, w: World, seed = 0): ImpactData {
  const it = w.items[0], M = worldMoney(w), v = w.volume;
  const r = (x: number) => Math.max(0, Math.round(x * q));
  const d: ImpactData = { notifs: [], stats: [], chart: [3, 4, 4, 5, 6, 7, 8].map((x, i) => Math.max(1, Math.round(x * q * (1 + rnd(seed + i + 31) * 0.3)))) };
  const N = (day: number, app: string, text: string) => d.notifs.push({ day, app, text });
  if (k === "wa") {
    N(1, "Doochat", `${r(v * 0.6)} customers answered while you slept`); N(1, "Dum bank", `Credit alert: ${naira(it.p * 2 + w.fee)} for order #1004`); N(2, "Mafoh", "A complaint was handed to you with a summary"); N(3, "Doochat", `${r(v * 1.4)} chats answered today, no one waited`); N(5, "Dum bank", `Credit alert: ${naira(M.avg * 3)} from 3 orders`); N(7, "Mafoh", `This week: ${r(v * 5)} chats answered, ${r(v * 0.9)} orders`);
    d.stats = [["Chats answered", r(v * 5), ""], ["Orders", r(v * 0.9), ""], ["Sales", r(v * 0.9 * M.avg), "₦"], ["Hours back", r((v * 0.5 * 2.5 * 6) / 60), "hrs"]];
  }
  if (k === "sb") {
    N(1, "Dum bank", `Credit alert: ${naira(it.p * 2 + w.fee)} from Aisha`); N(2, "Calls", `Call with Chinedu: bulk order closed, ${naira((w.items[1] || it).p * 3)}`); N(3, "Mafoh", "A buyer asked for 30% off. Your limit held and the sale still closed"); N(5, "Dum bank", `Credit alert: ${naira(M.avg * 5)} from 5 orders`); N(7, "Mafoh", `This week: ${r(v * 1.1)} orders closed`);
    d.stats = [["Orders closed", r(v * 1.1), ""], ["Sales", r(v * 1.1 * M.avg), "₦"], ["Calls made", r(6), ""], ["Discount kept within limit", a.tools.give_discount ? 100 : r(40), "%"]];
  }
  if (k === "cs") {
    N(1, "Social media", `Your post reached ${r(980).toLocaleString("en-NG")} people`); N(2, "Social media", `+${r(64)} new followers`); N(3, "Social media", `${r(9)} new DMs from your posts`); N(4, "Dum bank", `Credit alert: ${naira(it.p * 2)} from a DM order`); N(6, "Social media", `Your offer post is your best this month: ${r(412)} likes`); N(7, "Mafoh", `This week: ${r(5)} posts, ${r(3100).toLocaleString("en-NG")} reached`);
    d.stats = [["People reached", r(3100), ""], ["New followers", r(240), "+"], ["DMs from posts", r(21), ""], ["Sales from social", r(6 * M.avg), "₦"]];
  }
  if (k === "ads") {
    N(1, "Ads Manager", `Your ad is live: ${naira(5000)} a day`); N(2, "Doochat", `${r(14)} WhatsApp messages from your Instagram ad`); N(3, "Ads Manager", `Paused the ad costing ${naira(780)} a message. Its money moved to the offer ad`); N(4, "Dum bank", `Credit alert: ${naira(it.p * 2)} from an ad order`); N(5, "Web", `${r(120)} visits from your Google search ad`); N(7, "Mafoh", `This week: ${naira(35000)} spent, ${r(47)} messages, ${r(9)} orders`);
    d.stats = [["Messages from ads", r(47), ""], ["Orders from ads", r(9), ""], ["Sales from ads", r(9 * M.avg), "₦"], ["Ad spend", 35000, "₦"]];
    d.chart = [0, 6, 9, 8, 11, 12, 10].map((x) => r(x));
  }
  if (k === "web") {
    N(1, "Mafoh", "Your website is live"); N(2, "Yu mail", "New enquiry from your website: \"Is delivery available today?\""); N(3, "Web", `${r(48)} people visited your website today`); N(4, "Doochat", "Halima tapped Order on WhatsApp from your website"); N(5, "Yu mail", `${r(6)} new enquiries this week`); N(7, "Mafoh", `This week: ${r(340)} visitors, ${r(15)} enquiries`);
    d.stats = [["Website visitors", r(340), ""], ["Enquiries", r(15), ""], ["Orders from the site", r(5), ""], ["Found on Google", r(62), ""]];
    d.chart = [0, 12, 30, 41, 48, 55, 62].map((x) => r(x));
  }
  if (k === "follow") {
    N(1, "Doochat", "Ngozi ordered again after 6 weeks"); N(2, "Social media", "Segun replied to your DM: \"Coming tomorrow\""); N(3, "Mafoh", "New 5-star review from Dayo"); N(5, "Dum bank", `Credit alert: ${naira(M.avg * 2)} from a returning customer`); N(7, "Mafoh", `This week: ${r(5)} customers came back`);
    d.stats = [["Customers back", r(5), ""], ["New reviews", r(5), ""], ["Sales from follow-ups", r(M.avg * 5), "₦"], ["Follow-ups sent", r(12), ""]];
  }
  if (k === "fin") {
    N(1, "Dum bank", `Credit alert: ${naira(M.owed)} from YUSUF A.`); N(2, "Yu mail", "Invoice INV-031 was opened by Chinedu"); N(4, "Dum bank", `Credit alert: ${naira(M.owed * 1.4)} from KEMI O.`); N(7, "Mafoh", `Weekly report: profit ${naira(M.avg * v * 0.34)}`);
    d.stats = [["Debts collected", r(M.owed * 2.4), "₦"], ["Invoices sent", r(4), ""], ["Profit this week", r(M.avg * v * 0.34), "₦"], ["Bookkeeping hours saved", r(5), "hrs"]];
  }
  if (k === "book") {
    N(1, "Calendar", `${r(3)} new bookings from WhatsApp`); N(2, "Text", "Aisha confirmed her appointment: \"1\""); N(3, "Dum bank", `Deposit received: ${naira(5000)}`); N(5, "Calendar", "Saturday is fully booked"); N(7, "Mafoh", `This week: ${r(14)} bookings, ${r(2)} no-shows avoided`);
    d.stats = [["Bookings", r(14), ""], ["No-shows avoided", r(2), ""], ["Deposits", r(20000), "₦"], ["Empty slots filled", r(6), ""]];
  }
  if (k === "staff") {
    N(1, "My team", "Next week's roster is ready for you to approve"); N(2, "Doochat", "Bola got an answer from your staff guide"); N(4, "My team", "Halima called in sick. The shift was covered"); N(7, "Mafoh", "Every day was fully staffed");
    d.stats = [["Days fully staffed", r(7), "/7"], ["Staff questions answered", r(9), ""], ["Admin hours saved", r(4), "hrs"], ["Late sign-ins spotted", r(2), ""]];
  }
  if (k === "ops") {
    N(1, "Store", `Low stock: ${(w.items[1] || it).n}`); N(1, "Mafoh", "Supplier order drafted. Waiting for your approval"); N(3, "Store", "Reorder delivered. Back in stock"); N(7, "Mafoh", "No stock-outs this week");
    d.stats = [["Stock-outs", a.tools.read_stock && a.tools.alert_owner ? 0 : 2, ""], ["Reorders drafted", r(2), ""], ["Summaries sent", r(7), ""], ["Sales saved", r(M.avg * 4), "₦"]];
  }
  if (k === "comply") {
    N(1, "Files", `${r(9)} receipts made`); N(2, "Mafoh", "Business name renewal due in 3 weeks"); N(5, "Files", "Supplier invoices filed"); N(7, "Mafoh", "No deadlines missed");
    d.stats = [["Documents handled", r(27), ""], ["Deadlines flagged", r(2), ""], ["Deadlines missed", 0, ""], ["Hours saved", r(3), "hrs"]];
  }
  if (k === "advisor") {
    N(1, "Mafoh", `${it.n} is your best seller: 38% of sales`); N(3, "Mafoh", "Small orders lose money on delivery"); N(5, "Mafoh", "Your minimum-order test worked"); N(7, "Mafoh", "3 findings and 1 test for next week");
    d.stats = [["Insights", r(7), ""], ["Money leak fixed", r(12000), "₦/wk"], ["Profit change", r(9), "+%"], ["Tests run", 1, ""]];
  }
  if (k === "create") {
    N(1, "Social media", `Your flyer got ${r(214)} likes`); N(2, "Social media", `${r(11)} new DMs: "Is the offer still on?"`); N(3, "Social media", `Your video has ${r(3400).toLocaleString("en-NG")} views`); N(4, "Doochat", "A customer asked for your PDF catalogue. Sent"); N(5, "Dum bank", `Credit alert: ${naira(it.p * 3)} from a DM order`); N(7, "Mafoh", `This week: ${r(9)} designs and videos, ${r(4800).toLocaleString("en-NG")} people reached`);
    d.stats = [["People reached", r(4800), ""], ["Likes", r(620), ""], ["DMs from posts", r(27), ""], ["Video views", r(3400), ""]];
  }
  if (k === "cs") {
    d.notifs.unshift({ day: 1, app: "Social media", text: `Your post got ${r(200)} likes` });
    d.notifs.push({ day: 2, app: "Social media", text: `${r(14)} people sent you a DM about your post` });
  }
  return d;
}

export function fmtStat(st: Stat): string {
  const [, v, u] = st;
  if (u === "₦") return naira(v);
  if (u === "hrs") return v + " hrs";
  if (u === "%") return v + "%";
  if (u === "+") return "+" + v;
  if (u === "+%") return "+" + v + "%";
  if (u === "₦/wk") return naira(v) + "/wk";
  if (u === "/7") return v + " of 7";
  return Number(v).toLocaleString("en-NG");
}

/** The two results scenes: a week of notifications on the lock screen, then the Mafoh dashboard. */
/** `qualities` (0..1 per agent) comes from the run score (scope correction item 6); otherwise from the scripted scenes. */
export function impactScene(kinds: AgentKind[], agents: AgentConfig[], w: World, seed = 0, qualities?: number[]): Scene[] {
  const notifs: ImpactNotif[] = [], stats: Stat[] = [], charts: number[][] = [];
  kinds.forEach((k, i) => {
    const a = agents[i];
    const q = qualities?.[i] != null ? Math.max(0.15, Math.min(1, qualities[i])) : sceneFails(sceneFor(k, a, w)).q;
    const d = impactData(k, a, q, w, seed + i * 101);
    notifs.push(...d.notifs);
    stats.push(...d.stats.slice(0, kinds.length > 2 ? 2 : 4));
    charts.push(d.chart);
  });
  notifs.sort((x, y) => x.day - y.day);
  const chart = [0, 1, 2, 3, 4, 5, 6].map((i) => charts.reduce((s, c) => s + (c[i] || 0), 0));
  const lock: Scene = { app: "lock", title: "One week later", events: notifs.map((n) => ({ t: "notif2", ...n, cap: `Day ${n.day}: ${n.text}` })) };
  const dash: Scene = {
    app: "dash", title: "This week", stats, chart,
    events: [...stats.map((st, i) => ({ t: "stat" as const, i, cap: `${st[0]}: ${fmtStat(st)}` })), { t: "chart", cap: "Your week, day by day" }],
  };
  return [lock, dash];
}

/** Results playback: impact scenes play; the agents' work scenes stay explorable. */
export function impactPlayScene(kinds: AgentKind[], agents: AgentConfig[], w: World, seed = 0, opts: { qualities?: number[]; work?: Scene[] } = {}): SceneList {
  const imp = impactScene(kinds, agents, w, seed, opts.qualities);
  const work: Scene[] = opts.work ? [...opts.work] : [];
  if (!opts.work) kinds.forEach((k, i) => work.push(...sceneFor(k, agents[i], w)));
  const sc: SceneList = [...imp, ...work];
  sc.playN = imp.length;
  return sc;
}
