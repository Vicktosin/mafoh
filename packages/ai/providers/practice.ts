/**
 * The practice provider: Mafoh's built-in, no-key model (decision D7a).
 * It answers in the same format as a real provider, from deterministic rules supplied by the caller in
 * `request.practice` (a function). This keeps the whole product working, and fully testable, without any AI key.
 * It costs nothing and never fails.
 */
import type { AiRequest, AiResponse, Provider } from "../types";

export type PracticeFn = (req: AiRequest) => AiResponse;

export const practiceProvider: Provider = {
  id: "practice",
  available: () => true,
  async call(_model, req) {
    if (typeof req.practice !== "function") {
      return { content: [{ type: "text", text: "" }], stop: "end", usage: { inputTokens: 0, outputTokens: 0 } };
    }
    return (req.practice as PracticeFn)(req);
  },
};

/** Rough token estimate for recording practice calls (about 4 characters per token). */
export const estimateTokens = (s: string) => Math.ceil(s.length / 4);
