/**
 * One request and response format for every provider (decision D10).
 * Nothing outside packages/ai talks to a provider.
 */

export type Tier = "fast" | "strong";
/** What a call is for. The router maps each purpose to a tier. */
export type Purpose = "agent" | "persona" | "guard" | "judge";

export type Part =
  | { type: "text"; text: string }
  | { type: "tool_call"; id: string; name: string; input: unknown }
  | { type: "tool_result"; id: string; content: string; isError?: boolean };

export interface AiMessage { role: "user" | "assistant"; content: Part[] }

export interface ToolSpec {
  name: string;
  /** Written for the model: when to use it and what it returns. */
  description: string;
  /** JSON schema of the input. */
  inputSchema: Record<string, unknown>;
}

export interface AiRequest {
  system: string;
  messages: AiMessage[];
  tools?: ToolSpec[];
  maxTokens: number;
  temperature?: number;
  /**
   * Read ONLY by the built-in practice provider, which answers from deterministic rules when no
   * real provider is configured. Real providers ignore it.
   */
  practice?: unknown;
}

export interface AiResponse {
  content: Part[];
  stop: "end" | "tool_use" | "max_tokens";
  usage: { inputTokens: number; outputTokens: number };
}

export interface ModelRef { provider: string; model: string }
export const parseModel = (s: string): ModelRef => {
  const i = s.indexOf(":");
  return i > 0 ? { provider: s.slice(0, i), model: s.slice(i + 1) } : { provider: "practice", model: s };
};

export interface Provider {
  id: string;
  /** Throws on failure. Must respect the abort signal. */
  call(model: string, req: AiRequest, signal: AbortSignal): Promise<AiResponse>;
  /** True when the provider can run (for example its key is set). */
  available(): boolean;
}

export interface CallResult extends AiResponse {
  tier: Tier;
  model: string;
  costKobo: number;
  ms: number;
}

export class AiCapError extends Error {
  constructor(public cap: "user_daily" | "global_daily" | "live_runs" | "no_price", message: string) { super(message); }
}
export class AiUnavailableError extends Error {}

export const textOf = (r: { content: Part[] }) => r.content.filter((p): p is Extract<Part, { type: "text" }> => p.type === "text").map((p) => p.text).join("\n");
