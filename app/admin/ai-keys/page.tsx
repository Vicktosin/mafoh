import { Suspense } from "react";
import { Skeleton } from "@mafoh/ui/shell";
import { listPool } from "@mafoh/admin/pool";
import { getSetting } from "@mafoh/admin/settings";
import { PRESETS } from "@mafoh/ai/pool";
import { adminGate } from "../ui";
import { KeysView } from "./view";

async function Inner() {
  return adminGate([], "/admin/ai-keys", async (a) => {
    const keys = await listPool(a);
    const tiers = await getSetting<Record<"strong" | "fast", { main: string; backup: string }>>("ai.tiers");
    return (
      <>
        <h1 style={{ fontSize: 28 }}>AI keys</h1>
        <p className="soft" style={{ maxWidth: "70ch" }}>Paste API keys from any provider. Mafoh spreads every AI call across them: the key used least recently goes first, a key that hits its rate limit rests and the call moves to the next one, and a refused key rests for an hour. Add as many as you like.</p>
        <KeysView keys={keys} presets={PRESETS} agentsOnPool={tiers.strong.main.startsWith("pool:") && tiers.fast.main.startsWith("pool:")} />
      </>
    );
  });
}

export default function AiKeys() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
