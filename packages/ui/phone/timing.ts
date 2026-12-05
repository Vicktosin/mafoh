/** Human pace for the player. Durations come from packages/simulation/pace (one source for client and server). */
import type { Scene } from "@mafoh/simulation/types";
import { appInfo, appOf } from "./apps";
export { typeTime, evDur, humanDur, buildSteps, eventAt, extraBefore, type Step } from "@mafoh/simulation/pace";
import type { Step } from "@mafoh/simulation/pace";

export function captionOf(scenes: Scene[], st: Step, agentName: string): { cap: string; fail: boolean } {
  if (st.launch) return { cap: `${agentName} opens ${appInfo(appOf(scenes[st.s])).name}`, fail: false };
  const e = scenes[st.s]?.events[st.e];
  return { cap: e?.cap ?? "", fail: !!e?.fail };
}
