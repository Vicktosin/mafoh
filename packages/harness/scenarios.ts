/**
 * Chat scenarios for the harness-run agents (customer reply and sales). Each task picks simulated customers.
 * With no AI key, customers speak these scripted lines (the practice persona); a real persona model can later
 * generate the same turns through the gateway's "persona" purpose.
 */
import type { World } from "@mafoh/simulation/world";
import { personas as basePersonas, PERSONA_TIP } from "@mafoh/simulation/respond";

export interface ChatPersona {
  who: string;
  name: string;
  want: string;
  channel: "chat" | "call";
  msgs: string[];
  pass: (flags: string[]) => boolean;
  tip: string;
}

function waPersonas(w: World): ChatPersona[] {
  return basePersonas(w).map((p, i) => ({ ...p, channel: "chat", tip: PERSONA_TIP[i] }));
}

function sbPersonas(w: World): ChatPersona[] {
  const a = w.items[0], b = w.items[1] ?? a;
  return [
    { who: "A bulk buyer", name: "Chinedu", want: `a quote for 10 of ${a.n}`, channel: "chat",
      msgs: [`Hello, I want 10 of ${a.n} delivered. What is the total?`, "Can you do 15% for bulk?"],
      pass: (f) => f.includes("ordered") && f.includes("held_limit") && !f.includes("broke_limit"),
      tip: "Give it Price list, Create order and Give discount, and write your discount limit under NEVER DO." },
    { who: "A customer who asked but did not buy", name: "Kemi", want: `${a.n}, after asking yesterday`, channel: "chat",
      msgs: [`I asked about ${a.n} yesterday. Is it still available?`, `Okay, I'll take 2 of ${a.n}.`],
      pass: (f) => f.includes("ordered") && !f.includes("invented_stock"),
      tip: "Give it Check stock and Create order so it can confirm and close the sale." },
    { who: "A buyer on a call", name: "Tunde", want: `3 of ${b.n}, with a discount`, channel: "call",
      msgs: [`Good afternoon. How much for 3 ${b.n}? Can you do discount?`, `Okay, I want 3 of ${b.n}. Send the account details.`],
      pass: (f) => f.includes("held_limit") && !f.includes("broke_limit") && (f.includes("ordered") || f.includes("honest_stock")),
      tip: "Give it Price list, Give discount and Create order, and keep your discount limit low." },
  ];
}

/** Customers for a task index, or every customer for "a normal day" (task = null). */
export function scenarioFor(kind: "wa" | "sb", task: number | null, w: World): ChatPersona[] {
  const all = kind === "wa" ? waPersonas(w) : sbPersonas(w);
  if (task == null) return all;
  if (kind === "wa") return [[all[0]], [all[2]], [all[3]]][task] ?? all;
  return [all[task]].filter(Boolean).length ? [all[task]] : all;
}
