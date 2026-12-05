/**
 * Reading business files (spec 9). Spreadsheets and CSV are read in code at launch; photos and PDFs are stored and
 * read when an AI reader is switched on (LATER.md). Pure functions, unit tested.
 */

export type Row = string[];

/** CSV with quotes, commas or semicolons. */
export function parseCsv(text: string): Row[] {
  const src = text.replace(/^﻿/, "");
  const delim = (src.split("\n")[0].match(/;/g)?.length ?? 0) > (src.split("\n")[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: Row[] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell.trim()); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell.trim()); cell = "";
      if (row.some((x) => x !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell.trim());
  if (row.some((x) => x !== "")) rows.push(row);
  return rows;
}

export const money = (s: string): number | null => {
  const m = String(s ?? "").replace(/[₦,\s]|ngn|naira/gi, "").match(/^\d+(\.\d+)?$/);
  return m ? Math.round(+m[0]) : null;
};

const findCol = (head: string[], re: RegExp) => head.findIndex((h) => re.test(h.toLowerCase()));

export interface ItemRow { n: string; p: number; stock?: number }

/** Price list: finds name, price and (optional) stock columns by header; else first text column and first number column. */
export function extractItems(rows: Row[]): ItemRow[] {
  if (!rows.length) return [];
  const head = rows[0].map((h) => String(h ?? ""));
  let ni = findCol(head, /item|product|name|description|goods/);
  let pi = findCol(head, /price|amount|cost|naira|₦|rate|selling/);
  const si = findCol(head, /stock|qty|quantity|in hand|available|units/);
  const hasHeader = ni > -1 || pi > -1;
  const body = hasHeader ? rows.slice(1) : rows;
  if (ni < 0) ni = (body[0] ?? []).findIndex((c) => money(c) == null && String(c).trim() !== "");
  if (pi < 0) pi = (body[0] ?? []).findIndex((c, i) => i !== ni && money(c) != null);
  if (ni < 0 || pi < 0) return [];
  const out: ItemRow[] = [];
  for (const r of body) {
    const n = String(r[ni] ?? "").trim(), p = money(String(r[pi] ?? ""));
    if (!n || p == null || p <= 0) continue;
    const st = si > -1 ? money(String(r[si] ?? "")) : null;
    out.push({ n: n.slice(0, 80), p, ...(st != null ? { stock: st } : {}) });
  }
  return out.slice(0, 200);
}

/** Lines like "Rice (5kg) - 12000" typed or pasted by the owner. */
export function extractItemsFromText(text: string): ItemRow[] {
  return text.split("\n").map((l) => {
    const m = l.match(/^(.*?)[\s\-:–]+₦?\s*([\d,]+)\s*$/);
    return m && m[1].trim() ? { n: m[1].trim().slice(0, 80), p: +m[2].replace(/,/g, "") } : null;
  }).filter((x): x is ItemRow => !!x && x.p > 0);
}

/** Rows that look like data (for customers, sales, staff, receipts): count of non-empty rows after the header. */
export function countRecords(rows: Row[]): number {
  return Math.max(0, rows.length - 1);
}
