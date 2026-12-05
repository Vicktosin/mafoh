"use client";
import type { ReactNode } from "react";
import { BIZ_TYPES } from "./apps";
import { PhoneCtx, type PhoneCtxValue } from "./pieces";
import { HomeScreen } from "./screens";

/** A still phone on its home screen with an overlay (used by the Imagine build animation). */
export function PhoneHomeStill({ bizName, bizType = 7, children }: { bizName: string; bizType?: number; children?: ReactNode }) {
  const ctx: PhoneCtxValue = {
    biz: { name: bizName, typeLabel: BIZ_TYPES[bizType] ?? BIZ_TYPES[7], items: [], hours: "", delivery: "", volume: 20 },
    agentName: "", act: () => {}, typing: null, lowData: false, nCount: 0,
  };
  return (
    <PhoneCtx.Provider value={ctx}>
      <div className="phone" style={{ margin: "0 auto" }} aria-hidden="true">
        <div className="ph-screen">
          <HomeScreen />
          {children}
        </div>
        <div className="ph-island" />
        <div className="ph-home" />
      </div>
    </PhoneCtx.Provider>
  );
}
