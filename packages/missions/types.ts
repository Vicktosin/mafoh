/**
 * Missions as data (phase 2, part 2). Seeded from code, edited in admin (missions.config).
 * Text may use {biz}, {prod}, {price}, {prod2}, {price2}, {fee}, {hours}, {owner}: filled from the learner's own
 * business when the mission starts.
 */
import type { Thresholds } from "./stars";

export type MissionType =
  | "myth_fact" | "next_word" | "right_app" | "sort_tasks" | "prompt_sale" | "voice_caption" | "brief"
  | "catch_drafts" | "checker" | "safe_data" | "studio_offer" | "busy_morning"
  | "workshop";

export interface MissionDef {
  id: string;
  level: "L1" | "L2" | "BL3" | "L4";
  lesson: number;
  type: MissionType;
  title: string;
  goal: string;
  steps: string[];
  /** Starting business snapshot: changes applied to the learner's business for this mission. */
  snapshot: { note: string; stock?: Record<number, number>; extra?: Record<string, unknown> };
  success: { text: string; total: number; th: Thresholds };
  /** Scripted content the mission plays (claims, drafts, jobs, replies...). Shape depends on the type. */
  responses: Record<string, unknown>;
  hint: string;
  showMe: { steps: string[]; example?: string };
  toolkit: { kind: string; title: string }[];
  /** Feature flag for live AI on this mission (scripted by default). */
  liveFlag?: string;
}

/** What the server returns after a try (the score card shows it inside the phone). */
export interface MissionResult {
  stars: 0 | 1 | 2 | 3;
  passed: boolean;
  headline: string;
  wentWell: string;
  improve: string | null;
  warning: string | null;
  got: number;
  total: number;
  tries: number;
  best: number;
  hint: string | null;
  showMe: boolean;
  firstPass: boolean;
  /** Short lines shown in the Mafoh app (for example hours saved, Run 1 versus Run 2). */
  stats: [string, string][];
  /** Phone consequences to play before the score card (customer replies, likes, money in). */
  phone: { app: string; who?: string; text: string; tone?: "good" | "gentle" }[];
  levelDone?: { code: string; verifyCode: string } | null;
  xp?: { gained: number; total: number; rank: { n: number; name: string; next: number; into: number }; rankUp: boolean; badges: { id: string; title: string; text: string }[] };
}
