/**
 * The prompt rubric (curriculum B2, scored generously per phase 2 part 3):
 *  - task: the prompt asks for anything at all
 *  - context: any product, price, customer or business detail appears
 *  - format or tone: short, friendly, polite, list, simple... or any length
 *  - example: used where the mission asks for one
 *  - private data: account numbers or full phone numbers (strict, but only lowers the stars, never fails)
 */
import { hasAny, mentionsProduct, normalise, words } from "./match";

export interface RubricInput { prompt: string; products: string[]; bizName: string; customers?: string[]; needExample?: boolean }
export interface RubricResult {
  task: boolean; context: boolean; format: boolean; example: boolean | null; privateData: string | null;
  points: number; max: number; tier: "weak" | "okay" | "strong"; product: string | null;
}

const REQUEST = ["write", "reply", "tell", "make", "give", "create", "draft", "send", "help", "please", "can", "could", "need", "want", "explain", "list", "say", "post", "caption", "message", "price", "how", "what", "quote", "answer", "describe", "suggest", "generate", "prepare", "do"];
const CONTEXT = ["price", "cost", "naira", "delivery", "deliver", "stock", "order", "customer", "shop", "store", "business", "product", "pack", "bottle", "carton", "tray", "size", "colour", "color", "today", "available", "discount", "offer", "hours", "open"];
const FORMAT = ["short", "brief", "friendly", "polite", "kind", "warm", "list", "simple", "formal", "casual", "pidgin", "sentence", "sentences", "line", "lines", "words", "bullet", "points", "professional", "happy", "clear", "plain", "respectful", "nicely", "tone", "style", "emoji", "paragraph", "quick", "detailed", "long"];
const EXAMPLE = ["example", "like this", "such as", "similar to", "same style", "this style", "e g", "eg", "for instance", "sample", "like my", "in my voice", "my voice"];

/** Account numbers (10 digits) and full Nigerian phone numbers. */
export function findPrivateData(text: string): string | null {
  const t = String(text ?? "");
  if (/\b\d{10}\b/.test(t.replace(/[\s-]/g, " ")) && /account|acct|acc no|bank|transfer|\b\d{10}\b/i.test(t)) return /account|acct|bank/i.test(t) ? "an account number" : "a 10-digit number";
  if (/(?:\+?234|\b0)[789][01]\d[\s-]?\d{3}[\s-]?\d{4}\b/.test(t)) return "a full phone number";
  return null;
}

export function scorePrompt(i: RubricInput): RubricResult {
  const ws = words(i.prompt);
  const norm = normalise(i.prompt);
  const product = mentionsProduct(i.prompt, i.products);
  const task = ws.length >= 2 || hasAny(ws, REQUEST);
  const context = !!product || /\d/.test(norm) || norm.includes("₦") || hasAny(ws, CONTEXT) || (!!i.bizName && hasAny(ws, normalise(i.bizName).split(" ").filter((x) => x.length >= 4))) || (i.customers ?? []).some((c) => hasAny(ws, [c]));
  const format = hasAny(ws, FORMAT) || /\b\d+\s*(word|words|line|lines|sentence|sentences|point|points)\b/.test(norm) || /\bin (one|two|three|1|2|3)\b/.test(norm);
  const example = i.needExample ? hasAny(ws, EXAMPLE) || /["“].{8,}["”]/.test(i.prompt) || i.prompt.split("\n").filter((l) => l.trim()).length >= 3 : null;
  const privateData = findPrivateData(i.prompt);
  const parts = [task, context, format, ...(example === null ? [] : [example])];
  const points = parts.filter(Boolean).length;
  const max = parts.length;
  // Generous: half or more of the rubric earns the okay reply, all but one earns the strong reply ("round up").
  const tier = points >= max - 1 && points >= 2 ? (points >= 3 ? "strong" : "okay") : points >= 2 ? "okay" : "weak";
  return { task, context, format, example, privateData, points, max, tier, product };
}
