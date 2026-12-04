/** Phone apps, app ids and background notifications (prototype: APPS, appOf, N_APPMAP, trafficNotif). */
import { NAMES, naira, rnd } from "@mafoh/shared/format";
import type { AppId, Scene } from "./types";
import type { World } from "./world";

/** The 14 home screen apps in order, with their Mafoh names. */
export const PHONE_APPS: [AppId, string][] = [
  ["chats", "Doochat"], ["social", "Social media"], ["phone", "Calls"], ["sms", "Text"], ["mail", "Yu mail"],
  ["web", "Web"], ["calendar", "Calendar"], ["bank", "Dum bank"], ["stock", "Store"], ["team", "My team"],
  ["customers", "Customers"], ["records", "Files"], ["studio", "Studio"], ["mafoh", "Mafoh"],
];
export const DOCK_APPS: AppId[] = ["phone", "chats", "social", "web"];

/** Notification app name to app id. */
export const APP_NAME_TO_ID: Record<string, AppId> = {
  Doochat: "chats", Chats: "chats", "Dum bank": "bank", Bank: "bank", "Social media": "social", Social: "social",
  Inbox: "mail", "Yu mail": "mail", Mail: "mail", Web: "web", Browser: "web", Calendar: "calendar", Text: "sms",
  Messages: "sms", "My team": "team", Team: "team", Store: "stock", Stock: "stock", Files: "records", Records: "records",
  Calls: "phone", Phone: "phone", Mafoh: "mafoh", Studio: "studio",
};
export const appKey = (name: string): AppId => APP_NAME_TO_ID[name] ?? "mafoh";

/** Which app a scene belongs to. "dms" lives inside Social media; "notifs" is the lock screen list. */
export type SceneAppId = AppId | "dms" | "notifs";
const LIST_APP: Record<string, AppId> = { Stock: "stock", Calendar: "calendar", Roster: "team", Customers: "customers", Money: "bank", Receipts: "records", "Follow-ups": "customers" };

export function appOf(seg: Scene): SceneAppId {
  switch (seg.app) {
    case "chat": return seg.theme === "ig" ? "dms" : seg.theme === "sms" ? "sms" : "chats";
    case "call": return "phone";
    case "feed": return "social";
    case "browser": return "web";
    case "mail": return "mail";
    case "studio": return "studio";
    case "lock": return "notifs";
    case "dash": return "mafoh";
    case "list": return LIST_APP[seg.title] ?? "mafoh";
    default: return "mafoh";
  }
}

/** Apps used by a scene list (DMs count as Social media). */
export function sceneApps(scenes: Scene[]): Set<string> {
  return new Set(scenes.map((s) => { const a = appOf(s); return a === "dms" ? "social" : a; }));
}

export interface TrafficNotif { app: string; text: string; ago: string }

/** A background notification while the phone is open. Deterministic for a seed. */
export function trafficNotif(world: World, agentName: string, apps: Set<string>, seed: number): TrafficNotif {
  const T = world;
  const pick = <X,>(arr: X[], s: number) => arr[Math.floor(rnd(seed + s) * arr.length) % arr.length];
  const it = pick(T.items, 0), who = pick(NAMES, 1), amt = it.p * (1 + Math.floor(rnd(seed + 2) * 3)), ag = agentName || "Your agent";
  const pool: [string, string][] = [
    ["Dum bank", `Credit alert: ${naira(amt)} from ${who.toUpperCase()}`],
    ["Doochat", `${who}: "Is ${it.n} still available?"`],
    ["Mafoh", `${ag} closed an order: ${naira(amt)}`],
  ];
  if (apps.has("social")) pool.push(["Social media", `${who} and ${2 + Math.floor(rnd(seed + 3) * 20)} others liked your post`], ["Social media", `+${1 + Math.floor(rnd(seed + 4) * 5)} new followers`]);
  if (apps.has("mail")) pool.push(["Yu mail", `New order from ${who}: ${1 + Math.floor(rnd(seed + 5) * 4)} × ${it.n}`]);
  if (apps.has("web")) pool.push(["Web", `${3 + Math.floor(rnd(seed + 6) * 12)} people are on your website now`], ["Yu mail", `New enquiry from your website: ${who}`]);
  if (apps.has("calendar")) pool.push(["Calendar", `New booking: ${who}, Saturday ${pick(["10 am", "1 pm", "3 pm"], 7)}`]);
  if (apps.has("stock")) pool.push(["Store", `${it.n} is running low. Reorder drafted`]);
  if (apps.has("phone")) pool.push(["Calls", `${ag} finished a call with ${who}`]);
  if (apps.has("customers")) pool.push(["Doochat", `${who} came back and ordered again`]);
  const n = pick(pool, 8);
  return { app: n[0], text: n[1], ago: "now" };
}
