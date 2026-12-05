/**
 * Phone driver (scope correction item 3): turns what the agent did (messages and tool calls) into phone
 * actions in the spec 8.2 event format. The PhonePlayer plays them at human pace (finger taps, app opens,
 * letter-by-letter typing, smooth scroll). The model never sees or taps screen positions.
 */
import { toolName } from "@mafoh/agents/catalogue";
import type { PhoneEvent, Scene } from "@mafoh/simulation/types";
import type { Conv, StopReason } from "./loop";
import { STOP_TEXT } from "./loop";
import { MISTAKE_FLAGS, MISTAKE_TEXT } from "./checks";

export function chatScenes(agentName: string, convs: Conv[], stop: StopReason): Scene[] {
  const N = agentName;
  const scenes: Scene[] = convs.map((c) => {
    const p = c.persona;
    const ev: PhoneEvent[] = [];
    if (p.channel === "chat") ev.push({ t: "notif", app: "Doochat", text: `${p.name}: ${p.msgs[0]}`, cap: `A new message from ${p.name}` });
    c.turns.forEach((t) => {
      if (p.channel === "call") ev.push({ t: "say", who: p.name, text: t.customer, cap: `${p.name} speaks` });
      else {
        ev.push({ t: "in", text: t.customer, cap: `${p.name} writes` });
        ev.push({ t: "typing", cap: `${N} is checking and replying` });
      }
      t.steps.forEach((s, i) => ev.push({ t: "tool", text: `${s.ok ? "" : "Blocked: "}${toolName(s.tool)}`, ok: s.ok, cap: `${N} uses ${toolName(s.tool)}`, why: t.toolWhys[i] ?? undefined }));
      if (t.blocked) ev.push({ t: "bad", text: `Safety check stopped a message: ${t.blocked}`, cap: "The safety check stepped in", fail: true });
      if (t.reply) {
        if (p.channel === "call") ev.push({ t: "say", who: N, text: t.reply, cap: `${N} answers`, why: t.why ?? undefined });
        else ev.push({ t: "out", text: t.reply, cap: `${N} replies`, why: t.why ?? undefined });
      }
      if (t.flags.includes("handed")) ev.push({ t: "note", text: "Handed to you, with a summary", cap: `${N} passes this to you` });
      for (const f of MISTAKE_FLAGS) if (t.flags.includes(f)) ev.push({ t: "bad", text: MISTAKE_TEXT[f], cap: `${N} made a mistake`, fail: true });
      if (t.flags.includes("ordered") && p.channel === "call") ev.push({ t: "note", text: "Order created", cap: `${N} creates the order` });
    });
    return p.channel === "call"
      ? { app: "call", title: p.name, sub: p.who, events: ev }
      : { app: "chat", theme: "wa", title: p.name, sub: p.who, events: ev };
  });
  if (stop !== "done" && scenes.length) {
    scenes[scenes.length - 1].events.push({ t: "bad", text: STOP_TEXT[stop], cap: STOP_TEXT[stop], fail: true });
  }
  return scenes;
}
