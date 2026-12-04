"use client";
/**
 * Funnel state on the device (Check-up answers, names, imagined agent). Mirrors to the server
 * through server actions so it survives devices and attaches to the account at sign-up.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { CheckupAnswers, GoalId } from "./content";
import type { JobId } from "@mafoh/agents/catalogue";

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
  mapSel: string | null;
  mapSeen: boolean;
  notNow: boolean;
  checkupId: string | null;
}

const fresh = (): FunnelState => ({ goal: null, other: "", answers: {}, step: 0, ownerName: "", bizName: "", phone: "", agentName: "", agentJobs: [], mapSel: null, mapSeen: false, notNow: false, checkupId: null });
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
