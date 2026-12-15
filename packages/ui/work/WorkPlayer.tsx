"use client";
/**
 * WorkPlayer: plays career agent scenes on a simulated work device. The same markup is a laptop on wide screens and a
 * phone on narrow ones (CSS container queries in work.css), so careers learners see office work the way they do it.
 * Events apply one at a time at human pace; captions say what is happening; the agent's activity (tools, mistakes,
 * approvals) shows in a side panel on the laptop and as a strip on the phone.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { WorkApp } from "@mafoh/career/agents";
import { APP_LABEL, type Hl, type WorkEvent, type WorkScene } from "@mafoh/career/types";

interface Mail { from: string; subject: string; body: string; tag?: { text: string; c: string } }
interface View {
  mails: Mail[]; open: number | null; seen: number[]; draft: { to?: string; text: string; subject?: string; sent: boolean } | null;
  doc: { k: "h" | "p" | "li"; text: string; hl?: Hl }[];
  cols: string[]; rows: { v: string; hl?: Hl }[][]; chart: { title: string; bars: [string, number][] } | null;
  msgs: { who: string; text: string; me?: boolean }[];
  slots: { day: number; start: number; len: number; title: string; c?: string }[];
  query: string; hits: { title: string; url: string; line: string }[];
  slides: { title: string; points: string[] }[];
  list: { title: string; sub: string; chip: string; c: string }[];
  log: { t: "tool" | "bad" | "wait" | "ok" | "done"; text: string }[];
  notif: { app: WorkApp; text: string } | null;
  /** Index (in the scene) of the last event, for the typing effect. */
  last: WorkEvent | null;
}

const empty = (): View => ({ mails: [], open: null, seen: [], draft: null, doc: [], cols: [], rows: [], chart: null, msgs: [], slots: [], query: "", hits: [], slides: [], list: [], log: [], notif: null, last: null });

function apply(v: View, e: WorkEvent): View {
  const n = { ...v, last: e, notif: e.t === "notif" ? { app: e.app, text: e.text } : null };
  switch (e.t) {
    case "mail": n.mails = [...v.mails, { from: e.from, subject: e.subject, body: e.body }]; break;
    case "label": n.mails = v.mails.map((m, i) => (i === e.i ? { ...m, tag: { text: e.tag, c: e.c } } : m)); break;
    case "open": n.open = e.i; n.seen = [...v.seen, e.i]; break;
    case "draft": n.draft = { to: e.to, text: e.text, subject: e.subject, sent: false }; break;
    case "sent": n.draft = v.draft ? { ...v.draft, sent: true } : null; n.log = [...v.log, { t: "ok", text: e.text }]; break;
    case "h": case "p": n.doc = [...v.doc, { k: e.t, text: e.text }]; break;
    case "li": n.doc = [...v.doc, { k: "li", text: e.text, hl: e.hl }]; break;
    case "sheet": n.cols = e.cols; n.rows = e.rows.map((r) => r.map((x) => ({ v: x }))); break;
    case "cell": {
      const rows = v.rows.map((r) => [...r]);
      while (rows.length <= e.r) rows.push(v.cols.map(() => ({ v: "" })));
      rows[e.r][e.c] = { v: e.v, hl: e.hl };
      n.rows = rows; break;
    }
    case "chart": n.chart = { title: e.title, bars: e.bars }; break;
    case "msg": n.msgs = [...v.msgs, { who: e.who, text: e.text, me: e.me }]; break;
    case "slot": n.slots = [...v.slots, { day: e.day, start: e.start, len: e.len, title: e.title, c: e.c }]; break;
    case "search": n.query = e.q; break;
    case "hit": n.hits = [...v.hits, { title: e.title, url: e.url, line: e.line }]; break;
    case "slide": n.slides = [...v.slides, { title: e.title, points: e.points }]; break;
    case "row": n.list = [...v.list, { title: e.title, sub: e.sub, chip: e.chip, c: e.c }]; break;
    case "tool": n.log = [...v.log, { t: "tool", text: e.text }]; break;
    case "bad": n.log = [...v.log, { t: "bad", text: e.text }]; break;
    case "wait": n.log = [...v.log, { t: "wait", text: e.text }]; break;
    case "ok": n.log = [...v.log, { t: "ok", text: e.text }]; break;
    case "done": n.log = [...v.log, { t: "done", text: e.text }]; break;
  }
  return n;
}

const textOf = (e: WorkEvent | null) => (e && (e.t === "draft" || e.t === "p" || e.t === "msg") ? e.text : "");
const delayOf = (e: WorkEvent) => {
  const t = textOf(e);
  if (t) return Math.min(4200, 900 + t.length * 22);
  if (e.t === "bad") return 2200;
  if (e.t === "wait" || e.t === "done") return 1700;
  if (e.t === "sheet" || e.t === "search") return 1400;
  return 1100;
};

/** Reveals text over time for the step that is playing now. */
function Typed({ text, ms, on }: { text: string; ms: number; on: boolean }) {
  const [n, setN] = useState(on ? 0 : text.length);
  useEffect(() => {
    if (!on) return;
    const t0 = Date.now();
    const id = setInterval(() => {
      const k = Math.min(text.length, Math.ceil(((Date.now() - t0) / ms) * text.length));
      setN(k);
      if (k >= text.length) clearInterval(id);
    }, 40);
    return () => clearInterval(id);
  }, [text, ms, on]);
  return <>{text.slice(0, on ? n : text.length)}{on && n < text.length && <i className="wk-caret" aria-hidden="true" />}</>;
}

const APP_ICON: Record<WorkApp, string> = {
  mail: "M4 6h16v12H4z M4 6l8 7 8-7", docs: "M7 3h7l4 4v14H7z M14 3v4h4 M9.5 12h6 M9.5 15.5h6", sheets: "M4 4h16v16H4z M4 9.5h16 M4 15h16 M10 4v16",
  chat: "M4 5h16v11H9l-5 4z", calendar: "M4 6h16v14H4z M4 10h16 M8 3v5 M16 3v5", web: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M3 12h18 M12 3c3 3.5 3 14.5 0 18 M12 3c-3 3.5-3 14.5 0 18",
  slides: "M3 5h18v11H3z M12 16v4 M8 20h8", list: "M5 6h14 M5 12h14 M5 18h14",
};
const AppIcon = ({ app }: { app: WorkApp }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d={APP_ICON[app]} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

/* ------------------------------------------------------------------ mail ------------------------------------------------------------------ */

const MI = {
  menu: "M4 7h16 M4 12h16 M4 17h16", search: "M11 5a6 6 0 1 0 0 12a6 6 0 1 0 0-12 M20 20l-4.5-4.5", pen: "M5 19l1-4L16 5l3 3L9 18z M14 7l3 3",
  inbox: "M4 13l2.5-7h11l2.5 7v6H4z M4 13h5l1 2h4l1-2h5", star: "M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z",
  clock: "M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16 M12 8v4l3 2", send: "M4 12l16-8-6 16-3-7z", file: "M7 3h7l4 4v14H7z M14 3v4h4",
  back: "M15 5l-7 7 7 7", archive: "M4 5h16v4H4z M5 9v10h14V9 M10 13h4", trash: "M5 7h14 M9 7V4h6v3 M7 7l1 13h8l1-13", unread: "M4 6h16v12H4z M4 6l8 7 8-7",
  label: "M4 5h10l6 7-6 7H4z", more: "M12 5v.01 M12 12v.01 M12 19v.01", reply: "M10 8L5 12l5 4 M5 12h9a5 5 0 0 1 5 5v1", fwd: "M14 8l5 4-5 4 M19 12h-9a5 5 0 0 0-5 5v1",
  box: "M5 5h14v14H5z", refresh: "M19 12a7 7 0 1 1-2-5 M19 4v4h-4", clip: "M8 12l6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l7-7",
};
const MIc = ({ d, size = 17 }: { d: keyof typeof MI; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d={MI[d]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
const AVC = ["#1A73E8", "#D93025", "#188038", "#E37400", "#9334E6", "#007B83", "#3949AB"];
const avc = (n: string) => AVC[[...n].reduce((h, c) => h + c.charCodeAt(0), 0) % AVC.length];
const TIMES = ["8:02 AM", "7:48 AM", "7:15 AM", "Yesterday", "Mon", "Fri"];

/**
 * A desktop mail client laid out the way Gmail and Outlook are (folders, toolbar, tabs, rows; opening a message replaces
 * the list; the reply box sits under the message), so what learners practise here is what they meet at work.
 */
function MailApp({ v, typing, typeMs, title }: { v: View; typing: boolean; typeMs: number; title: string }) {
  const m = v.open != null ? v.mails[v.open] : null;
  const unread = v.mails.filter((_, i) => !v.seen.includes(i)).length;
  const labels = [...new Map(v.mails.filter((x) => x.tag).map((x) => [x.tag!.text, x.tag!.c])).entries()];
  const d = v.draft;
  const typed = d ? <Typed key={d.text} text={d.text} ms={typeMs} on={typing && textOf(v.last) === d.text && !d.sent} /> : null;
  const composeBox = d && (
    <div className={`wm-compose${d.sent ? " sent" : ""}`}>
      <div className="wm-chead">{m ? <><MIc d="reply" size={15} /> Reply</> : "New message"}{d.sent && <span className="wm-sentok">Sent ✓</span>}</div>
      <div className="wm-cto"><span>To</span><b>{d.to ?? (m ? m.from : "")}</b></div>
      {!m && <div className="wm-cto"><span>Subject</span><b>{d.subject ?? title}</b></div>}
      <p className="wm-cbody">{typed}</p>
      <div className="wm-cbar"><span className={`wm-send${d.sent ? " done" : ""}`}><MIc d="send" size={14} /> {d.sent ? "Sent" : "Send"}</span><MIc d="clip" /><span className="wm-fmt">A</span><MIc d="trash" /></div>
    </div>
  );
  const folders: [keyof typeof MI, string, number | null][] = [["inbox", "Inbox", unread || null], ["star", "Starred", null], ["clock", "Snoozed", null], ["send", "Sent", d?.sent ? 1 : null], ["file", "Drafts", d && !d.sent ? 1 : null]];
  return (
    <div className="wk-mail">
      <div className="wm-top"><MIc d="menu" /><span className="wm-logo">Mail</span><span className="wm-search"><MIc d="search" size={15} /> Search mail</span><span className="wm-me">Me</span></div>
      <div className="wm-cols">
        <nav className="wm-side" aria-label="Mail folders">
          <span className="wm-new"><MIc d="pen" size={16} /> Compose</span>
          {folders.map(([ic, n, c]) => <span key={n} className={`wm-f${n === (m || v.mails.length || !d ? "Inbox" : "Drafts") ? " on" : ""}`}><MIc d={ic} size={15} /> {n}{c != null && <b>{c}</b>}</span>)}
          {labels.length > 0 && <span className="wm-lh">Labels</span>}
          {labels.map(([t, c]) => <span key={t} className="wm-f"><i className={`wm-dot ${c}`} /> {t}</span>)}
        </nav>
        <div className="wm-main">
          {m ? (
            <div className="wm-read">
              <div className="wm-tb"><MIc d="back" /><MIc d="archive" /><MIc d="trash" /><MIc d="unread" /><MIc d="label" /><span className="wm-sp" /><MIc d="more" /></div>
              <div className="wm-subj"><h4>{m.subject}</h4><span className="wm-chip">Inbox</span>{m.tag && <span className={`wk-tag ${m.tag.c}`}>{m.tag.text}</span>}</div>
              <div className="wm-from">
                <span className="wm-av" style={{ background: avc(m.from) }}>{m.from[0]?.toUpperCase()}</span>
                <span className="wm-who"><span><strong>{m.from}</strong><small>{TIMES[v.open ?? 0]}</small></span><small>to me ▾</small></span>
                <span className="wm-ics"><MIc d="star" /><MIc d="reply" /><MIc d="more" /></span>
              </div>
              <p className="wm-body">{m.body}</p>
              {composeBox ?? <div className="wm-btns"><span><MIc d="reply" size={15} /> Reply</span><span><MIc d="fwd" size={15} /> Forward</span></div>}
            </div>
          ) : d && !v.mails.length ? (
            <div className="wm-read">{composeBox}</div>
          ) : (
            <>
              <div className="wm-tb"><MIc d="box" size={15} /><MIc d="refresh" size={15} /><MIc d="more" size={15} /><span className="wm-sp" /><small>{v.mails.length ? `1–${v.mails.length} of ${v.mails.length}` : ""}</small></div>
              <div className="wm-tabs"><span className="on"><MIc d="inbox" size={15} /> Primary</span><span>Promotions</span><span>Updates</span></div>
              <ul className="wm-list" aria-label="Inbox">
                {v.mails.length === 0 && <li className="wm-empty">No new mail. You are all caught up.</li>}
                {v.mails.map((x, i) => (
                  <li key={i} className={v.seen.includes(i) ? "" : "unread"}>
                    <span className="wm-ck" aria-hidden="true" /><span className="wm-st"><MIc d="star" size={15} /></span>
                    <span className="wm-fr">{x.from}</span>
                    <span className="wm-sn">{x.tag && <span className={`wk-tag ${x.tag.c}`}>{x.tag.text}</span>}<b>{x.subject}</b><span> – {x.body}</span></span>
                    <span className="wm-tm">{TIMES[i] ?? "Mon"}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Screen({ app, v, typing, typeMs, title }: { app: WorkApp; v: View; typing: boolean; typeMs: number; title: string }) {
  const live = (e: WorkEvent | null, text: string) => typing && textOf(e) === text;
  if (app === "mail") return <MailApp v={v} typing={typing} typeMs={typeMs} title={title} />;
  if (app === "docs") return (
    <div className="wk-doc"><div className="wk-page">
      {v.doc.map((b, i) => b.k === "h" ? <h4 key={i}>{b.text}</h4> : b.k === "li" ? <p key={i} className={`wk-li ${b.hl ?? ""}`}>{b.text}</p>
        : <p key={i}><Typed text={b.text} ms={typeMs} on={i === v.doc.length - 1 && live(v.last, b.text)} /></p>)}
      {v.doc.length === 0 && <p className="wk-empty">Blank document</p>}
    </div></div>
  );
  if (app === "sheets") return (
    <div className="wk-sheet">
      {v.cols.length > 0 && (
        <div className="wk-grid-wrap">
          <table className="wk-grid">
            <thead><tr><th aria-hidden="true" />{v.cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
            <tbody>{v.rows.map((r, i) => <tr key={i}><th>{i + 2}</th>{v.cols.map((_, j) => <td key={j} className={r[j]?.hl ?? ""}>{r[j]?.v ?? ""}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      {v.chart && (
        <div className="wk-chart" role="img" aria-label={v.chart.title}>
          <span className="wk-ct">{v.chart.title}</span>
          {v.chart.bars.map(([l, n]) => { const max = Math.max(...v.chart!.bars.map((b) => b[1]), 1); return <div key={l} className="wk-bar"><span>{l}</span><b style={{ width: `${Math.max(2, (n / max) * 100)}%` }} /><em>{n}</em></div>; })}
        </div>
      )}
      {v.doc.length > 0 && <div className="wk-page small">{v.doc.map((b, i) => <p key={i} className={b.k === "li" ? `wk-li ${b.hl ?? ""}` : ""}>{b.text}</p>)}</div>}
      {v.cols.length === 0 && !v.chart && v.doc.length === 0 && <p className="wk-empty">Empty sheet</p>}
    </div>
  );
  if (app === "chat") return (
    <div className="wk-chat">
      {v.msgs.map((m, i) => <div key={i} className={`wk-bub${m.me ? " me" : ""}`}><span className="wk-who">{m.who}</span><Typed text={m.text} ms={typeMs} on={i === v.msgs.length - 1 && live(v.last, m.text)} /></div>)}
      {v.slots.length > 0 && <div className="wk-slotlist">{v.slots.map((s, i) => <span key={i} className={`wk-tag ${s.c ?? "lilac"}`}>{DAYS[s.day]} {s.start}:00 · {s.title}</span>)}</div>}
    </div>
  );
  if (app === "calendar") return (
    <div className="wk-cal">
      <div className="wk-days">{DAYS.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="wk-hours">
        {Array.from({ length: 10 }, (_, h) => <span key={h} className="wk-hr" style={{ top: `${h * 10}%` }}>{h + 8}</span>)}
        {v.slots.map((s, i) => (
          <span key={i} className={`wk-slot ${s.c ?? "lilac"}`} style={{ left: `calc(${s.day * 20}% + 2px)`, top: `${(s.start - 8) * 10}%`, height: `calc(${s.len * 10}% - 3px)` }}>{s.title}</span>
        ))}
      </div>
      {v.log.length === 0 && v.slots.length === 0 && <p className="wk-empty">Nothing booked</p>}
    </div>
  );
  if (app === "web") return (
    <div className="wk-web">
      <div className="wk-url">{v.query ? <>🔍 {v.query}</> : "Search the web"}</div>
      {v.hits.map((h, i) => <div key={i} className="wk-hit"><span className="wk-hurl">{h.url}</span><strong>{h.title}</strong><span>{h.line}</span></div>)}
    </div>
  );
  if (app === "slides") {
    const cur = v.slides[v.slides.length - 1];
    return (
      <div className="wk-slides">
        <div className="wk-slide">{cur ? <><strong>{cur.title}</strong><ul>{cur.points.map((p, i) => <li key={i}>{p}</li>)}</ul></> : <span className="wk-empty">New presentation</span>}</div>
        <div className="wk-thumbs">{v.slides.map((s, i) => <span key={i} className={i === v.slides.length - 1 ? "on" : ""}>{i + 1}. {s.title}</span>)}</div>
      </div>
    );
  }
  return (
    <ul className="wk-list">
      {v.list.map((r, i) => <li key={i}><span className="stack" style={{ gap: 2, minWidth: 0 }}><strong>{r.title}</strong><span className="soft small">{r.sub}</span></span><span className={`wk-chip ${r.c}`}>{r.chip}</span></li>)}
      {v.list.length === 0 && <li className="wk-empty">Nothing here yet</li>}
    </ul>
  );
}

const LOG_MARK = { tool: "⚙", bad: "✕", wait: "⏸", ok: "✓", done: "★" } as const;

export interface WorkPlayerProps {
  scenes: WorkScene[];
  agentName: string;
  /** Apps on the dock (the agent's apps first). */
  apps?: WorkApp[];
  company?: string;
  lowData?: boolean;
  /** Shown when every scene has played. */
  next?: { label: string; onClick: () => void };
  onEnd?: () => void;
}

export function WorkPlayer({ scenes, agentName, apps, company, lowData, next, onEnd }: WorkPlayerProps) {
  const [si, setSi] = useState(0);
  const [ei, setEi] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [fast, setFast] = useState(false);
  const [ended, setEnded] = useState(false);
  const ended1 = useRef(false);
  const sc = scenes[si];
  const view = useMemo(() => (sc ? sc.events.slice(0, ei).reduce(apply, empty()) : empty()), [sc, ei]);
  const cur = ei > 0 ? sc?.events[ei - 1] : null;
  const speed = fast || lowData ? 0.5 : 1;
  const typeMs = cur ? Math.max(300, (delayOf(cur) - 500) * speed) : 600;

  useEffect(() => {
    if (!playing || !sc) return;
    const atEnd = ei >= sc.events.length;
    const wait = atEnd ? 1500 : ei === 0 ? 500 : delayOf(sc.events[ei - 1]);
    const id = setTimeout(() => {
      if (!atEnd) { setEi(ei + 1); return; }
      if (si + 1 < scenes.length) { setSi(si + 1); setEi(0); return; }
      setPlaying(false); setEnded(true);
      if (!ended1.current) { ended1.current = true; onEnd?.(); }
    }, wait * speed);
    return () => clearTimeout(id);
  }, [playing, sc, si, ei, scenes.length, speed, onEnd]);

  if (!sc) return null;
  const dock = [...new Set<WorkApp>([...(apps ?? []), ...scenes.map((s) => s.app)])];
  const restart = () => { setSi(0); setEi(0); setEnded(false); setPlaying(true); };
  const go = (i: number) => { setSi(i); setEi(0); setEnded(false); setPlaying(true); };
  const total = scenes.reduce((t, s) => t + s.events.length, 0);
  const doneN = scenes.slice(0, si).reduce((t, s) => t + s.events.length, 0) + ei;
  const lastLog = view.log[view.log.length - 1];
  const caption = ended ? "Finished. Explore any screen below, or watch again." : cur?.cap ?? `${APP_LABEL[sc.app]}: ${sc.title}`;
  const failed = cur?.t === "bad";

  return (
    <div className="wk">
      <div className="wk-dev">
        <div className="wk-screen">
          <div className="wk-top">
            <span className="wk-dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="wk-title"><AppIcon app={sc.app} /> {APP_LABEL[sc.app]} · {sc.title}</span>
            <span className="wk-co">{company}</span>
          </div>
          <div className="wk-body">
            <nav className="wk-rail" aria-label="Apps">
              {dock.map((a) => {
                const idx = scenes.findIndex((s) => s.app === a);
                return (
                  <button key={a} type="button" className={a === sc.app ? "on" : ""} disabled={idx < 0} onClick={() => idx >= 0 && go(idx)} aria-label={APP_LABEL[a]} aria-current={a === sc.app}>
                    <AppIcon app={a} /><span>{APP_LABEL[a]}</span>
                  </button>
                );
              })}
            </nav>
            <main className="wk-main" aria-live="polite">
              {sc.sub && <span className="wk-sub">{sc.sub}</span>}
              <Screen app={sc.app} v={view} typing={playing} typeMs={typeMs} title={sc.title} />
              {view.notif && <div className="wk-notif"><AppIcon app={view.notif.app} /> {view.notif.text}</div>}
            </main>
            <aside className="wk-agent" aria-label={`${agentName}'s activity`}>
              <span className="wk-ah"><i className="wk-av" aria-hidden="true">{agentName[0]}</i> {agentName} · AI agent</span>
              <ol>
                {view.log.map((l, i) => <li key={i} className={`wk-log ${l.t}`}><b aria-hidden="true">{LOG_MARK[l.t]}</b><span>{l.text}</span></li>)}
                {view.log.length === 0 && <li className="wk-log idle"><b aria-hidden="true">…</b><span>Working</span></li>}
              </ol>
            </aside>
            {lastLog && <div className={`wk-strip ${lastLog.t}`} aria-hidden="true"><b>{LOG_MARK[lastLog.t]}</b> {lastLog.text}</div>}
          </div>
        </div>
        <div className="wk-base" aria-hidden="true" />
      </div>
      <p className={`wk-cap${failed ? " bad" : ""}`} role="status">{caption}</p>
      <div className="wk-prog" aria-hidden="true"><b style={{ width: `${Math.round((doneN / Math.max(1, total)) * 100)}%` }} /></div>
      <div className="wk-ctl">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => (ended ? restart() : setPlaying(!playing))}>{ended ? "Watch again" : playing ? "Pause" : "Play"}</button>
        <button type="button" className="btn btn-ghost btn-sm" aria-pressed={fast} onClick={() => setFast(!fast)}>{fast ? "Normal speed" : "Faster"}</button>
        <span className="wk-scenes" role="group" aria-label="Screens">
          {scenes.map((s, i) => <button key={i} type="button" className={i === si ? "on" : ""} onClick={() => go(i)} aria-label={`Screen ${i + 1}: ${APP_LABEL[s.app]}, ${s.title}`}>{i + 1}</button>)}
        </span>
      </div>
      {ended && next && <button type="button" className="btn btn-primary btn-block" onClick={next.onClick}>{next.label}</button>}
    </div>
  );
}
