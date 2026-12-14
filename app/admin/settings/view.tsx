"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { setApiKeyAction, setFlagAction, setPriceAction, setSettingAction } from "../../actions/admin";
import { PasswordInput } from "../../components/password-input";

type Tiers = Record<"strong" | "fast", { main: string; backup: string }>;
const NUMS: [string, string, (v: number) => string][] = [
  ["ai.user_daily_cap_kobo", "AI spend cap per learner per day (₦)", (v) => String(v / 100)],
  ["ai.daily_spend_cap_kobo", "AI spend cap for everyone per day (₦)", (v) => String(v / 100)],
  ["ai.live_runs_per_month", "Live runs per paid learner per month", String],
  ["ai.timeout_ms", "AI call time limit (seconds)", (v) => String(v / 1000)],
  ["run.max_steps", "Most steps per run", String],
  ["run.max_retries", "Most retries of the same failing step", String],
  ["run.max_cost_kobo", "Most AI spend per run (₦)", (v) => String(v / 100)],
  ["run.max_ms", "Most time per run (seconds)", (v) => String(v / 1000)],
  ["challenge.retry_wait_minutes", "Wait before retrying a failed challenge (minutes)", String],
  ["referral.discount_kobo", "Invite discount (₦)", (v) => String(v / 100)],
];
const back = (key: string, s: string) => { const n = Number(s); return key.endsWith("_kobo") ? Math.round(n * 100) : key.endsWith("_ms") ? Math.round(n * 1000) : Math.round(n); };

export function SettingsView({ settings, flags, prices, keys }: { settings: Record<string, unknown>; flags: { key: string; on: boolean }[]; prices: { product: string; amountKobo: number; listKobo: number | null; amountUsdCents: number | null; listUsdCents: number | null; active: boolean }[]; keys: { key: string; updatedAt: string }[] }) {
  const router = useRouter();
  const [m, setM] = useState("");
  const [tiers, setTiers] = useState<Tiers>(settings["ai.tiers"] as Tiers);
  const [pricesJson, setPricesJson] = useState(JSON.stringify(settings["ai.prices"] ?? {}, null, 2));
  const [nums, setNums] = useState<Record<string, string>>(() => Object.fromEntries(NUMS.map(([k, , f]) => [k, f(Number(settings[k] ?? 0))])));
  const str = (minor: number | null) => (minor == null ? "" : String(minor / 100));
  const [pr, setPr] = useState(prices.map((p) => ({ ...p, naira: str(p.amountKobo), wasNaira: str(p.listKobo), usd: str(p.amountUsdCents), wasUsd: str(p.listUsdCents) })));
  const minor = (v: string) => (v.trim() === "" ? null : Math.round(Number(v) * 100));
  const edit = (i: number, k: string, v: string | boolean) => setPr(pr.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const [key, setKey] = useState("");
  const done = (r: { ok: true } | { error: string }) => { setM("error" in r ? r.error : "Saved."); if (!("error" in r)) router.refresh(); };

  return (
    <>
      {m && <div className="feedback" role="status">{m}</div>}
      <div className="card stack" style={{ gap: 10 }}>
        <strong>Model tiers</strong>
        <span className="soft small">Write models as provider:model. With no provider key, use practice:rules-v1 (the built-in practice model, no cost). Strong runs the agent&apos;s turns; fast runs customers, safety checks and the judge. On failure: retry once, then the backup.</span>
        {(["strong", "fast"] as const).map((t) => (
          <div key={t} className="row">
            <strong style={{ width: 70 }}>{t}</strong>
            <label className="fl">Main<input className="inp" value={tiers[t].main} onChange={(e) => setTiers({ ...tiers, [t]: { ...tiers[t], main: e.target.value.trim() } })} /></label>
            <label className="fl">Backup<input className="inp" value={tiers[t].backup} onChange={(e) => setTiers({ ...tiers, [t]: { ...tiers[t], backup: e.target.value.trim() } })} /></label>
          </div>
        ))}
        <button className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }} onClick={async () => done(await setSettingAction("ai.tiers", tiers))}>Save tiers</button>
        <label className="fl">Model prices, kobo per million tokens (a paid model without a price is refused)
          <textarea rows={5} style={{ fontFamily: "monospace", fontSize: 13 }} value={pricesJson} onChange={(e) => setPricesJson(e.target.value)} placeholder='{ "anthropic:claude-sonnet-5-5": { "in": 0, "out": 0 } }' />
        </label>
        <button className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} onClick={async () => { try { done(await setSettingAction("ai.prices", JSON.parse(pricesJson))); } catch { setM("Model prices must be valid JSON."); } }}>Save model prices</button>
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <strong>AI provider key</strong>
        <span className="soft small">Stored encrypted. The audit log records only that it changed. {keys.find((k) => k.key === "anthropic") ? `Anthropic key set ${new Date(keys.find((k) => k.key === "anthropic")!.updatedAt).toLocaleDateString("en-NG")}.` : "No key set: every agent uses the practice model."}</span>
        <div className="row nowrap"><PasswordInput grow className="inp" autoComplete="off" placeholder="Anthropic API key" value={key} onChange={(e) => setKey(e.target.value)} /><button className="btn btn-secondary btn-sm" onClick={async () => { done(await setApiKeyAction("anthropic", key)); setKey(""); }}>Save key</button></div>
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <strong>Limits and caps</strong>
        {NUMS.map(([k, label]) => (
          <div key={k} className="row nowrap between">
            <span style={{ flex: 1 }}>{label}</span>
            <input className="inp" inputMode="decimal" style={{ width: 140 }} value={nums[k]} onChange={(e) => setNums({ ...nums, [k]: e.target.value })} aria-label={label} />
            <button className="btn btn-ghost btn-sm" onClick={async () => done(await setSettingAction(k, back(k, nums[k])))}>Save</button>
          </div>
        ))}
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <strong>Prices</strong>
        <span className="soft small">Naira is for buyers in Nigeria. Buyers in other countries see the US dollar price and pay by card through Paystack; leave dollars empty to sell only in naira. Dollar payments need international payments and USD switched on in your Paystack dashboard. &quot;Was&quot; is the crossed-out price on the pay page (optional).</span>
        {pr.map((p, i) => (
          <div key={p.product} className="stack" style={{ gap: 6, borderTop: "1px solid var(--line)", paddingTop: 8 }}>
            <span style={{ fontWeight: 700 }}>{p.product === "biz" ? "Business plan (pay once)" : p.product === "biz_inst" ? "Business plan, each instalment" : p.product === "career" ? "Career plan (pay once)" : p.product === "career_inst" ? "Career plan, each instalment" : `Single level ${p.product}`}</span>
            <div className="row">
              <label className="fl">Naira (₦)<input className="inp" inputMode="numeric" style={{ width: 120 }} value={p.naira} onChange={(e) => edit(i, "naira", e.target.value)} /></label>
              <label className="fl">Was (₦)<input className="inp" inputMode="numeric" style={{ width: 120 }} value={p.wasNaira} onChange={(e) => edit(i, "wasNaira", e.target.value)} /></label>
              <label className="fl">US dollars ($)<input className="inp" inputMode="decimal" style={{ width: 110 }} value={p.usd} placeholder="Not sold" onChange={(e) => edit(i, "usd", e.target.value)} /></label>
              <label className="fl">Was ($)<input className="inp" inputMode="decimal" style={{ width: 110 }} value={p.wasUsd} onChange={(e) => edit(i, "wasUsd", e.target.value)} /></label>
            </div>
            <div className="row">
              <label className="cb"><input type="checkbox" checked={p.active} onChange={(e) => edit(i, "active", e.target.checked)} /><span>On sale</span></label>
              <button className="btn btn-ghost btn-sm" onClick={async () => done(await setPriceAction(p.product, Math.round(Number(p.naira) * 100), p.active, { listKobo: minor(p.wasNaira), amountUsdCents: minor(p.usd), listUsdCents: minor(p.wasUsd) }))}>Save</button>
            </div>
          </div>
        ))}
      </div>

      <div className="card stack" style={{ gap: 0 }}>
        <strong style={{ marginBottom: 6 }}>Feature flags</strong>
        <span className="soft small" style={{ marginBottom: 6 }}>engine.live.wa and engine.live.sb run the customer reply and sales agents on the real AI model (needs a key). agent.* switches agents on or off.</span>
        {flags.map((f) => (
          <label key={f.key} className="toggle"><span style={{ fontFamily: "monospace", fontSize: 13 }}>{f.key}</span><input type="checkbox" defaultChecked={f.on} onChange={async (e) => done(await setFlagAction(f.key, e.target.checked))} /></label>
        ))}
      </div>
    </>
  );
}
