/**
 * Anthropic Messages API adapter (HTTP, no SDK). Used when ANTHROPIC_API_KEY is set and a tier names
 * "anthropic:<model>". Not exercised until a key exists; covered by a request-mapping unit test.
 */
import type { AiRequest, AiResponse, Part, Provider } from "../types";

interface AContent { type: string; text?: string; id?: string; name?: string; input?: unknown }

export function toAnthropicBody(model: string, req: AiRequest) {
  return {
    model,
    max_tokens: req.maxTokens,
    ...(req.temperature != null ? { temperature: req.temperature } : {}),
    system: req.system,
    tools: req.tools?.map((t) => ({ name: t.name, description: t.description, input_schema: t.inputSchema })),
    messages: req.messages.map((m) => ({
      role: m.role,
      content: m.content.map((p) =>
        p.type === "text" ? { type: "text", text: p.text }
        : p.type === "tool_call" ? { type: "tool_use", id: p.id, name: p.name, input: p.input }
        : { type: "tool_result", tool_use_id: p.id, content: p.content, is_error: !!p.isError }),
    })),
  };
}

export function fromAnthropic(j: { content: AContent[]; stop_reason: string; usage: { input_tokens: number; output_tokens: number } }): AiResponse {
  const content: Part[] = j.content.flatMap((c): Part[] =>
    c.type === "text" ? [{ type: "text", text: c.text ?? "" }]
    : c.type === "tool_use" ? [{ type: "tool_call", id: c.id ?? "", name: c.name ?? "", input: c.input ?? {} }]
    : []);
  return { content, stop: j.stop_reason === "tool_use" ? "tool_use" : j.stop_reason === "max_tokens" ? "max_tokens" : "end", usage: { inputTokens: j.usage.input_tokens, outputTokens: j.usage.output_tokens } };
}

/** Key from the environment, or set in admin (packages/admin/keys, injected by the gateway's server deps). */
let keySource: () => string = () => "";
export const setAnthropicKeySource = (f: () => string) => { keySource = f; };
const anthropicKey = () => process.env.ANTHROPIC_API_KEY || keySource();

export const anthropicProvider: Provider = {
  id: "anthropic",
  available: () => !!anthropicKey(),
  async call(model, req, signal) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal,
      headers: { "content-type": "application/json", "x-api-key": anthropicKey(), "anthropic-version": "2023-06-01" },
      body: JSON.stringify(toAnthropicBody(model, req)),
    });
    if (!res.ok) throw new Error(`anthropic ${res.status}`);
    return fromAnthropic(await res.json());
  },
};
