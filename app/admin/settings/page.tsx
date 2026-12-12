import { Suspense } from "react";
import { Skeleton } from "@mafoh/ui/shell";
import { listSettings } from "@mafoh/admin/api";
import { adminGate } from "../ui";
import { SettingsView } from "./view";

async function Inner() {
  return adminGate([], "/admin/settings", async (a) => {
    const d = await listSettings(a);
    return (
      <>
        <h1 style={{ fontSize: 28 }}>AI, prices and flags</h1>
        <SettingsView
          settings={Object.fromEntries(d.settings.map((s) => [s.key, s.value]))}
          flags={d.flags.map((f) => ({ key: f.key, on: Boolean(f.value) }))}
          prices={d.prices.map((p) => ({ product: p.product, amountKobo: p.amountKobo, listKobo: p.listKobo, amountUsdCents: p.amountUsdCents, listUsdCents: p.listUsdCents, active: p.active }))}
          keys={d.keys.map((k) => ({ key: k.key, updatedAt: k.updatedAt.toISOString() }))}
        />
      </>
    );
  });
}

export default function Settings() {
  return <Suspense fallback={<Skeleton />}><Inner /></Suspense>;
}
