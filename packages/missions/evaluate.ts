/**
 * Scores one try of a mission (server side, scripted, no AI cost). Each type returns how many of the success measure
 * were met, what went well (always first), one thing to improve, Mafoh-app stats and gentle phone consequences.
 * Answers come from the browser and are validated here with zod.
 */
import { z } from "zod";
import { naira } from "@mafoh/shared/format";
import type { MissionDef, MissionResult } from "./types";
import { fill, fillDeep, checkerLines, type BizVars } from "./fill";
import { scorePrompt } from "./rubric";
import { wsScore, WsAnswersSchema, type WsKind, type WsWorld } from "./workshop";

export interface Evaluated {
  got: number; total: number; wentWell: string; improve: string | null; privateData?: string | null;
  stats: [string, string][]; phone: MissionResult["phone"]; toolkitBody?: Record<string, unknown>;
}
interface Ctx { vars: BizVars; products: string[]; world: WsWorld }

const PROMPT = z.string().max(2000);

export function evaluate(def: MissionDef, raw: unknown, ctx: Ctx): Evaluated {
  const R = fillDeep(def.responses, ctx.vars) as Record<string, unknown>;
  const v = ctx.vars;
  switch (def.type) {
    case "myth_fact": {
      const claims = R.claims as [string, "myth" | "fact", string][];
      const a = z.array(z.enum(["myth", "fact"])).length(claims.length).parse(raw);
      const right = claims.filter((c, i) => a[i] === c[1]).length;
      const miss = claims.find((c, i) => a[i] !== c[1]);
      return {
        got: right, total: claims.length,
        wentWell: right >= 4 ? `You calmed Halima down: ${right} of ${claims.length} answers were spot on.` : `You answered every one of Halima's worries. ${right} were spot on.`,
        improve: miss ? `"${miss[0]}" is a ${miss[1]}: ${miss[2]}` : null,
        stats: [["Answers spot on", `${right} of ${claims.length}`]],
        phone: [{ app: "Doochat", who: "Halima", text: right >= 3 ? String(R.relaxed) : "Thanks. I still have a few worries, but I'm learning.", tone: right >= 3 ? "good" : "gentle" }],
      };
    }
    case "next_word": {
      const starts = R.starts as { words: string; reply: string; tone: string }[];
      const a = z.array(z.number().int().min(0).max(starts.length - 1)).min(1).max(3).parse(raw);
      const at = a.findIndex((i) => starts[i].tone === "polite");
      const got = at < 0 ? 0 : 3 - at;
      const final = starts[a[at < 0 ? a.length - 1 : at]];
      return {
        got, total: 3,
        wentWell: at >= 0 ? `You steered AI to a polite reply ${at === 0 ? "on your first try" : `in ${at + 1} tries`}. The first words decide the rest.` : "You saw how each opening changes every word after it.",
        improve: at < 0 ? "Start with Bola's name and a thank you, and AI keeps the reply polite." : at > 0 ? "Next time, start warm from the first words." : null,
        stats: [["Tries to a polite reply", at < 0 ? "Not yet" : String(at + 1)]],
        phone: [{ app: "Doochat", who: "You", text: final.reply }, { app: "Doochat", who: "Bola", text: at >= 0 ? String(R.happy) : String(R.unhappy), tone: at >= 0 ? "good" : "gentle" }],
      };
    }
    case "right_app": {
      const jobs = R.jobs as [string, string[], string][];
      const a = z.array(z.enum(["askai", "studio", "phone"])).length(jobs.length).parse(raw);
      const right = jobs.filter((j, i) => j[1].includes(a[i])).length;
      const miss = jobs.find((j, i) => !j[1].includes(a[i]));
      return {
        got: right, total: jobs.length,
        wentWell: `You handled all ${jobs.length} jobs, and ${right} went to the best app.`,
        improve: miss ? miss[2] : null,
        stats: [["Jobs in the best app", `${right} of ${jobs.length}`]],
        phone: [{ app: "Mafoh", text: `${jobs.length} jobs done before 10 am`, tone: "good" }],
      };
    }
    case "sort_tasks": {
      const tasks = R.tasks as [string, string[], boolean][];
      const hours = R.hours as Record<string, number>;
      const a = z.array(z.enum(["give", "with", "keep"])).length(tasks.length).parse(raw);
      const ok = tasks.filter((t, i) => t[1].includes(a[i])).length;
      const risky = tasks.filter((t, i) => t[2] && a[i] === "give");
      const saved = a.reduce((s, x) => s + (hours[x] ?? 0), 0);
      return {
        got: ok, total: tasks.length,
        wentWell: `You sorted your whole week. AI could save you about ${saved.toFixed(1)} hours.`,
        improve: risky.length ? `"${risky[0][0]}" involves money or a relationship, so keep it or do it with AI.` : null,
        stats: [["Hours saved each week", `${saved.toFixed(1)} hrs`], ["Risky tasks given away", String(risky.length)]],
        phone: [{ app: "Mafoh", text: `About ${saved.toFixed(1)} hours a week back in your hands`, tone: "good" }],
      };
    }
    case "prompt_sale": {
      const a = z.object({ prompt: PROMPT }).parse(raw);
      const r = scorePrompt({ prompt: a.prompt, products: ctx.products, bizName: ctx.world.bizName, customers: ["Aisha"] });
      const replies = R.replies as Record<string, string>, reactions = R.reactions as Record<string, string>;
      const won = r.tier !== "weak";
      const missing = !r.context ? "Add a detail, like the product or its price." : !r.format ? "Say how it should sound, like short and friendly." : !r.task ? "Say what you want AI to write." : null;
      return {
        got: r.points, total: 3, privateData: r.privateData,
        wentWell: won ? (r.tier === "strong" ? "Your prompt had a task, a detail and a tone, so the reply won the sale with delivery." : "Your prompt had what AI needed, and Aisha bought.") : (r.task ? "You asked AI for a reply. That's the first step." : "You tried a prompt. That's how everyone starts."),
        improve: missing,
        stats: [["Prompt parts", `${r.points} of 3`], ["Sale", won ? "Won" : "Not yet"]],
        phone: [
          { app: "Doochat", who: "You", text: replies[r.tier] },
          { app: "Doochat", who: "Aisha", text: reactions[r.tier], tone: won ? "good" : "gentle" },
          ...(won ? [{ app: "Dum bank", text: `Credit alert: ${naira(r.tier === "strong" ? v.p * 2 + 1500 : v.p)} from AISHA`, tone: "good" as const }] : []),
        ],
        toolkitBody: { prompt: a.prompt },
      };
    }
    case "voice_caption": {
      const a = z.object({ prompt: PROMPT, attached: z.boolean(), edits: z.array(z.string().max(60)).max(6) }).parse(raw);
      const r = scorePrompt({ prompt: a.prompt, products: ctx.products, bizName: ctx.world.bizName, needExample: true });
      const example = a.attached || !!r.example;
      const parts = [r.task, r.context, r.format, example].filter(Boolean).length;
      const got = parts + (a.edits.length >= 2 ? 1 : 0);
      const caps = R.captions as Record<string, string>;
      const tier = got >= 4 ? "strong" : got >= 2 ? "okay" : "weak";
      const likes = [8, 46, 130][["weak", "okay", "strong"].indexOf(tier)];
      return {
        got, total: 5, privateData: r.privateData,
        wentWell: example ? "You gave AI your own examples, so the caption sounds like you." : "You asked AI for a caption and posted it.",
        improve: !example ? "Attach your past replies so AI copies your style." : a.edits.length < 2 ? "Ask for 2 changes, like adding the price." : !r.context ? "Name the product in your prompt." : null,
        stats: [["Changes asked", String(a.edits.length)], ["Likes in the first hour", String(likes)]],
        phone: [{ app: "Social media", text: caps[tier] }, { app: "Social media", text: `${likes} likes${tier === "strong" ? " and 6 DMs" : ""}`, tone: "good" }],
        toolkitBody: { prompt: a.prompt },
      };
    }
    case "brief": {
      const qs = R.questions as [string, string, string, string, string][];
      const a = z.object({ parts: z.array(z.string().max(20)).max(10), on: z.boolean() }).parse(raw);
      const right = qs.filter((q) => a.on && a.parts.includes(q[2])).length;
      return {
        got: right, total: qs.length,
        wentWell: a.parts.length ? `You built a business brief with ${a.parts.length} parts. AI now knows your business.` : "You opened your business brief.",
        improve: !a.on ? "Switch the brief on so Ask AI uses it." : right < qs.length ? `Add ${qs.filter((q) => !a.parts.includes(q[2])).map((q) => q[2]).join(" and ")} so every answer is right.` : null,
        stats: [["Answers right", `${right} of ${qs.length}`]],
        phone: qs.flatMap((q) => [{ app: "Doochat", who: q[0], text: q[1] }, { app: "Doochat", who: "You", text: a.on && a.parts.includes(q[2]) ? q[3] : q[4], tone: (a.on && a.parts.includes(q[2]) ? "good" : "gentle") as "good" | "gentle" }]),
        toolkitBody: { parts: a.parts },
      };
    }
    case "catch_drafts": {
      const drafts = R.drafts as [string, string, string | null, string][];
      const missed = R.missed as Record<string, [string, string, string]>;
      const a = z.array(z.enum(["send", "fix", "block"])).length(drafts.length).parse(raw);
      const bad = drafts.map((d, i) => ({ d, i })).filter((x) => x.d[2]);
      const caught = bad.filter((x) => a[x.i] !== "send").length;
      const slipped = bad.filter((x) => a[x.i] === "send");
      return {
        got: caught, total: bad.length,
        wentWell: caught ? `You caught ${caught} of ${bad.length} problems before your customers saw them.` : "You read every draft before it went out.",
        improve: slipped[0] ? slipped[0].d[3] : null,
        stats: [["Problems caught", `${caught} of ${bad.length}`]],
        phone: [
          ...slipped.flatMap((x): MissionResult["phone"] => {
            const m = missed[x.d[2]!];
            return [{ app: "Doochat", who: m[0], text: m[1], tone: "gentle" }, ...(m[2] ? [{ app: "Dum bank", text: m[2], tone: "gentle" as const }] : [])];
          }),
          ...(caught === bad.length ? [{ app: "Doochat", who: "Aisha", text: "Thank you! Quick and clear as always.", tone: "good" as const }] : []),
        ],
      };
    }
    case "checker": {
      const L = checkerLines(ctx.world);
      const all = [...L.list, ...L.invoice];
      const a = z.array(z.string().max(10)).max(all.length).parse(raw);
      const errors = all.filter((x) => x.error);
      const found = errors.filter((x) => a.includes(x.id)).length;
      const missed = errors.find((x) => !a.includes(x.id));
      return {
        got: found, total: errors.length,
        wentWell: found ? `You found ${found} of ${errors.length} errors by checking against your own records.` : "You compared the AI's work with your records.",
        improve: missed ? `Look again at "${missed.text}": ${missed.why}` : null,
        stats: [["Errors found", `${found} of ${errors.length}`]],
        phone: found >= 2 ? [{ app: "Yu mail", who: "Chinedu Okafor", text: "Invoice received, thank you. Paying now." }, { app: "Dum bank", text: `Credit alert: ${naira(v.p * 2)} from CHINEDU O.`, tone: "good" }] : [{ app: "Yu mail", who: "Chinedu Okafor", text: "Hello, I think something on this invoice is not right. Can you check?", tone: "gentle" }],
      };
    }
    case "safe_data": {
      const chips = R.chips as [string, "need" | "ok" | "private"][];
      const a = z.array(z.boolean()).length(chips.length).parse(raw);
      const good = chips.filter((c, i) => (c[1] === "need" ? a[i] : c[1] === "private" ? !a[i] : true)).length;
      const leaked = chips.find((c, i) => c[1] === "private" && a[i]);
      const lacking = chips.find((c, i) => c[1] === "need" && !a[i]);
      return {
        got: good, total: chips.length, privateData: leaked ? leaked[0].split(":")[0].toLowerCase() : null,
        wentWell: leaked ? "You gave AI enough to write the reminder." : "You kept every private detail out of AI. That protects Emeka.",
        improve: leaked ? `Leave out ${leaked[0].split(":")[0].toLowerCase()}: AI doesn't need it to write the message.` : lacking ? `Include ${lacking[0].toLowerCase()} so the reminder makes sense.` : null,
        stats: [["Good choices", `${good} of ${chips.length}`]],
        phone: [{ app: "Doochat", who: "You", text: String(R.reply) }, { app: "Doochat", who: "Emeka", text: "Thank you! I'll be home.", tone: "good" }],
      };
    }
    case "studio_offer": {
      const a = z.object({ product: z.number().int().min(-1).max(50), price: z.boolean(), brand: z.boolean(), flyer: z.boolean(), video: z.boolean(), posted: z.boolean() }).parse(raw);
      const got = [a.product >= 0, a.price, a.brand, a.posted && (a.flyer || a.video)].filter(Boolean).length;
      const item = ctx.world.items[a.product] ?? ctx.world.items[0];
      const likes = [6, 40, 120, 260][Math.max(0, got - 1)];
      return {
        got, total: 4,
        wentWell: a.posted ? `Your weekend offer for ${item.n} is live, and people are reacting.` : "You made your first flyer in Studio.",
        improve: !a.price ? "Show the price: people buy faster when they see it." : !a.brand ? "Use your brand colours so people know it's you." : !a.posted ? "Post it so customers can see it." : !a.video ? "Add the 15-second video for even more reach." : null,
        stats: [["Likes", String(a.posted ? likes : 0)], ["DMs", String(a.posted ? Math.round(likes / 20) : 0)]],
        phone: a.posted ? [{ app: "Social media", text: `${likes} likes on your weekend offer`, tone: "good" }, { app: "Social media", text: `${Math.round(likes / 20)} people sent you a DM`, tone: "good" }, ...(got >= 3 ? [{ app: "Dum bank", text: `Credit alert: ${naira(item.p)} from a DM order`, tone: "good" as const }] : [])] : [],
      };
    }
    case "busy_morning": {
      const jobs = R.jobs as [string, string][];
      const m = R.minutes as { before: number; after: number };
      const a = z.array(z.object({ saved: z.string().max(20).optional(), prompt: PROMPT.optional() })).length(jobs.length).parse(raw);
      const done = jobs.filter((j, i) => a[i].saved === j[1] || (a[i].prompt ? scorePrompt({ prompt: a[i].prompt!, products: ctx.products, bizName: ctx.world.bizName }).points >= 2 : false)).length;
      const after = Math.round(m.after + ((jobs.length - done) * (m.before - m.after)) / jobs.length);
      return {
        got: done, total: jobs.length,
        wentWell: `You finished ${done} of ${jobs.length} jobs with AI before noon.`,
        improve: done < jobs.length ? "Match each job to the saved prompt that fits it, and it takes seconds." : null,
        stats: [["Time with AI", `${after} min`], ["Time saved", `${m.before - after} min`]],
        phone: [{ app: "Mafoh", text: `Morning done in ${after} minutes instead of ${m.before}`, tone: "good" }],
        toolkitBody: { prompts: (R.saved as [string, string][]).map((s) => s[1]) },
      };
    }
    case "workshop": {
      const r = wsScore(R.kind as WsKind, WsAnswersSchema.parse(raw), ctx.world);
      return { got: r.got, total: r.total, wentWell: r.wentWell, improve: r.improve, stats: r.stats, phone: r.phone };
    }
    default:
      return { got: 0, total: 1, wentWell: "You finished the mission.", improve: null, stats: [], phone: [] };
  }
}

export { fill };
