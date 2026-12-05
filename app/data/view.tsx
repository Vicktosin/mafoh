"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon, Logo } from "@mafoh/ui";
import { BackLink } from "@mafoh/ui/prefs";
import { confirmPricesAction, saveInfoAction, uploadAction } from "../actions/data";

type Item = { n: string; p: number; stock?: number };
interface FileRow { id: string; kind: string; name: string; status: string; extracted: { items?: Item[]; records?: number } | null }

const CARDS: [string, string, string, string][] = [
  ["prices", "Price list and products", "Photo, PDF or spreadsheet. We read the items and prices for you.", "image/*,.pdf,.xlsx,.csv"],
  ["photos", "Product photos", "Your agents use them in posts and on your website.", "image/*"],
  ["sales", "Sales records", "A spreadsheet or exported orders from the last few months.", ".xlsx,.csv,.pdf,image/*"],
  ["customers", "Customer list", "Export your WhatsApp contacts or a spreadsheet of customers.", ".csv,.vcf,.xlsx,.txt"],
  ["staff", "Staff list", "Names, roles and usual working days.", ".xlsx,.csv,.pdf,image/*"],
  ["receipts", "Expenses and receipts", "Photos of receipts or a spreadsheet of costs.", "image/*,.pdf,.xlsx,.csv"],
  ["policies", "Policies and common questions", "Delivery, returns, refunds, and what customers ask most.", ".pdf,.docx,.txt,image/*"],
];

const statusText = (f: FileRow) =>
  f.status === "needs_review" ? `Read ${f.extracted?.items?.length ?? 0} items with prices. Check them below`
  : f.status === "confirmed" ? (f.extracted?.records != null ? `${f.extracted.records} records read` : "Added")
  : f.status === "failed" ? "We could not read this file. Try a spreadsheet or CSV, or type your prices below"
  : "Saved. We read photos and PDFs once AI reading is switched on";

export function DataView({ onboarding, bizName, files, items: start, info: info0 }: { onboarding: boolean; bizName: string; files: FileRow[]; items: Item[]; info: { hours: string; delivery: string; fee: number; returns: string } }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>(start);
  const [info, setInfo] = useState(info0);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [review, setReview] = useState<{ fileId: string; items: Item[] } | null>(() => {
    const f = files.find((x) => x.status === "needs_review" && x.extracted?.items?.length);
    return f ? { fileId: f.id, items: f.extracted!.items! } : null;
  });
  const done = new Set(files.filter((f) => f.status !== "failed").map((f) => f.kind));

  const upload = async (kind: string, list: FileList | null) => {
    if (!list?.length) return;
    setBusy(kind); setMsg((m) => ({ ...m, [kind]: "" }));
    // One file per request keeps each upload small and resumable on weak networks.
    for (const [i, f] of [...list].entries()) {
      if (f.size > 10 * 1024 * 1024) { setMsg((m) => ({ ...m, [kind]: `${f.name} is bigger than 10 MB.` })); continue; }
      setMsg((m) => ({ ...m, [kind]: list.length > 1 ? `Uploading ${i + 1} of ${list.length}...` : "" }));
      const fd = new FormData();
      fd.set("kind", kind);
      fd.append("file", f);
      const r = await uploadAction(fd).catch(() => ({ error: "Upload failed. Check your connection and try again." }));
      if ("error" in r) { setMsg((m) => ({ ...m, [kind]: r.error ?? "" })); break; }
      const pr = r.files?.find((x) => x.status === "needs_review");
      if (pr) setReview({ fileId: pr.id, items: (pr.extracted as { items: Item[] }).items });
      if (i === list.length - 1) setMsg((m) => ({ ...m, [kind]: "" }));
    }
    setBusy(null);
    router.refresh();
  };
  const savePrices = async (list: Item[], fileId?: string) => {
    setBusy("prices-save");
    const r = await confirmPricesAction(list.filter((x) => x.n.trim() && x.p > 0), fileId);
    setBusy(null);
    setMsg((m) => ({ ...m, prices: "error" in r ? r.error ?? "" : "Saved. Your agents now use these prices." }));
    if (!("error" in r)) { if (fileId) { setItems(review?.items ?? list); setReview(null); } router.refresh(); }
  };
  const setItem = (j: number, p: Partial<Item>) => setItems((x) => x.map((it, i) => (i === j ? { ...it, ...p } : it)));

  return (
    <>
      <div className="row between">{onboarding ? <Logo /> : <BackLink href="/sims" />}<span className={`chip ${done.size ? "mint" : "line"}`}>{done.size} of {CARDS.length} added</span></div>
      <div className="stack" style={{ gap: 4 }}>
        <span className="over coral">Your business data</span>
        <h1 style={{ fontSize: 28 }}>Bring in {bizName}</h1>
        <p className="soft">The more your agents know, the better they work. Upload what you have now; you can add the rest anytime.</p>
      </div>

      {review && (
        <div className="card stack" style={{ gap: 10, border: "2px solid var(--coral)" }}>
          <strong>Check the prices we read</strong>
          <span className="soft small">Fix anything we read wrongly, then save.</span>
          {review.items.map((it, j) => (
            <div key={j} className="row nowrap" style={{ gap: 8 }}>
              <input className="inp" aria-label="Item name" style={{ flex: "2 1 0" }} value={it.n} onChange={(e) => setReview({ ...review, items: review.items.map((x, i) => (i === j ? { ...x, n: e.target.value } : x)) })} />
              <input className="inp" aria-label="Price in naira" inputMode="numeric" style={{ flex: "1 1 0" }} value={it.p} onChange={(e) => setReview({ ...review, items: review.items.map((x, i) => (i === j ? { ...x, p: +e.target.value.replace(/\D/g, "") } : x)) })} />
            </div>
          ))}
          <div className="row"><button className="btn btn-primary btn-sm" disabled={busy != null} onClick={() => savePrices(review.items, review.fileId)}>These are right, use them</button><button className="btn btn-ghost btn-sm" onClick={() => setReview(null)}>Not now</button></div>
        </div>
      )}

      <div className="stack" style={{ gap: 10 }}>
        {CARDS.map(([k, t, d, acc]) => {
          const fs = files.filter((f) => f.kind === k);
          return (
            <div key={k} className="card stack" style={{ gap: 8, padding: 16 }}>
              <div className="row between nowrap" style={{ alignItems: "flex-start" }}>
                <span className="stack" style={{ gap: 2, minWidth: 0 }}><strong>{t}</strong><span className="soft small">{d}</span></span>
                {done.has(k) && <span className="chip mint"><Icon name="check" /> Added</span>}
              </div>
              {fs.slice(0, 3).map((f) => <span key={f.id} className="small" style={{ fontWeight: 600, color: f.status === "failed" ? "var(--error)" : "var(--mint-ink)" }}>{f.name} · {statusText(f)}</span>)}
              <label className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start", cursor: "pointer" }}>
                {busy === k ? "Uploading..." : fs.length ? "Add more" : "Upload"}
                <input type="file" hidden accept={acc} multiple={k === "photos" || k === "receipts"} onChange={(e) => upload(k, e.target.files)} disabled={busy != null} />
              </label>
              {msg[k] && <span className="err" role="alert">{msg[k]}</span>}
            </div>
          );
        })}
      </div>

      <div className="card stack" style={{ gap: 10 }}>
        <strong>Check your price list</strong>
        <span className="soft small">Name · price (₦) · stock. Fix anything we read wrongly.</span>
        {items.map((it, j) => (
          <div key={j} className="row nowrap" style={{ gap: 8 }}>
            <input className="inp" aria-label="Item name" style={{ flex: "2 1 0" }} value={it.n} onChange={(e) => setItem(j, { n: e.target.value })} />
            <input className="inp" aria-label="Price in naira" inputMode="numeric" style={{ flex: "1 1 0" }} value={it.p || ""} onChange={(e) => setItem(j, { p: +e.target.value.replace(/\D/g, "") })} />
            <input className="inp" aria-label="Stock" inputMode="numeric" style={{ flex: ".7 1 0" }} value={it.stock ?? ""} onChange={(e) => setItem(j, { stock: +e.target.value.replace(/\D/g, "") })} />
          </div>
        ))}
        <div className="row">
          <button className="btn btn-ghost btn-sm" onClick={() => setItems((x) => [...x, { n: "New item", p: 1000, stock: 5 }])}>Add an item</button>
          <button className="btn btn-primary btn-sm" disabled={busy != null} onClick={() => savePrices(items)}>Save my prices</button>
        </div>
        {msg.prices && <span className="small" role="status" style={{ fontWeight: 600 }}>{msg.prices}</span>}
      </div>

      <div className="card stack" style={{ gap: 12 }}>
        <strong>How you work</strong>
        <label className="fl">Opening hours<input className="inp" value={info.hours} onChange={(e) => setInfo({ ...info, hours: e.target.value })} /></label>
        <label className="fl">Delivery<input className="inp" value={info.delivery} onChange={(e) => setInfo({ ...info, delivery: e.target.value })} /></label>
        <label className="fl">Delivery fee (₦)<input className="inp" inputMode="numeric" value={info.fee} onChange={(e) => setInfo({ ...info, fee: +e.target.value.replace(/\D/g, "") })} /></label>
        <label className="fl">Returns and refunds<input className="inp" value={info.returns} onChange={(e) => setInfo({ ...info, returns: e.target.value })} /></label>
        <button className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-start" }} disabled={busy != null} onClick={async () => { setBusy("info"); const r = await saveInfoAction(info); setBusy(null); setMsg((m) => ({ ...m, info: "error" in r ? r.error ?? "" : "Saved." })); }}>Save</button>
        {msg.info && <span className="small" role="status" style={{ fontWeight: 600 }}>{msg.info}</span>}
      </div>

      <div className="card row nowrap" style={{ opacity: 0.75, gap: 12 }}><Icon name="clock" size={22} /><span><strong>Connect your POS, bank or online store</strong><br /><span className="soft small">Coming later, so your data stays up to date by itself.</span></span></div>
      <p className="soft small">Your data is encrypted, never used to train AI, and you can delete it in one tap from your profile.</p>
      {onboarding && <Link className="btn btn-primary btn-block" href="/reassure" style={{ maxWidth: 420, alignSelf: "center" }}>{done.size ? "Continue" : "Skip for now"}</Link>}
    </>
  );
}
