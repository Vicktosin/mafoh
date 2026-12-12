/**
 * Admin MCP server (spec 13.1): lets a Claude content agent manage content from a conversation.
 * Transport: MCP Streamable HTTP, JSON responses (POST only). Auth: `Authorization: Bearer <ADMIN_MCP_TOKEN>`.
 * The agent has the content_agent role: it creates and edits DRAFTS only; it cannot publish, see payments or learners.
 * Every action goes through the Admin API and is audited with actor_kind = agent.
 */
import { z } from "zod";
import { agentActor, AdminError } from "@mafoh/admin/auth";
import * as api from "@mafoh/admin/api";

const TOOLS = [
  { name: "list_content", description: "List every level and its lessons with status, lab, video source and question count.", inputSchema: { type: "object", properties: {} } },
  { name: "get_lesson", description: "Get one lesson with its video segment, questions (drafts included) and change history.", inputSchema: { type: "object", properties: { lessonId: { type: "string" } }, required: ["lessonId"] } },
  { name: "create_lesson_draft", description: "Create a draft lesson at the end of a level (L1, L2 or BL3). A person reviews and publishes it.", inputSchema: { type: "object", properties: { level: { type: "string", enum: ["L1", "L2", "BL3"] }, title: { type: "string" }, mins: { type: "integer" }, module: { type: "string" }, lab: { type: "string", enum: ["mission", "myths", "xray", "prompt", "hunt", "safe", "agent", "pickopp", "sim", "week"] } }, required: ["level", "title", "mins", "lab"] } },
  { name: "update_lesson_draft", description: "Edit a DRAFT lesson's title, minutes, module or lab.", inputSchema: { type: "object", properties: { lessonId: { type: "string" }, title: { type: "string" }, mins: { type: "integer" }, module: { type: "string" }, lab: { type: "string" } }, required: ["lessonId"] } },
  { name: "set_lesson_video", description: "Add a video link (embedded, not uploaded) to a DRAFT lesson and set the segment it uses (start and end in seconds). role: main (default), second (plays after main), backup or second_backup (hidden until the main or second video is marked unavailable). note: short text shown under the video for points it misses. Include the transcript when you have it.", inputSchema: { type: "object", properties: { lessonId: { type: "string" }, url: { type: "string" }, source: { type: "string", enum: ["youtube", "licensed", "upload"] }, startS: { type: "integer" }, endS: { type: "integer" }, role: { type: "string", enum: ["main", "second", "backup", "second_backup"] }, title: { type: "string" }, channel: { type: "string" }, note: { type: "string" }, transcript: { type: "string" }, licenceOwner: { type: "string" } }, required: ["lessonId", "url", "source", "startS", "endS"] } },
  { name: "list_missions", description: "List every mission (Levels 1 and 2 end each lesson with one) with its words, star thresholds, hint and content, plus the pass rules per level.", inputSchema: { type: "object", properties: {} } },
  { name: "update_mission_draft", description: "Edit a DRAFT mission: title, goal, steps, success {text,total,th}, hint, showMe {steps,example}, responses (keep the same shape and order). Published missions cannot be changed by this tool.", inputSchema: { type: "object", properties: { missionId: { type: "string" }, mission: { type: "object" } }, required: ["missionId", "mission"] } },
  { name: "create_question_draft", description: "Draft a question answerable from the lesson's video. tsS is the second in the video the answer comes from and must be inside the segment. The explanation quotes at most one sentence of the video.", inputSchema: { type: "object", properties: { lessonId: { type: "string" }, text: { type: "string" }, options: { type: "array", items: { type: "string" } }, answer: { type: "integer" }, explanation: { type: "string" }, tsS: { type: "integer" } }, required: ["lessonId", "text", "options", "answer", "explanation", "tsS"] } },
];

type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };
const reply = (id: Rpc["id"], result: unknown) => Response.json({ jsonrpc: "2.0", id: id ?? null, result });
const fail = (id: Rpc["id"], code: number, message: string, status = 200) => Response.json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }, { status });
const text = (v: unknown, isError = false) => ({ content: [{ type: "text", text: typeof v === "string" ? v : JSON.stringify(v, null, 2) }], isError });

export async function POST(req: Request) {
  const actor = agentActor(req.headers.get("authorization"));
  if (!actor) return fail(null, -32001, "Unauthorized", 401);
  const body = (await req.json().catch(() => null)) as Rpc | null;
  if (!body || body.jsonrpc !== "2.0" || typeof body.method !== "string") return fail(null, -32600, "Invalid request", 400);
  const { id, method, params = {} } = body;
  if (id === undefined) return new Response(null, { status: 202 }); // notification
  if (method === "initialize") return reply(id, { protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "mafoh-admin", version: "1.0.0" }, instructions: "Mafoh content tools. You create drafts only; a person reviews and publishes." });
  if (method === "ping") return reply(id, {});
  if (method === "tools/list") return reply(id, { tools: TOOLS });
  if (method !== "tools/call") return fail(id, -32601, "Method not found");
  const name = String(params.name ?? "");
  const args = (params.arguments ?? {}) as Record<string, unknown>;
  const str = (k: string) => z.string().min(1).parse(args[k]);
  try {
    switch (name) {
      case "list_content": return reply(id, text(await api.listContent(actor)));
      case "get_lesson": return reply(id, text((await api.getLessonAdmin(actor, str("lessonId"))) ?? "Lesson not found."));
      case "create_lesson_draft": return reply(id, text(await api.createLesson(actor, str("level"), { title: args.title, mins: args.mins, module: args.module ?? null, lab: args.lab, status: "draft" })));
      case "update_lesson_draft": { const { lessonId, ...rest } = args; return reply(id, text(await api.updateLesson(actor, String(lessonId), rest))); }
      case "set_lesson_video": return reply(id, text(await api.setLessonVideo(actor, str("lessonId"), { url: args.url, source: args.source, startS: args.startS, endS: args.endS, role: args.role, title: args.title, channel: args.channel, note: args.note, transcript: args.transcript, licence: { owner: args.licenceOwner } })));
      case "list_missions": return reply(id, text(await api.listMissions(actor)));
      case "update_mission_draft": return reply(id, text(await api.updateMission(actor, str("missionId"), args.mission)));
      case "create_question_draft": return reply(id, text(await api.saveQuestion(actor, str("lessonId"), { text: args.text, options: args.options, answer: args.answer, explanation: args.explanation, tsS: args.tsS, status: "draft" })));
      default: return fail(id, -32602, `Unknown tool ${name}`);
    }
  } catch (e) {
    const msg = e instanceof z.ZodError ? (e.issues[0]?.message ?? "Invalid arguments") : e instanceof AdminError ? e.message : "The tool failed.";
    return reply(id, text(msg, true));
  }
}
