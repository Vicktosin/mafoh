/**
 * Generous text matching for beginner missions (phase 2, part 3): lower-case, punctuation ignored, small spelling
 * mistakes allowed, common Pidgin and informal words understood, any word order.
 */

const PIDGIN: Record<string, string> = {
  abeg: "please", pls: "please", plz: "please", pliz: "please", biko: "please", wetin: "what", una: "you", dey: "is",
  wan: "want", oga: "customer", madam: "customer", sef: "", o: "", na: "is", wit: "with", d: "the", da: "the",
  ur: "your", u: "you", r: "are", cus: "because", coz: "because", tnx: "thanks", thx: "thanks", msg: "message",
  amt: "amount", qty: "quantity", pcs: "pieces", nd: "and", n: "and", 4: "for", 2: "to", reply: "reply", respond: "reply",
  answer: "reply", rep: "reply", kindly: "please", nice: "friendly", sweet: "friendly", cool: "friendly",
};

export function normalise(s: string): string {
  return String(s ?? "").toLowerCase().replace(/[’']/g, "").replace(/[^\p{L}\p{N}₦\s]/gu, " ").replace(/\s+/g, " ").trim();
}

export function words(s: string): string[] {
  return normalise(s).split(" ").filter(Boolean).map((w) => (w in PIDGIN ? PIDGIN[w] : w)).filter(Boolean);
}

/** Edit distance with an early exit (small strings only). */
export function distance(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let cur = [i], best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev.splice(0, prev.length, ...cur);
    cur = [];
  }
  return prev[b.length];
}

/** Allowed typos: none for very short words, 1 from 4 letters, 2 from 8 letters. */
const allowed = (w: string) => (w.length >= 8 ? 2 : w.length >= 4 ? 1 : 0);

/** True if `word` appears in `text`, allowing small spelling mistakes. */
export function hasWord(text: string | string[], word: string): boolean {
  const ws = Array.isArray(text) ? text : words(text);
  const target = normalise(word);
  if (!target) return false;
  if (target.includes(" ")) return normalise(ws.join(" ")).includes(target) || target.split(" ").every((t) => hasWord(ws, t));
  return ws.some((w) => w === target || (w.length >= 3 && distance(w, target, allowed(target)) <= allowed(target)) || (target.length >= 5 && w.startsWith(target.slice(0, -1))));
}

export const hasAny = (text: string | string[], list: string[]) => list.some((w) => hasWord(text, w));

/** True if any meaningful word of a product name (4+ letters) is in the text, allowing typos. */
export function mentionsProduct(text: string, productNames: string[]): string | null {
  const ws = words(text);
  for (const p of productNames) {
    const parts = normalise(p.split(" (")[0]).split(" ").filter((x) => x.length >= 4);
    if (parts.some((part) => hasWord(ws, part))) return p;
  }
  return null;
}
