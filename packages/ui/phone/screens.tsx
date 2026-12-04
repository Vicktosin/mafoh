"use client";
import type { ReactNode } from "react";
import type { PhoneEvent, Post, Scene } from "@mafoh/simulation/types";
import { APPS, DOCK, appKey, type ScreenAppId } from "./apps";
import { AppIcon, BubbleIcon, Chev, HeartIcon, PostTile, StatusBar, Typed, naira, usePhone } from "./pieces";

type E<T extends PhoneEvent["t"]> = Extract<PhoneEvent, { t: T }>;
const txt = (e: PhoneEvent) => ("text" in e && typeof e.text === "string" ? e.text : "");

/** One scene screen (prototype renderSeg). `evs` are the events shown so far. */
export function SceneView({ seg, s, evs, live }: { seg: Scene; s: number; evs: PhoneEvent[]; live: boolean }) {
  switch (seg.app) {
    case "chat": return <ChatScreen seg={seg} s={s} evs={evs} live={live} />;
    case "call": return <CallScreen seg={seg} evs={evs} live={live} />;
    case "feed": return seg.mode === "compose" ? <ComposeScreen seg={seg} evs={evs} /> : <PostScreen seg={seg} evs={evs} />;
    case "browser": return <BrowserScreen seg={seg} evs={evs} />;
    case "list": return <ListApp seg={seg} evs={evs} />;
    case "mail": return <MailScreen seg={seg} evs={evs} live={live} />;
    case "lock": return <LockScreen evs={evs} />;
    case "dash": return <DashScreen seg={seg} evs={evs} />;
    case "studio": return <StudioScreen seg={seg} s={s} evs={evs} live={live} />;
    default: return <div className="app lsx"><StatusBar /></div>;
  }
}

function ChatScreen({ seg, s, evs, live }: { seg: Scene; s: number; evs: PhoneEvent[]; live: boolean }) {
  const { agentName, typing, lowData } = usePhone();
  const th = seg.theme ?? "wa";
  const last = evs[evs.length - 1];
  const isTyping = live && last?.t === "typing";
  const agentSide = seg.title === agentName;
  const shown = evs.map((e, i) => [e, i] as const).filter(([e]) => e.t !== "typing" && e.t !== "notif");
  return (
    <div className={`app chat-${th}`}>
      <div className="ch-head">
        <StatusBar dark={th === "wa"} />
        <div className="ch-bar">
          <Chev />
          <span className="ch-av">{(seg.title[0] ?? "?").toUpperCase()}</span>
          <span className="ch-who"><strong>{seg.title}</strong><span>{isTyping && agentSide ? "typing..." : seg.sub ?? "online"}</span></span>
        </div>
      </div>
      <div className="ph-body ch-body">
        {shown.map(([e, i]) => {
          const t = txt(e);
          if (e.t === "in") return <div key={i} className="mb in">{e.who && <b>{e.who}</b>}{t}<i>9:{41 + (t.length % 15)}</i></div>;
          if (e.t === "out") {
            const active = !!typing && typing.s === s && typing.e === i;
            return (
              <div key={i} className="mb out">
                <Typed key={active ? "typing" : "shown"} text={t} active={active} delay={typing?.delay ?? 0} dur={typing?.dur ?? 0} lowData={lowData} />
                <i>9:{42 + (t.length % 15)} {th === "wa" ? "✓✓" : ""}</i>
              </div>
            );
          }
          if (e.t === "note") return <div key={i} className="cnote">{t}</div>;
          if (e.t === "bad") return <div key={i} className="cnote bad">{t}</div>;
          if (e.t === "tool") return <div key={i} className={`ctool${e.ok ? "" : " bad"}`}>{t}</div>;
          if (e.t === "doc") return <div key={i} className="mb out cdoc"><strong>{e.title}</strong>{e.lines.map((l, j) => <span key={j}>{l}</span>)}</div>;
          return null;
        })}
        {isTyping && <div className={`mb ${agentSide ? "in" : "out"} dots`}><i /><i /><i /></div>}
      </div>
      <div className="ch-input"><span>Message</span><span className="mic" /></div>
    </div>
  );
}

function CallScreen({ seg, evs, live }: { seg: Scene; evs: PhoneEvent[]; live: boolean }) {
  const { agentName } = usePhone();
  const says = evs.filter((e): e is E<"say"> | E<"bad"> => e.t === "say" || e.t === "bad");
  const secs = says.length * 9;
  return (
    <div className="app call">
      <StatusBar dark />
      <Chev light cls="call-back" />
      <div className="call-top">
        <span className="call-tag">AI call by {agentName}</span>
        <span className={`call-av${live ? " pulse" : ""}`}>{seg.title[0]}</span>
        <strong>{seg.title}</strong>
        <span>{seg.sub ?? ""} · 0:{String(secs).padStart(2, "0")}</span>
      </div>
      <div className="ph-body call-caps">
        {says.map((e, i) =>
          e.t === "bad" ? <div key={i} className="cnote bad">{e.text}</div> : <p key={i} className={e.who === seg.title ? "them" : "me"}><b>{e.who}</b>{e.text}</p>,
        )}
      </div>
      <div className="call-btns" aria-hidden="true"><span /><span /><span className="end" /></div>
    </div>
  );
}

const handleOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16);

function ComposeScreen({ seg, evs }: { seg: Scene; evs: PhoneEvent[] }) {
  const parts = evs.filter((e): e is E<"compose"> => e.t === "compose").map((e) => e.part);
  const p = (evs.find((e): e is E<"compose"> => e.t === "compose")?.post) ?? seg.post;
  return (
    <div className="app feed">
      <StatusBar />
      <div className="fd-head"><Chev /><strong>New post</strong><span className={`fd-share${parts.includes("share") ? " on" : ""}`}>{parts.includes("share") ? "Posted" : "Share"}</span></div>
      <div className="ph-body">
        <div className={`fd-tile${parts.includes("design") ? "" : " ghost"}`}>{p && (parts.includes("tile") || parts.includes("design")) ? <PostTile p={p} big /> : null}</div>
        <div className="fd-cap">{parts.includes("caption") && p ? p.caption : <span style={{ color: "#999" }}>Write a caption...</span>}</div>
        {evs.filter((e): e is E<"bad"> => e.t === "bad").map((e, i) => <div key={i} className="cnote bad" style={{ margin: "6px auto" }}>{e.text}</div>)}
      </div>
    </div>
  );
}

function PostScreen({ seg, evs }: { seg: Scene; evs: PhoneEvent[] }) {
  const { biz } = usePhone();
  const p = seg.post;
  const likes = Math.max(0, ...evs.filter((e): e is E<"like"> => e.t === "like").map((e) => e.n));
  const cm = evs.filter((e): e is E<"comment"> | E<"reply"> | E<"bad"> => e.t === "comment" || e.t === "reply" || e.t === "bad");
  const h = handleOf(biz.name);
  return (
    <div className="app feed">
      <StatusBar />
      <div className="fd-head"><Chev /><strong>{h}</strong><span>⋯</span></div>
      <div className="ph-body">
        <div className="fd-user"><span className="ig-av sm">{biz.name[0]}</span><strong>{h}</strong></div>
        {p && <PostTile p={p} big />}
        <div className="fd-act"><HeartIcon /><strong>{likes.toLocaleString("en-NG")}</strong><BubbleIcon /><strong>{cm.filter((c) => c.t === "comment").length}</strong></div>
        {p && <div className="fd-cap"><strong>{h}</strong> {p.caption}</div>}
        {cm.map((c, i) => (c.t === "bad" ? <div key={i} className="cnote bad" style={{ margin: "4px auto" }}>{c.text}</div> : <div key={i} className={`fd-cm${c.t === "reply" ? " rep" : ""}`}><strong>{c.c.n}</strong> {c.c.t}</div>))}
      </div>
    </div>
  );
}

const PAL: [string, string][] = [["#FF5B3A", "#FFFFFF"], ["#1A1B3A", "#FFC53D"], ["#1FC28B", "#0B2B20"], ["#B9A7FF", "#1A1B3A"], ["#FFC53D", "#1A1B3A"], ["#FFF1E6", "#C7381A"]];

function BrowserScreen({ seg, evs }: { seg: Scene; evs: PhoneEvent[] }) {
  const { biz, act } = usePhone();
  const done = evs.filter((e): e is E<"section"> => e.t === "section").map((e) => e.sec);
  const tap = evs.some((e) => e.t === "tap");
  const S: Record<string, ReactNode> = {
    hero: <div className="site-hero"><span className="small" style={{ fontWeight: 700, opacity: 0.85 }}>{biz.typeLabel} · Same-day delivery</span><strong className="disp" style={{ fontSize: 24, color: "#fff" }}>{biz.name}</strong><span className="small">Quality you can trust, delivered to your door.</span></div>,
    products: <div className="site-sec"><strong>Our best sellers</strong><div className="site-grid">{biz.items.slice(0, 4).map((x, j) => <div className="site-card" key={j}><div className="site-img" style={{ background: PAL[j % PAL.length][0], color: PAL[j % PAL.length][1] }}>{x.n.split(" (")[0]}</div><span className="small" style={{ fontWeight: 700 }}>{x.n}</span><span className="small">{naira(x.p)}</span></div>)}</div></div>,
    reviews: <div className="site-sec"><strong>What customers say</strong><span className="small">&quot;Fast delivery and good prices.&quot; · Aisha</span><span className="small">&quot;They answered me at night!&quot; · Emeka</span></div>,
    order: <div className="site-sec" style={{ alignItems: "flex-start" }}><button type="button" className={`site-btn${tap ? " tap" : ""}`} onClick={() => act("open:chats")}>Order on WhatsApp</button></div>,
    footer: <div className="site-sec site-foot"><span className="small">{biz.hours}</span><span className="small">{biz.delivery}</span></div>,
  };
  return (
    <div className="app browser">
      <StatusBar />
      <div className="br-bar"><Chev /><span className="br-url">{seg.title}</span></div>
      <div className="ph-body br-page">
        {done.length ? done.map((d, i) => <div key={i} className="br-sec">{S[d]}</div>) : <div className="br-empty">Building your website...</div>}
        {evs.filter((e): e is E<"bad"> => e.t === "bad").map((e, i) => <div key={i} className="cnote bad" style={{ margin: "6px auto" }}>{e.text}</div>)}
      </div>
    </div>
  );
}

function ListApp({ seg, evs }: { seg: Scene; evs: PhoneEvent[] }) {
  return (
    <div className="app list">
      <div style={{ background: seg.color ?? "#3C2E8A" }}>
        <StatusBar dark />
        <div className="ls-head"><Chev light /><strong>{seg.title}</strong><span>{seg.sub ?? ""}</span></div>
      </div>
      <div className="ph-body ls-body">
        {evs.map((e, i) =>
          e.t === "row" ? (
            <div key={i} className="ls-row"><span className={`ls-dot ${e.row.c}`} /><span className="ls-t"><strong>{e.row.title}</strong><span>{e.row.sub}</span></span><span className={`ls-chip ${e.row.c}`}>{e.row.chip}</span></div>
          ) : e.t === "bad" ? <div key={i} className="cnote bad">{e.text}</div> : null,
        )}
      </div>
    </div>
  );
}

function MailScreen({ seg, evs, live }: { seg: Scene; evs: PhoneEvent[]; live: boolean }) {
  const { agentName } = usePhone();
  const typing = live && evs[evs.length - 1]?.t === "typing";
  return (
    <div className="app mailx">
      <StatusBar />
      <div className="mx-head"><Chev /><span>Inbox</span></div>
      <div className="ph-body mx-body">
        <h3 className="mx-subj">{seg.title}</h3>
        {evs.map((e, i) => {
          if (e.t === "bad") return <div key={i} className="cnote bad">{e.text}</div>;
          if (e.t !== "in" && e.t !== "out") return null;
          const out = e.t === "out";
          return (
            <div key={i} className={`mx-card ${e.t}`}>
              <div className="mx-from">
                <span className="lx-av" style={{ width: 30, height: 30, fontSize: 12, ...(out ? { background: "#FF5B3A", color: "#fff" } : {}) }}>{(e.who ?? "?")[0]}</span>
                <span><strong>{e.who ?? ""}</strong><small>{out ? `to ${seg.sub ?? ""} · sent by your agent` : "to me"}</small></span>
              </div>
              <p>{e.text}</p>
            </div>
          );
        })}
        {typing && (
          <div className="mx-card out">
            <div className="mx-from"><span className="lx-av" style={{ width: 30, height: 30, fontSize: 12, background: "#FF5B3A", color: "#fff" }}>{agentName[0]}</span><span><strong>{agentName}</strong><small>writing a reply...</small></span></div>
            <div className="mb dots" style={{ boxShadow: "none", background: "none", padding: "4px 0" }}><i /><i /><i /></div>
          </div>
        )}
      </div>
    </div>
  );
}

const LOCK_TIMES = ["8:12", "9:41", "1:05", "4:30", "7:18", "11:02", "8:45"];
function LockScreen({ evs }: { evs: PhoneEvent[] }) {
  const ns = evs.filter((e): e is E<"notif2"> => e.t === "notif2");
  const day = ns[ns.length - 1]?.day ?? 1;
  return (
    <div className="app home lock">
      <StatusBar dark />
      <div className="hs-clock"><small style={{ fontSize: 12 }}>Day {day} of 7</small><span>{LOCK_TIMES[day - 1] ?? "9:41"}</span></div>
      <div className="lk-bar"><i style={{ width: `${Math.round((day / 7) * 100)}%` }} /></div>
      <div className="ph-body lk-list">
        {ns.slice().reverse().map((e, i) => (
          <div key={ns.length - i} className="lk-n"><span className="lk-ic"><AppIcon id={appKey(e.app)} /></span><span className="lk-t"><strong>{e.app}</strong><span>{e.text}</span></span><span className="lk-d">Day {e.day}</span></div>
        ))}
      </div>
    </div>
  );
}

export function fmtStat(st: [string, number, string]): string {
  const [, v, u] = st;
  switch (u) {
    case "₦": return naira(v);
    case "hrs": return `${v} hrs`;
    case "%": return `${v}%`;
    case "+": return `+${v}`;
    case "+%": return `+${v}%`;
    case "₦/wk": return `${naira(v)}/wk`;
    case "/7": return `${v} of 7`;
    default: return Number(v).toLocaleString("en-NG");
  }
}

function DashScreen({ seg, evs }: { seg: Scene; evs: PhoneEvent[] }) {
  const { act } = usePhone();
  const shown = evs.filter((e): e is E<"stat"> => e.t === "stat").map((e) => e.i);
  const ch = evs.some((e) => e.t === "chart");
  const chart = seg.chart ?? [];
  const mx = Math.max(...chart, 1);
  return (
    <div className="app dash">
      <StatusBar dark />
      <div className="ds-head"><Chev light /><span className="over" style={{ color: "#FFC53D" }}>Mafoh · results</span><strong>{seg.title}</strong></div>
      <div className="ph-body ds-body">
        <div className="ds-grid">
          {(seg.stats ?? []).map((st, i) => (
            <div key={i} className={`ds-tile${shown.includes(i) ? " on" : ""}`}><span>{st[0]}</span><strong>{shown.includes(i) ? fmtStat(st) : "..."}</strong></div>
          ))}
        </div>
        <div className="ds-chart">
          <span>Orders and activity, day by day</span>
          <div className="ds-bars">{chart.map((v, i) => <i key={i} style={{ height: `${ch ? Math.round((v / mx) * 100) : 4}%` }} />)}</div>
          <div className="ds-days">{["M", "T", "W", "T", "F", "S", "S"].map((x, i) => <span key={i}>{x}</span>)}</div>
        </div>
        <button type="button" className="ds-all" onClick={() => act("open:notifs")}>See all notifications</button>
      </div>
    </div>
  );
}

function StudioResult({ e, live }: { e: E<"result">; live: boolean }) {
  const { biz } = usePhone();
  if (e.kind === "image" && e.post) return <div className="sd-res"><div className="sd-img"><PostTile p={e.post} big /></div><div className="sd-acts"><span>Square post</span><span>1080 × 1080</span></div></div>;
  if (e.kind === "video" && e.post)
    return (
      <div className="sd-res">
        <div className={`sd-vid${live ? " run" : ""}`}>
          <div className="sd-vin"><PostTile p={e.post} big /></div>
          <span className="sd-play"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="#fff" /></svg></span>
          <span className="sd-dur">0:15</span>
          <span className="sd-bar"><i /></span>
        </div>
        <div className="sd-acts"><span>Vertical video</span><span>15 seconds · music added</span></div>
      </div>
    );
  if (e.kind === "book")
    return (
      <div className="sd-res">
        <div className="sd-books">
          {["PDF", "EPUB"].map((f, j) => (
            <div key={f} className="sd-book" style={{ background: j ? "#1A1B3A" : "#FF5B3A" }}><span className="sd-bf">{f}</span><strong>{e.title ?? "Catalogue"}</strong><span>{biz.name}</span><small>{j ? "For phone readers" : "12 pages · print ready"}</small></div>
          ))}
        </div>
        <div className="sd-acts"><span>PDF and EPUB</span><span>Saved to Files</span></div>
      </div>
    );
  return null;
}

function StudioScreen({ seg, s, evs, live }: { seg: Scene; s: number; evs: PhoneEvent[]; live: boolean }) {
  const { agentName, typing, lowData } = usePhone();
  const last = evs[evs.length - 1];
  return (
    <div className="app studio">
      <StatusBar dark />
      <div className="sd-top"><Chev /><strong>Studio</strong><span className="sd-mode">{seg.sub ?? "Create"}</span></div>
      <div className="sd-tabs">{["Image", "Video", "Book"].map((t) => <span key={t} className={(seg.sub ?? "").startsWith(t) ? "on" : undefined}>{t}</span>)}</div>
      <div className="ph-body sd-body">
        {evs.length === 0 && <div className="sd-empty"><span>What should we make today</span></div>}
        {evs.map((e, i) => {
          const isLast = i === evs.length - 1;
          if (e.t === "prompt") {
            const active = !!typing && typing.s === s && typing.e === i;
            return <div key={i} className="sd-me"><b>{agentName}</b><Typed key={active ? "typing" : "shown"} text={e.text} active={active} delay={typing?.delay ?? 0} dur={typing?.dur ?? 0} lowData={lowData} /></div>;
          }
          if (e.t === "gen") return isLast && live ? <div key={i} className="sd-gen"><div className="sd-shim" /><span>{e.label || "Creating"}</span></div> : null;
          if (e.t === "result") return <StudioResult key={i} e={e} live={live && isLast} />;
          if (e.t === "done") return <div key={i} className="sd-done"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="#1FC28B" strokeWidth="2.6" strokeLinecap="round" /></svg>{e.text}</div>;
          if (e.t === "bad") return <div key={i} className="cnote bad">{e.text}</div>;
          return null;
        })}
      </div>
      <div className="sd-in">
        <span>{live && last?.t === "prompt" ? last.text.slice(0, 38) + "…" : "Describe what to make"}</span>
        <i><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></svg></i>
      </div>
    </div>
  );
}

/** Home screen with every app, badges and the dock. `tapId` marks the icon the agent is about to tap. */
export function HomeScreen({ tapId, badges }: { tapId?: ScreenAppId | null; badges?: Partial<Record<string, number>> | null }) {
  const { act, biz } = usePhone();
  const target = tapId === "dms" ? "social" : tapId;
  const app = (id: ScreenAppId, label: boolean, key: string) => (
    <button key={key} type="button" className="hs-app" onClick={() => act(`open:${id}`)} aria-label={APPS.find((a) => a.id === id)?.name ?? id}>
      <AppIcon id={id} cls={target === id && label ? "tapping" : ""} />
      {badges?.[id] ? <span className="hs-badge">{badges[id]}</span> : null}
      {label && <span className="hs-lbl">{APPS.find((a) => a.id === id)?.name}</span>}
    </button>
  );
  return (
    <div className="app home">
      <StatusBar dark />
      <div className="hs-clock"><span>9:41</span><small>{biz.name}</small></div>
      <div className="hs-grid">{APPS.map((a) => app(a.id, true, a.id))}</div>
      <div className="hs-dock">{DOCK.map((id) => app(id, false, `d-${id}`))}</div>
    </div>
  );
}

export function ListScreen({ title, rows }: { title: string; rows: ReactNode[] }) {
  return (
    <div className="app lsx">
      <StatusBar />
      <div className="lx-head"><Chev /><strong>{title}</strong></div>
      <div className="ph-body lx-body">{rows.length ? rows : <div className="br-empty">Nothing here yet. Build an agent that uses this app.</div>}</div>
    </div>
  );
}

export function SocialProfile({ posts, filler, dms }: { posts: { i: number; post: Post }[]; filler: Post[]; dms: number }) {
  const { act, biz } = usePhone();
  return (
    <div className="app feed">
      <StatusBar />
      <div className="fd-head"><Chev /><strong>{handleOf(biz.name)}</strong><button type="button" className="fd-dm" onClick={() => act("open:dms")}>DMs{dms ? <> <b>{dms}</b></> : null}</button></div>
      <div className="ph-body">
        <div className="sx-top">
          <span className="ig-av">{biz.name[0]}</span>
          <div className="ig-stats">
            {([[posts.length + filler.length, "posts"], [Math.round(biz.volume * 28 + 457), "followers"], [180, "following"]] as const).map(([n, l]) => <span key={l}><strong>{n}</strong>{l}</span>)}
          </div>
        </div>
        <div className="sx-bio"><strong>{biz.name}</strong><span>{biz.typeLabel} · Same-day delivery</span></div>
        <div className="ig-grid sx-grid">
          {posts.map(({ i, post }) => <button type="button" key={`s${i}`} className="ig-cell" onClick={() => act(`seg:${i}`)} aria-label="Open post"><PostTile p={post} /><span className="ig-ov">New</span></button>)}
          {filler.map((p, j) => <span key={`f${j}`} className="ig-cell"><PostTile p={p} /></span>)}
        </div>
      </div>
    </div>
  );
}
