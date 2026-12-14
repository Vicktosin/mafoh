"use client";
/**
 * Funnel state on the device (Check-up answers, names, imagined agent). Mirrors to the server
 * through server actions so it survives devices and attaches to the account at sign-up.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { CheckupAnswers, GoalId } from "./content";
import type { AgentKind, JobId } from "@mafoh/agents/catalogue";
import type { LevelCode } from "@mafoh/learning/curriculum";
import type { CareerAgentId, CareerAnswers } from "@mafoh/career/content";

export interface FunnelState {
  goal: GoalId | null;
  other: string;
  answers: CheckupAnswers;
  step: number;
  ownerName: string;
  bizName: string;
  phone: string;
  agentName: string;
  agentJobs: JobId[];
  /** The opportunity (agent) the owner picked on the opportunities page; the top one until they choose. */
  pickedKind: AgentKind | null;
  /** The level the owner chose on the levels page, before paying. "all": the business bundle; "career": the career bundle. */
  level: LevelCode | "all" | "career" | null;
  /** Which path this visitor is on. */
  track: "business" | "career" | null;
  /** Career Check-up: answers (inferred from their own words), page, picked agent, and where they work. */
  career: CareerAnswers;
  careerStep: number;
  careerPick: CareerAgentId | null;
  company: string;
  mapSel: string | null;
  mapSeen: boolean;
  notNow: boolean;
  checkupId: string | null;
}

const fresh = (): FunnelState => ({ goal: null, other: "", answers: {}, step: 0, ownerName: "", bizName: "", phone: "", agentName: "", agentJobs: [], pickedKind: null, level: null, track: null, career: {}, careerStep: 0, careerPick: null, company: "", mapSel: null, mapSeen: false, notNow: false, checkupId: null });
const KEY = "mafoh-funnel";

interface Ctx { s: FunnelState; set: (p: Partial<FunnelState> | ((s: FunnelState) => Partial<FunnelState>)) => void; ready: boolean; reset: () => void }
const FunnelCtx = createContext<Ctx | null>(null);

export function FunnelProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<FunnelState>(fresh);
  const [ready, setReady] = useState(false);
  const first = useRef(true);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from device storage once
      if (raw) setS({ ...fresh(), ...JSON.parse(raw) });
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s]);
  const set = useCallback<Ctx["set"]>((p) => setS((cur) => ({ ...cur, ...(typeof p === "function" ? p(cur) : p) })), []);
  const reset = useCallback(() => setS(fresh()), []);
  const v = useMemo(() => ({ s, set, ready, reset }), [s, set, ready, reset]);
  return <FunnelCtx.Provider value={v}>{children}</FunnelCtx.Provider>;
}

export function useFunnel() {
  const c = useContext(FunnelCtx);
  if (!c) throw new Error("useFunnel must be used inside FunnelProvider");
  return c;
}

export const bizNameOf = (s: FunnelState) => s.bizName.trim() || "Your business";
