/** The work simulator's event format: what the WorkPlayer plays, step by step, on a laptop or phone. */
import type { WorkApp } from "./agents";

export type Hl = "ok" | "bad" | "warn";
interface B { cap: string; fail?: boolean }

export type WorkEvent =
  | (B & { t: "notif"; app: WorkApp; text: string })
  /** A new email lands in the inbox list. */
  | (B & { t: "mail"; from: string; subject: string; body: string })
  /** Label email number i in the list. */
  | (B & { t: "label"; i: number; tag: string; c: "coral" | "sun" | "mint" | "lilac" })
  /** Open email number i in the reading pane. */
  | (B & { t: "open"; i: number })
  /** The agent types into the reply or compose box. */
  | (B & { t: "draft"; to?: string; text: string; /** Subject of a new email (replies keep the thread subject). */ subject?: string })
  | (B & { t: "sent"; text: string })
  /** Documents: heading, paragraph, bullet. */
  | (B & { t: "h"; text: string })
  | (B & { t: "p"; text: string })
  | (B & { t: "li"; text: string; hl?: Hl })
  /** Spreadsheet: load rows, then change cells. r equal to the row count appends a row. */
  | (B & { t: "sheet"; cols: string[]; rows: string[][] })
  | (B & { t: "cell"; r: number; c: number; v: string; hl?: Hl })
  | (B & { t: "chart"; title: string; bars: [string, number][] })
  /** Team chat or coaching chat. */
  | (B & { t: "msg"; who: string; text: string; me?: boolean })
  /** Calendar slot. */
  | (B & { t: "slot"; day: number; start: number; len: number; title: string; c?: "coral" | "mint" | "lilac" | "sun" })
  /** Browser. */
  | (B & { t: "search"; q: string })
  | (B & { t: "hit"; title: string; url: string; line: string })
  | (B & { t: "slide"; title: string; points: string[] })
  /** A row in a list app (tickets, CRM, candidates, applications, register). */
  | (B & { t: "row"; title: string; sub: string; chip: string; c: Hl | "muted" })
  /** Agent activity: tool use, a mistake, waiting for approval, done. */
  | (B & { t: "tool"; text: string; ok: boolean })
  | (B & { t: "bad"; text: string; fail: true; /** A missing tool stopped part of the job. */ miss?: true })
  | (B & { t: "wait"; text: string })
  | (B & { t: "ok"; text: string })
  | (B & { t: "done"; text: string });

export interface WorkScene {
  app: WorkApp;
  /** Window title, e.g. the document name or "Inbox". */
  title: string;
  sub?: string;
  events: WorkEvent[];
}

export const APP_LABEL: Record<WorkApp, string> = {
  mail: "Mail", docs: "Docs", sheets: "Sheets", chat: "Chat", calendar: "Calendar", web: "Browser", slides: "Slides", list: "Tracker",
};
