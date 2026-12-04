/** The learner's agent as the engines see it: a frozen agent version (spec 14.3 agent_versions). */
export interface AgentConfig {
  name: string;
  tools: Record<string, boolean>;
  /** Most discount it may give, in percent. */
  maxDisc: number;
  /** Refunds need the owner's approval first. */
  refundApproval: boolean;
  instr: string;
  know?: Record<string, boolean>;
  /** Task index chosen in the Task step, or null for "a normal day". */
  gtask?: number | null;
}
