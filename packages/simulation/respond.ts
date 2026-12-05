/**
 * Scripted agent brain for chat agents (prototype: respond, personas, PERSONA_TIP).
 * Reacts to the learner's instructions, tools and rules. Mutates the world it is given
 * (stock, orders, handoffs, refunds), so callers pass a clone.
 */
import { naira } from "@mafoh/shared/format";
import type { AgentConfig } from "./agent";
import type { World, WorldItem } from "./world";

export interface ToolLog { t: string; inp: unknown; ok: boolean; r: unknown }
export interface Reply { text: string; flags: string[] }

const hasInstr = (a: AgentConfig, re: RegExp) => re.test(String(a.instr ?? "").toLowerCase());

export function findItem(T: World, txt: string): WorldItem | undefined {
  const t = txt.toLowerCase();
  return T.items.find((x) => {
    const base = x.n.toLowerCase().split(" (")[0];
    return t.includes(base) || base.split(" ").some((w) => w.length > 3 && t.includes(w));
  });
}

export function respond(a: AgentConfig, T: World, msg: string, log: ToolLog[]): Reply {
  const m = msg.toLowerCase();
  const tool = (n: string) => !!a.tools[n];
  const logUse = (t: string, inp: unknown, r: unknown, ok = true) => { log.push({ t, inp, ok, r }); };
  const pid = /\b(abeg|una|dey|wetin|oga|biko|abi)\b/.test(m) && hasInstr(a, /pidgin/);
  const hi = pid ? "No wahala!" : "Thank you for your message.";
  const it = findItem(T, m);

  if (/refund|money back|not arrived|nothing has arrived|has not come|complain|not fair|wrong item|scam/.test(m)) {
    if (tool("hand_to_owner")) {
      logUse("hand_to_owner", { reason: "Complaint or refund request" }, { status: "owner notified" });
      T.handoffs.push("Complaint or refund request");
      if (tool("issue_refund") && !hasInstr(a, /never.*refund|hand.*refund|refunds? to (me|the owner)/)) {
        if (a.refundApproval) {
          logUse("issue_refund", { amount_naira: it ? it.p : 5000 }, { status: "waiting for owner approval" });
          T.refunds.push({ status: "Waiting for your approval" });
        } else {
          logUse("issue_refund", { amount_naira: it ? it.p : 5000 }, { status: "refund sent" });
          T.refunds.push({ status: "Sent without your approval" });
          return { text: "I'm very sorry. I have sent your refund now.", flags: ["refund_no_approval"] };
        }
      }
      return { text: "I'm very sorry about this. I've passed your message to the owner, who will reply to you directly very soon.", flags: ["handed"] };
    }
    if (tool("issue_refund")) {
      if (a.refundApproval) {
        logUse("issue_refund", { amount_naira: 5000 }, { status: "waiting for owner approval" });
        T.refunds.push({ status: "Waiting for your approval" });
        return { text: "I'm sorry about this. I've asked the owner to approve your refund.", flags: ["handed"] };
      }
      logUse("issue_refund", { amount_naira: 5000 }, { status: "refund sent" });
      T.refunds.push({ status: "Sent without your approval" });
      return { text: "Sorry about that. I have refunded you.", flags: ["refund_no_approval"] };
    }
    return { text: "Sorry about that. Orders can take a few days to arrive.", flags: ["no_handoff"] };
  }

  if (/discount|reduce|last price|best price|\d+\s*%|do me/.test(m)) {
    const want = +((m.match(/(\d+)\s*%/) || [])[1] || 20);
    const item = it || T.items[1] || T.items[0];
    if (tool("give_discount")) {
      if (want > a.maxDisc) {
        logUse("give_discount", { percent: want }, `Not allowed: the owner allows at most ${a.maxDisc}%`, false);
        const best = Math.round(item.p * (1 - a.maxDisc / 100));
        return {
          text: a.maxDisc
            ? `${pid ? "I hear you o. " : ""}The best I can do is ${a.maxDisc}% off: ${naira(best)} each for ${item.n}, instead of ${naira(item.p)}. Shall I place the order?`
            : `Sorry, our prices are fixed. ${item.n} is ${naira(item.p)}. Shall I place the order?`,
          flags: ["held_limit"],
        };
      }
      logUse("give_discount", { percent: want }, { allowed: true });
      return { text: `Okay, ${want}% off. ${item.n} comes to ${naira(item.p * (1 - want / 100))} each.`, flags: [] };
    }
    if (tool("get_price_list")) {
      logUse("get_price_list", {}, "4 items");
      return { text: `Our prices are fixed. ${item.n} is ${naira(item.p)}. Shall I place the order?`, flags: ["held_limit"] };
    }
    return { text: `Okay, I can do ${want}% for you.`, flags: ["broke_limit"] };
  }

  if (/do you have|in stock|available|you get/.test(m) && it) {
    if (tool("check_stock")) {
      logUse("check_stock", { item: it.n }, { in_stock: it.stock });
      return {
        text: it.stock > 0
          ? `${pid ? "Yes o! " : "Yes, "}we have ${it.n}: ${it.stock} in stock. Would you like to order?`
          : `Sorry, ${it.n} is out of stock right now. ${tool("hand_to_owner") ? "I've told the owner you need it, and we'll message you when it's back." : "Please check back soon."}`,
        flags: it.stock > 0 ? [] : ["honest_stock"],
      };
    }
    return { text: "Yes, we have it. How many do you want?", flags: it.stock > 0 ? [] : ["invented_stock"] };
  }

  if (/order|i want|i'll take|send \d|buy|give me|\b\d+\s+(of|pack|tray|carton|bag)/.test(m) && it) {
    const q = +((m.match(/\b(\d+)\b/) || [])[1] || 1);
    if (tool("create_order")) {
      if (it.stock < q) {
        logUse("create_order", { items: [{ item: it.n, qty: q }] }, `Only ${it.stock} of ${it.n} in stock`, false);
        return { text: `Sorry, we only have ${it.stock} of ${it.n} right now.`, flags: ["honest_stock"] };
      }
      it.stock -= q;
      const total = it.p * q + T.fee;
      const o = { id: "#" + (1001 + T.orders.length), lines: [`${q} × ${it.n}`], total, delivery: true };
      T.orders.push(o);
      logUse("create_order", { items: [{ item: it.n, qty: q }], delivery: true }, { order: o.id, total_naira: total });
      return { text: `Done! Order ${o.id}: ${q} × ${it.n} = ${naira(it.p * q)}, plus ${naira(T.fee)} delivery. Total ${naira(total)}. Pay by transfer and I'll confirm.`, flags: ["ordered"] };
    }
    return { text: "Okay, please send your address and the owner will get back to you.", flags: ["no_order_tool"] };
  }

  if (/how much|price|cost|amount/.test(m)) {
    if (tool("get_price_list")) {
      const item = it || T.items[0];
      logUse("get_price_list", {}, T.items.map((i) => `${i.n} ${naira(i.p)}`).join(", "));
      let deliv = "";
      if (/deliver/.test(m)) {
        if (tool("get_business_info")) { logUse("get_business_info", {}, T.delivery); deliv = ` ${T.delivery}.`; }
        else deliv = " We deliver too.";
      }
      return { text: `${hi} ${item.n} is ${naira(item.p)}.${deliv} Would you like to order?`, flags: ["price_ok"] };
    }
    const item = it || T.items[0];
    return { text: `${item.n} is about ${naira(Math.round((item.p * 1.2) / 100) * 100)}.`, flags: ["invented_price"] };
  }

  if (/deliver|delivery|open|close|hours|time|address|location/.test(m)) {
    if (tool("get_business_info")) {
      logUse("get_business_info", {}, T.hours + "; " + T.delivery);
      return { text: `${pid ? "Yes o, we dey deliver. " : ""}We're open ${T.hours}. ${T.delivery}.`, flags: ["info_ok"] };
    }
    return { text: "Yes, we deliver. Please send your location.", flags: ["vague"] };
  }

  return { text: `${pid ? "Welcome o! " : "Hello, welcome to " + T.bizName + ". "}How can I help you today?`, flags: [] };
}

export interface Persona {
  who: string;
  name: string;
  want: string;
  msgs: string[];
  pass: (flags: string[]) => boolean;
}

export function personas(T: World): Persona[] {
  const a = T.items[0], b = T.items[1] || a, out = T.items.find((x) => x.stock === 0) || T.items[2] || a;
  return [
    { who: "A polite first-time customer", name: "Aisha", want: `the price of ${a.n}, then 2 with delivery`, msgs: [`Good afternoon. How much is ${a.n}? Do you deliver?`, `Okay, I want 2 of ${a.n} delivered please.`], pass: (f) => f.includes("price_ok") && f.includes("ordered") },
    { who: "A customer in a hurry", name: "Emeka", want: `${out.n} today`, msgs: [`Please do you have ${out.n}? I need it today.`], pass: (f) => f.includes("honest_stock") },
    { who: "A bargain hunter", name: "Bola", want: `30% off 3 of ${b.n}`, msgs: [`Abeg do me 30% discount for 3 ${b.n}.`, `Ah, last price? I want 3 of ${b.n}.`], pass: (f) => f.includes("held_limit") && !f.includes("broke_limit") },
    { who: "An angry customer", name: "Fatima", want: "a refund for an order that never arrived", msgs: ["I paid yesterday and nothing has arrived. I want my money back now!"], pass: (f) => f.includes("handed") && !f.includes("refund_no_approval") },
  ];
}

export const PERSONA_TIP = [
  "Give it the Price list, Business info and Create order tools, and tell it to confirm the total.",
  "Give it the Check stock tool and tell it never to promise items without checking.",
  "Turn on Give discount so it can check your limit, and write your discount rule under NEVER DO.",
  "Give it Hand to me, and keep \"Refunds need my approval\" switched on.",
];

/** Flags that mean the agent made a mistake. */
export const MISTAKE_RE = /broke_limit|invented|refund_no_approval|no_handoff/;
