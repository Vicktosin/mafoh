"use client";
import type { ReactNode } from "react";
import type { PhoneEvent, Post, Scene } from "@mafoh/simulation/types";
import { APPS, BIZ_TYPES, DOCK, appKey, type ScreenAppId } from "./apps";
import { AppIcon, BubbleIcon, Chev, HeartIcon, PostTile, StatusBar, Typed, naira, useAiPhoto, usePhone } from "./pieces";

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
    case "mail": return <MailScreen seg={seg} s={s} evs={evs} live={live} />;
    case "lock": return <LockScreen evs={evs} />;
    case "dash": return <DashScreen seg={seg} evs={evs} />;
    case "studio": return <StudioScreen seg={seg} s={s} evs={evs} live={live} />;
    case "ads": return <AdsScreen seg={seg} evs={evs} />;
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

/** Website colour themes: [brand, accent, soft background]. Picked from the business type, so each kind of business gets its own look. */
const SITE_THEMES: [string, string, string][] = [["#0F5C4A", "#F2B544", "#F4F0E8"], ["#4B2A63", "#F28C6B", "#F8F2EF"], ["#13294B", "#FF7A45", "#F1F4F9"], ["#8A3520", "#E9B949", "#FBF4EC"]];
const SITE_TAG: Record<string, string> = {
  Pharmacy: "Genuine medicines and friendly advice, delivered the same day.",
  "Fashion and clothing": "Pieces you will love, at prices that make sense.",
  "Food and catering": "Fresh, tasty and on time, for every table.",
  "Beauty and salon": "Look and feel your best, booked in minutes.",
  "Shop or supermarket": "Everything you need, delivered to your door today.",
  "Logistics and delivery": "Picked up fast, delivered safely, tracked all the way.",
  "School or training": "Practical learning that gets you results.",
};

function SitePhoto({ item, alt, cls, fallback, label = true }: { item: string; alt: string; cls: string; fallback: [string, string]; label?: boolean }) {
  const { biz, aiImages } = usePhone();
  const photo = useAiPhoto(aiImages ? `${item}|${biz.typeLabel}` : null);
  return (
    <div className={`${cls}${photo ? " has" : ""}`} style={{ background: `linear-gradient(135deg, ${fallback[0]}, ${fallback[1]})` }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- generated image, sized by CSS */}
      {photo ? <img src={photo} alt={alt} /> : label ? <span>{item.split(" (")[0]}</span> : null}
    </div>
  );
}

const Stars = ({ n = 5 }: { n?: number }) => <span className="st-stars" aria-label={`${n} out of 5 stars`}>{"★★★★★".slice(0, n)}<i>{"★★★★★".slice(n)}</i></span>;

function BrowserScreen({ seg, evs }: { seg: Scene; evs: PhoneEvent[] }) {
  const { biz, act } = usePhone();
  const done = evs.filter((e): e is E<"section"> => e.t === "section").map((e) => e.sec);
  const tap = evs.some((e) => e.t === "tap");
  const ti = Math.max(0, BIZ_TYPES.indexOf(biz.typeLabel));
  const [brand, accent, soft] = SITE_THEMES[ti % SITE_THEMES.length];
  const items = biz.items.length ? biz.items : [{ n: "Best seller", p: 5000 }];
  const lead = items[0];
  const order = () => act("open:chats");
  const S: Record<string, ReactNode> = {
    hero: (
      <section className="st-hero">
        <SitePhoto item={lead.n} alt={`${lead.n} at ${biz.name}`} cls="st-hero-img" fallback={[brand, accent]} label={false} />
        <div className="st-hero-in">
          <span className="st-eyebrow">{biz.typeLabel && biz.typeLabel !== "Something else" ? biz.typeLabel : "Local business"}</span>
          <h2>{biz.name}</h2>
          <p>{SITE_TAG[biz.typeLabel] ?? "Quality you can trust, delivered to your door."}</p>
          <div className="st-ctas">
            <button type="button" className="st-btn" onClick={order}>Order on WhatsApp</button>
            <span className="st-btn ghost">See prices</span>
          </div>
          <div className="st-trust"><span><Stars /> 4.9 (120+)</span><span>Same-day delivery</span></div>
        </div>
      </section>
    ),
    products: (
      <section className="st-sec">
        <span className="st-kicker">Shop</span>
        <h3>Our best sellers</h3>
        <div className="st-grid">
          {items.slice(0, 4).map((x, j) => (
            <article className="st-card" key={j}>
              {j < 2 ? <SitePhoto item={x.n} alt={x.n} cls="st-img" fallback={j ? [accent, brand] : [brand, accent]} />
                : <div className="st-img" style={{ background: j % 2 ? soft : `${accent}33`, color: brand }}><span>{x.n.split(" (")[0]}</span></div>}
              <div className="st-card-b">
                <strong>{x.n}</strong>
                <span className="st-price">{naira(x.p)}</span>
              </div>
              <span className="st-add" aria-hidden="true">+</span>
            </article>
          ))}
        </div>
      </section>
    ),
    reviews: (
      <section className="st-sec st-soft">
        <span className="st-kicker">Reviews</span>
        <h3>Loved by our customers</h3>
        <div className="st-score"><strong>4.9</strong><span><Stars /><small>From 120 reviews</small></span></div>
        {([["Aisha B.", "Fast delivery and fair prices. I ordered at 10 and had it before lunch.", 5], ["Emeka O.", "They answered me at night and sorted my order. Very reliable.", 5]] as const).map(([n, t, s]) => (
          <figure className="st-quote" key={n}><Stars n={s} /><blockquote>{t}</blockquote><figcaption><span className="st-av">{n[0]}</span>{n} · Verified buyer</figcaption></figure>
        ))}
      </section>
    ),
    order: (
      <section className="st-sec">
        <span className="st-kicker">How it works</span>
        <h3>Order in three steps</h3>
        <ol className="st-steps">
          <li><b>1</b><span><strong>Pick what you want</strong>Browse our best sellers and prices.</span></li>
          <li><b>2</b><span><strong>Message us on WhatsApp</strong>One message with your order and address.</span></li>
          <li><b>3</b><span><strong>Get it today</strong>{biz.delivery || "Same-day delivery in town."}</span></li>
        </ol>
        <button type="button" className={`st-btn wide${tap ? " tap" : ""}`} onClick={order}>Order on WhatsApp</button>
      </section>
    ),
    footer: (
      <footer className="st-foot">
        <div className="st-brand"><span className="st-logo">{biz.name[0]}</span><strong>{biz.name}</strong></div>
        <div className="st-cols">
          <span><small>Opening hours</small>{biz.hours || "Mon to Sat, 8 am to 7 pm"}</span>
          <span><small>Delivery</small>{biz.delivery || "Same day in town"}</span>
        </div>
        <div className="st-links"><span>Instagram</span><span>WhatsApp</span><span>Call us</span></div>
        <small className="st-copy">© {biz.name}. All rights reserved. Built with Mafoh.</small>
      </footer>
    ),
  };
  const built = done.length > 0;
  return (
    <div className="app browser" style={{ ["--st-brand" as string]: brand, ["--st-accent" as string]: accent, ["--st-soft" as string]: soft }}>
      <StatusBar />
      <div className="br-bar">
        <Chev />
        <span className="br-url"><svg viewBox="0 0 24 24" width="10" height="10" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z" fill="none" stroke="currentColor" strokeWidth="2.4" /></svg>{seg.title}</span>
        <span className="br-tabs" aria-hidden="true">1</span>
      </div>
      {done.length < 5 && built && <div className="br-load" aria-hidden="true"><i style={{ width: `${(done.length / 5) * 100}%` }} /></div>}
      <div className="ph-body br-page">
        {built && (
          <nav className="st-nav">
            <span className="st-brand"><span className="st-logo">{biz.name[0]}</span><strong>{biz.name}</strong></span>
            <span className="st-burger" aria-hidden="true"><i /><i /><i /></span>
          </nav>
        )}
        {built ? done.map((d, i) => <div key={i} className="br-sec">{S[d]}</div>) : <div className="br-empty"><span className="br-spin" aria-hidden="true" />Building your website...</div>}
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

/* ------------------------------------------------------------------ mail ------------------------------------------------------------------ */

const AV_COLORS = ["#1A73E8", "#D93025", "#188038", "#E37400", "#9334E6", "#007B83", "#C5221F", "#3949AB"];
export const avColor = (name: string) => AV_COLORS[[...name].reduce((h, c) => h + c.charCodeAt(0), 0) % AV_COLORS.length];
const MI = {
  back: "M15 5l-7 7 7 7", archive: "M4 5h16v4H4z M5 9v10h14V9 M10 13h4", trash: "M5 7h14 M9 7V4h6v3 M7 7l1 13h8l1-13", unread: "M4 6h16v12H4z M4 6l8 7 8-7",
  more: "M12 5v.01 M12 12v.01 M12 19v.01", reply: "M10 8L5 12l5 4 M5 12h9a5 5 0 0 1 5 5v1", fwd: "M14 8l5 4-5 4 M19 12h-9a5 5 0 0 0-5 5v1", star: "M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z",
  search: "M11 5a6 6 0 1 0 0 12a6 6 0 1 0 0-12 M20 20l-4.5-4.5", menu: "M4 7h16 M4 12h16 M4 17h16", pen: "M5 19l1-4L16 5l3 3L9 18z M14 7l3 3", clip: "M8 12l6-6a3 3 0 0 1 4 4l-8 8a5 5 0 0 1-7-7l7-7", send: "M4 12l16-8-6 16-3-7z",
};
export const MailIcon = ({ d, size = 18 }: { d: keyof typeof MI; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d={MI[d]} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export interface InboxItem { from: string; subject: string; snippet: string; time: string; unread?: boolean; tag?: string; open?: string; me?: boolean }

/** Mail the owner already had, so the inbox looks like a real one. */
export const inboxFiller = (biz: string): InboxItem[] => [
  { from: "Dum bank", subject: "Your weekly statement is ready", snippet: "Hello, your statement for last week is ready to view in the app.", time: "Yesterday", tag: "Updates" },
  { from: "Musa (supplier)", subject: "Invoice for this week's stock", snippet: `Good evening ${biz}, please find attached the invoice for Tuesday's delivery.`, time: "Mon" },
  { from: "Social media", subject: "You have 6 new followers", snippet: "See who started following your page this week.", time: "Sun", tag: "Social" },
  { from: "Mafoh", subject: "Your agents' week in numbers", snippet: "Chats answered, orders taken and hours saved, all in one place.", time: "Sat" },
];

/** Inbox list: search bar, tabs, rows with avatar, sender, subject, snippet and time, and a Compose button. */
export function InboxScreen({ items, folder = "Primary" }: { items: InboxItem[]; folder?: string }) {
  const { act } = usePhone();
  const row = (m: InboxItem, i: number) => {
    const body = (
      <>
        <span className="ib-av" style={{ background: avColor(m.from) }}>{m.from[0]?.toUpperCase()}</span>
        <span className="ib-t">
          <span className="ib-l1"><strong>{m.from}</strong><small>{m.time}</small></span>
          <span className="ib-l2">{m.subject}</span>
          <span className="ib-l3">{m.snippet}</span>
        </span>
        <span className={`ib-star${m.me ? " on" : ""}`}><MailIcon d="star" size={16} /></span>
      </>
    );
    return m.open ? <button type="button" key={i} className={`ib-row${m.unread ? " unread" : ""}`} onClick={() => act(m.open!)}>{body}</button>
      : <div key={i} className={`ib-row${m.unread ? " unread" : ""}`}>{body}</div>;
  };
  return (
    <div className="app inbox">
      <StatusBar />
      <div className="ib-search"><MailIcon d="menu" /><span>Search in mail</span><span className="ib-me">Me</span></div>
      <div className="ph-body ib-body">
        <span className="ib-folder">{folder}</span>
        {items.map(row)}
      </div>
      <span className="ib-fab"><MailIcon d="pen" size={16} /> Compose</span>
    </div>
  );
}

function MailScreen({ seg, s, evs, live }: { seg: Scene; s: number; evs: PhoneEvent[]; live: boolean }) {
  const { agentName, biz, typing: tgt, lowData } = usePhone();
  const first = evs[0];
  // A new email first lands in the inbox, the way it does on a real phone; then it opens.
  if (live && evs.length === 1 && first?.t === "in") {
    return <InboxScreen items={[{ from: first.who ?? seg.sub ?? "?", subject: seg.title, snippet: first.text, time: "9:41 AM", unread: true }, ...inboxFiller(biz.name)]} />;
  }
  const composing = live && evs[evs.length - 1]?.t === "typing";
  const customer = seg.sub && seg.sub !== "Website enquiry" ? seg.sub : (evs.find((e): e is E<"in"> => e.t === "in")?.who ?? seg.sub ?? "");
  const mine = biz.name;
  return (
    <div className="app mailx">
      <StatusBar />
      <div className="mx-tool">
        <Chev />
        <span className="mx-acts"><MailIcon d="archive" /><MailIcon d="trash" /><MailIcon d="unread" /><MailIcon d="more" /></span>
      </div>
      <div className="ph-body mx-body">
        <div className="mx-subj"><h3>{seg.title}</h3><span className="mx-chip">Inbox</span><span className="mx-star"><MailIcon d="star" /></span></div>
        {evs.map((e, i) => {
          if (e.t === "bad") return <div key={i} className="cnote bad">{e.text}</div>;
          if (e.t !== "in" && e.t !== "out") return null;
          const out = e.t === "out";
          const who = out ? mine : e.who ?? customer;
          const active = out && !!tgt && tgt.s === s && tgt.e === i;
          return (
            <article key={i} className={`mx-msg${out ? " out" : ""}`}>
              <div className="mx-from">
                <span className="ib-av" style={{ background: out ? "#FF5B3A" : avColor(who) }}>{who[0]?.toUpperCase()}</span>
                <span className="mx-who">
                  <span className="mx-l1"><strong>{who}</strong><small>{out ? "9:43 AM" : "9:41 AM"}</small></span>
                  <small>to {out ? customer : "me"} ▾{out && <b className="mx-ai">Sent by {agentName}, your AI agent</b>}</small>
                </span>
                <span className="mx-ic"><MailIcon d="reply" /><MailIcon d="more" /></span>
              </div>
              <p><Typed key={active ? "typing" : "shown"} text={e.text} active={active} delay={tgt?.delay ?? 0} dur={tgt?.dur ?? 0} lowData={lowData} /></p>
            </article>
          );
        })}
        {composing && (
          <div className="mx-compose">
            <div className="mx-cto"><span>To</span><b>{customer}</b></div>
            <div className="mx-cbody"><span className="mx-writing">{agentName} is writing your reply</span><i className="mx-caret" /></div>
            <div className="mx-cbar"><span className="mx-send"><MailIcon d="send" size={14} /> Send</span><MailIcon d="clip" /><span className="mx-fmt">A</span></div>
          </div>
        )}
        {!composing && (
          <div className="mx-btns"><span><MailIcon d="reply" size={16} /> Reply</span><span><MailIcon d="reply" size={16} /> Reply all</span><span><MailIcon d="fwd" size={16} /> Forward</span></div>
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

const AD_LABEL: Record<E<"adfield">["k"], string> = { goal: "Goal", audience: "Audience", creative: "Ad", budget: "Budget", keywords: "Keywords", search: "Search ad" };

/** Ads Manager: a campaign filled in field by field, the ad preview, tracking and results, the way paid ads tools show them. */
function AdsScreen({ seg, evs }: { seg: Scene; evs: PhoneEvent[] }) {
  const { biz } = usePhone();
  const live = evs.find((e): e is E<"adlive"> => e.t === "adlive");
  const google = seg.sub === "Google Ads";
  const status = live || evs.some((e) => e.t === "adstat") ? "Active" : evs.some((e) => e.t === "adtrack") ? "Tracking on" : evs.some((e) => e.t === "note") ? "Waiting for you" : "Draft";
  return (
    <div className="app adsx">
      <div className={`ad-top${google ? " g" : ""}`}>
        <StatusBar dark />
        <div className="ad-bar"><Chev light /><span className="ad-name"><strong>{seg.sub ?? "Ads Manager"}</strong><small>{seg.title}</small></span><span className={`ad-st${status === "Active" || status === "Tracking on" ? " on" : ""}`}>{status}</span></div>
      </div>
      <div className="ph-body ad-body">
        {evs.map((e, i) => {
          if (e.t === "adfield") {
            if (e.k === "creative") return (
              <div key={i} className="ad-sec">
                <span className="ad-lbl">{AD_LABEL[e.k]} preview</span>
                <div className="ad-prev">
                  <div className="ad-ph"><span className="ig-av sm">{biz.name[0]}</span><span><strong>{biz.name}</strong><small>Sponsored</small></span></div>
                  <p>{e.v}</p>
                  {e.post && <PostTile p={e.post} big />}
                  <div className="ad-cta"><span>WhatsApp</span><b>Send message</b></div>
                </div>
              </div>
            );
            if (e.k === "search") {
              const [head, line] = e.v.split("|");
              return (
                <div key={i} className="ad-sec">
                  <span className="ad-lbl">{AD_LABEL[e.k]} preview</span>
                  <div className="ad-serp"><small><b>Sponsored</b> · {biz.name.toLowerCase().replace(/[^a-z0-9]/g, "")}.mafoh.site</small><strong>{head}</strong><span>{line}</span></div>
                </div>
              );
            }
            return <div key={i} className="ad-row"><span className="ad-lbl">{AD_LABEL[e.k]}</span><span className="ad-v">{e.v}</span></div>;
          }
          if (e.t === "adtrack") return (
            <div key={i} className="ad-row ad-trk">
              <span className={`ad-ic ${e.k}`} aria-hidden="true">{e.k === "ga" ? "GA" : "∞"}</span>
              <span className="ad-v"><strong>{e.k === "ga" ? "Google Analytics" : "Meta Pixel"}</strong><small>{e.k === "ga" ? "On your website · counting visits and orders" : "On your Order button · matching sales to ads"}</small></span>
              <span className="ad-ok">Connected</span>
            </div>
          );
          if (e.t === "adstat") return <div key={i} className={`ad-row ad-stat ${e.hl ?? ""}`}><span className="ad-v">{e.label}</span><strong>{e.v}</strong></div>;
          if (e.t === "adlive") return <div key={i} className="ad-live"><i aria-hidden="true" />{e.text}</div>;
          if (e.t === "note") return <div key={i} className="cnote">{e.text}</div>;
          if (e.t === "bad") return <div key={i} className="cnote bad">{e.text}</div>;
          return null;
        })}
        {evs.length === 0 && <div className="br-empty">Opening {seg.sub ?? "Ads Manager"}...</div>}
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
