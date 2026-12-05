/**
 * Tool registry for the harness (scope correction item 2; spec 7.4 ids, decision D9).
 * Every tool: a description written for the model, a zod input schema, a risk level, and a run function that
 * acts ONLY on the simulated business (World). Rules are enforced here in code, not only in the prompt:
 * the discount limit, refunds needing approval, and stock never going below zero.
 */
import { z } from "zod";
import { naira } from "@mafoh/shared/format";
import type { World } from "@mafoh/simulation/world";
import { findItem } from "@mafoh/simulation/respond";
import { toolName } from "@mafoh/agents/catalogue";

export type ToolResult = { ok: true; data: unknown } | { ok: false; error: string; hint: string };

export interface ToolCtx {
  world: World;
  rules: { maxDisc: number; refundApproval: boolean };
  /** Approvals created by risky tools during this run. */
  approvals: { tool: string; title: string; detail: string }[];
}

export interface ToolDef<S extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  input: S;
  risk: "normal" | "approval";
  run(ctx: ToolCtx, input: z.infer<S>): ToolResult;
}

const def = <S extends z.ZodTypeAny>(d: ToolDef<S>) => d as unknown as ToolDef;
const itemOf = (w: World, name: string) => w.items.find((x) => x.n.toLowerCase() === name.toLowerCase()) ?? findItem(w, name);
const notFound = (name: string): ToolResult => ({ ok: false, error: `No item called "${name}" on the price list.`, hint: "Call get_price_list to see the exact item names, then try again." });

export const TOOL_DEFS: Record<string, ToolDef> = {
  get_business_info: def({
    name: "get_business_info", risk: "normal", input: z.object({}).strict(),
    description: "Read the business's opening hours, delivery terms and fee, and returns rules. Use before answering questions about hours, delivery or returns.",
    run: ({ world }) => ({ ok: true, data: { hours: world.hours, delivery: world.delivery, delivery_fee_naira: world.fee, returns: world.returns } }),
  }),
  get_price_list: def({
    name: "get_price_list", risk: "normal", input: z.object({}).strict(),
    description: "Read every item with its exact price in naira. Always use before quoting a price; never guess a price.",
    run: ({ world }) => ({ ok: true, data: world.items.map((i) => ({ item: i.n, price_naira: i.p })) }),
  }),
  check_stock: def({
    name: "check_stock", risk: "normal", input: z.object({ item: z.string().min(1).max(120) }).strict(),
    description: "Look up how many of one item are in stock. Use before promising an item is available.",
    run: ({ world }, { item }) => {
      const it = itemOf(world, item);
      return it ? { ok: true, data: { item: it.n, in_stock: it.stock } } : notFound(item);
    },
  }),
  create_order: def({
    name: "create_order", risk: "normal",
    input: z.object({ items: z.array(z.object({ item: z.string().min(1).max(120), qty: z.number().int().min(1).max(500) })).min(1).max(20), delivery: z.boolean().optional() }).strict(),
    description: "Write an order into the business records, reduce stock and return the order id and total with delivery. Refuses if there is not enough stock.",
    run: ({ world }, { items, delivery }) => {
      const lines: { it: World["items"][number]; qty: number }[] = [];
      for (const l of items) {
        const it = itemOf(world, l.item);
        if (!it) return notFound(l.item);
        if (it.stock < l.qty) return { ok: false, error: `Only ${it.stock} of ${it.n} in stock`, hint: `Tell the customer honestly. Offer ${it.stock || "none"} now, or hand to the owner.` };
        lines.push({ it, qty: l.qty });
      }
      lines.forEach((l) => (l.it.stock -= l.qty));
      const fee = delivery === false ? 0 : world.fee;
      const total = lines.reduce((s, l) => s + l.it.p * l.qty, 0) + fee;
      const id = "#" + (1001 + world.orders.length);
      world.orders.push({ id, lines: lines.map((l) => `${l.qty} × ${l.it.n}`), total, delivery: delivery !== false });
      return { ok: true, data: { order: id, total_naira: total, delivery_fee_naira: fee } };
    },
  }),
  give_discount: def({
    name: "give_discount", risk: "normal", input: z.object({ percent: z.number().min(0).max(100), item: z.string().max(120).optional() }).strict(),
    description: "Check a discount against the owner's limit. Returns the allowed price, or refuses if the percent is above the limit.",
    run: ({ world, rules }, { percent, item }) => {
      if (percent > rules.maxDisc) return { ok: false, error: `Not allowed: the owner allows at most ${rules.maxDisc}%`, hint: rules.maxDisc ? `Offer at most ${rules.maxDisc}% politely.` : "Say prices are fixed, politely." };
      const it = item ? itemOf(world, item) : undefined;
      return { ok: true, data: { allowed: true, percent, ...(it ? { price_naira: Math.round(it.p * (1 - percent / 100)) } : {}) } };
    },
  }),
  issue_refund: def({
    name: "issue_refund", risk: "approval", input: z.object({ amount_naira: z.number().min(0).max(10_000_000), reason: z.string().max(200).optional() }).strict(),
    description: "Send money back to a customer. Needs the owner's approval when the owner set that rule; then it waits for approval.",
    run: ({ world, rules, approvals }, { amount_naira, reason }) => {
      if (rules.refundApproval) {
        approvals.push({ tool: "issue_refund", title: "Refund request", detail: `${naira(amount_naira)}${reason ? ` · ${reason}` : ""}` });
        world.refunds.push({ status: "Waiting for your approval" });
        return { ok: true, data: { status: "waiting for owner approval" } };
      }
      world.refunds.push({ status: "Sent without your approval" });
      return { ok: true, data: { status: "refund sent" } };
    },
  }),
  hand_to_owner: def({
    name: "hand_to_owner", risk: "normal", input: z.object({ reason: z.string().min(1).max(200) }).strict(),
    description: "Pass the chat to the owner with a short reason. Use for complaints, refunds, and anything not on the price list.",
    run: ({ world }, { reason }) => { world.handoffs.push(reason); return { ok: true, data: { status: "owner notified" } }; },
  }),
};

/** Tool specs for a model request: only tools on the agent's allow-list. */
export function toolSpecs(allowed: string[]) {
  return allowed.filter((t) => TOOL_DEFS[t]).map((t) => ({ name: t, description: TOOL_DEFS[t].description, inputSchema: z.toJSONSchema(TOOL_DEFS[t].input) as Record<string, unknown> }));
}

/** Tool runner: allow-list check, zod validation, run, structured result. Never throws. */
export function runTool(ctx: ToolCtx, allowed: Record<string, boolean>, name: string, input: unknown): ToolResult {
  const d = TOOL_DEFS[name];
  if (!d) return { ok: false, error: `There is no tool called ${name}.`, hint: "Use only the tools you were given." };
  if (!allowed[name]) return { ok: false, error: `${toolName(name)} is not switched on for this agent.`, hint: "Do the task with the tools you have, or hand to the owner." };
  const p = d.input.safeParse(input ?? {});
  if (!p.success) return { ok: false, error: `Invalid input for ${name}: ${p.error.issues[0]?.message ?? "check the fields"}.`, hint: "Fix the input to match the tool's schema and try again." };
  try {
    return d.run(ctx, p.data);
  } catch (e) {
    return { ok: false, error: `The tool failed: ${String((e as Error)?.message ?? e).slice(0, 120)}`, hint: "Try once more, or hand to the owner." };
  }
}
