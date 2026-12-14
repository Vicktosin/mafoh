"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Preset, PoolKind } from "@mafoh/ai/pool";
import { addPoolKeyAction, deletePoolKeyAction, setSettingAction, testPoolKeyAction, updatePoolKeyAction } from "../../actions/admin";
import { PasswordInput } from "../../components/password-input";

interface Key {
  id: string; provider: string; label: string; baseUrl: string; accountId?: string; model: string; imageModel?: string; speechModel?: string;
  kinds: PoolKind[]; enabled: boolean; dailyCap: number; last4: string; fromEnv: boolean;
  today: number; errorsToday: number; avgMs: number; restingUntil: number | null; lastError: string | null;
}
const KIND_LABEL: Record<PoolKind, string> = { text: "Text and agents", image: "Images", speech: "Voice notes" };

export function KeysView({ keys, presets, agentsOnPool }: { keys: Key[]; presets: Record<string, Preset>; agentsOnPool: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const blank = (p: string) => ({ provider: p, label: presets[p].name, key: "", baseUrl: presets[p].baseUrl, accountId: "", model: presets[p].model, imageModel: presets[p].imageModel ?? "", speechModel: presets[p].speechModel ?? "", kinds: presets[p].kinds, dailyCap: "0" });
  const [f, setF] = useState(blank("zai"));
  const P = presets[f.provider];
  const say = (r: { ok: true; data?: unknown } | { error: string }, okText: string) => {
    if ("error" in r) setMsg({ ok: false, text: r.error });
    else { const d = r.data as { ok?: boolean; note?: string } | undefined; setMsg({ ok: d?.ok ?? true, text: d?.note ?? okText }); router.refresh(); }
  };
  const toggleKind = (k: PoolKind) => setF({ ...f, kinds: f.kinds.includes(k) ? f.kinds.filter((x) => x !== k) : [...f.kinds, k] });
  const text = keys.filter((k) => k.enabled && k.kinds.includes("text")).length;
  const image = keys.filter((k) => k.enabled && k.kinds.includes("image")).length;
  const speech = keys.filter((k) => k.enabled && k.kinds.includes("speech")).length;

  return (
    <>
      {msg && <div className={`feedback${msg.ok ? "" : " warn"}`} role="status">{msg.text}</div>}
      <div className="sims">
        {([["Text and agents", text], ["Images", image], ["Voice notes", speech]] as const).map(([t, n]) => (
          <div key={t} className="card stat"><span className="over">{t}</span><div className="disp num">{n}</div><span className="soft small">{n === 1 ? "key in rotation" : "keys in rotation"}</span></div>
        ))}
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <strong>Practice agents on your keys</strong>
        <span className="soft small">{agentsOnPool ? "Agents, practice customers and safety checks use your text keys in rotation. If every key fails, they fall back to the free built-in practice model." : "Agents still use the free built-in practice model. Switch them to your text keys when you are ready."}</span>
        <div className="row">
          {!agentsOnPool && <button className="btn btn-primary btn-sm" disabled={!text || busy} onClick={async () => { setBusy(true); say(await setSettingAction("ai.tiers", { strong: { main: "pool:auto", backup: "practice:rules-v1" }, fast: { main: "pool:auto", backup: "practice:rules-v1" } }), "Agents now use your keys."); setBusy(false); }}>Use my keys for agents</button>}
          {agentsOnPool && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={async () => { setBusy(true); say(await setSettingAction("ai.tiers", { strong: { main: "practice:rules-v1", backup: "practice:rules-v1" }, fast: { main: "practice:rules-v1", backup: "practice:rules-v1" } }), "Agents are back on the practice model."); setBusy(false); }}>Switch agents back to the practice model</button>}
          {!text && <span className="soft small">Add a text key first.</span>}
        </div>
      </div>

      <div className="card stack" style={{ gap: 12 }}>
        <strong>Add a key</strong>
        <div className="row">
          <label className="fl">Provider
            <select className="inp" value={f.provider} onChange={(e) => setF(blank(e.target.value))}>
              {Object.entries(presets).map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}
            </select>
          </label>
          <label className="fl" style={{ flex: 1 }}>Name (for you)<input className="inp" value={f.label} maxLength={40} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="For example: Z.AI key 2" /></label>
        </div>
        <span className="soft small">{P.note}</span>
        <label className="fl">API key<PasswordInput grow className="inp" autoComplete="off" value={f.key} onChange={(e) => setF({ ...f, key: e.target.value })} placeholder="Paste the key. It is stored encrypted and never shown again." /></label>
        {P.needsAccount && <label className="fl">Account ID<input className="inp" value={f.accountId} onChange={(e) => setF({ ...f, accountId: e.target.value.trim() })} placeholder="From the Cloudflare dashboard, right side of the overview page" /></label>}
        <div className="stack" style={{ gap: 6 }}>
          <span className="fl">Use this key for</span>
          <div className="row">
            {(["text", "image", "speech"] as PoolKind[]).map((k) => {
              const off = k === "speech" && f.provider === "cloudflare";
              return <label key={k} className="cb"><input type="checkbox" disabled={off} checked={f.kinds.includes(k) && !off} onChange={() => toggleKind(k)} /><span>{KIND_LABEL[k]}{off ? " (never Cloudflare)" : ""}</span></label>;
            })}
          </div>
        </div>
        <div className="row">
          {f.kinds.includes("text") && <label className="fl" style={{ flex: 1 }}>Text model<input className="inp" value={f.model} onChange={(e) => setF({ ...f, model: e.target.value.trim() })} /></label>}
          {f.kinds.includes("image") && <label className="fl" style={{ flex: 1 }}>Image model<input className="inp" value={f.imageModel} onChange={(e) => setF({ ...f, imageModel: e.target.value.trim() })} /></label>}
          {f.kinds.includes("speech") && <label className="fl" style={{ flex: 1 }}>Voice model<input className="inp" value={f.speechModel} onChange={(e) => setF({ ...f, speechModel: e.target.value.trim() })} /></label>}
        </div>
        <details>
          <summary className="soft small" style={{ cursor: "pointer" }}>Advanced: address and daily limit</summary>
          <div className="row" style={{ marginTop: 8 }}>
            <label className="fl" style={{ flex: 2 }}>API address<input className="inp" value={f.baseUrl} onChange={(e) => setF({ ...f, baseUrl: e.target.value.trim() })} /></label>
            <label className="fl">Most calls a day (0 = no limit)<input className="inp" inputMode="numeric" style={{ width: 140 }} value={f.dailyCap} onChange={(e) => setF({ ...f, dailyCap: e.target.value.replace(/\D/g, "") })} /></label>
          </div>
        </details>
        <span className="soft small">Model names are suggestions. Providers rename models often, so check the name in your provider&apos;s dashboard, then press Test after adding.</span>
        <button className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }} disabled={busy} onClick={async () => {
          setBusy(true);
          const r = await addPoolKeyAction({ ...f, kinds: f.provider === "cloudflare" ? f.kinds.filter((k) => k !== "speech") : f.kinds, dailyCap: Number(f.dailyCap || 0), accountId: f.accountId || undefined, imageModel: f.imageModel || undefined, speechModel: f.speechModel || undefined });
          say(r, "Key added. Press Test to check it.");
          if (!("error" in r)) setF(blank(f.provider));
          setBusy(false);
        }}>Add key</button>
      </div>

      <div className="card stack" style={{ gap: 0 }}>
        <strong style={{ marginBottom: 8 }}>Your keys ({keys.length})</strong>
        {keys.length === 0 && <span className="soft">No keys yet. Until you add one, voice notes use the browser&apos;s own speech recognition, preview images use a free keyless service, and agents use the practice model.</span>}
        {keys.map((k) => (
          <div key={k.id} className="stack" style={{ gap: 6, borderTop: "1px solid var(--line)", padding: "12px 0" }}>
            <div className="row between">
              <span className="row" style={{ gap: 8 }}>
                <strong>{k.label}</strong>
                <span className="chip line">{presets[k.provider]?.name ?? k.provider} · ••••{k.last4}</span>
                {k.fromEnv && <span className="chip lilac">From environment</span>}
                {!k.enabled ? <span className="chip line">Off</span> : k.restingUntil ? <span className="chip sun">Resting until {new Date(k.restingUntil).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}</span> : <span className="chip mint">In rotation</span>}
              </span>
              <span className="soft small">Today: {k.today} calls{k.errorsToday ? `, ${k.errorsToday} failed` : ""}{k.avgMs ? ` · ${(k.avgMs / 1000).toFixed(1)} s average` : ""}</span>
            </div>
            <span className="soft small">{k.kinds.map((x) => KIND_LABEL[x]).join(", ")} · {[k.kinds.includes("text") && k.model, k.kinds.includes("image") && k.imageModel, k.kinds.includes("speech") && k.speechModel].filter(Boolean).join(" · ")}{k.dailyCap ? ` · limit ${k.dailyCap} a day` : ""}{k.lastError ? ` · last problem: ${k.lastError}` : ""}</span>
            <div className="row">
              <button className="btn btn-secondary btn-sm" disabled={busy} onClick={async () => { setBusy(true); setMsg({ ok: true, text: `Testing ${k.label}...` }); say(await testPoolKeyAction(k.id), "Works."); setBusy(false); }}>Test</button>
              {!k.fromEnv && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={async () => { setBusy(true); say(await updatePoolKeyAction(k.id, { enabled: !k.enabled }), k.enabled ? "Key switched off." : "Key back in rotation."); setBusy(false); }}>{k.enabled ? "Switch off" : "Switch on"}</button>}
              {!k.fromEnv && <button className="btn btn-ghost btn-sm" style={{ color: "var(--error)" }} disabled={busy} onClick={async () => { if (!confirm(`Delete "${k.label}"? This cannot be undone.`)) return; setBusy(true); say(await deletePoolKeyAction(k.id), "Key deleted."); setBusy(false); }}>Delete</button>}
              {k.fromEnv && <span className="soft small">Set in the server environment. Change it there.</span>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
