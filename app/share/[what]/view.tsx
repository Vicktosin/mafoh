"use client";
import Link from "next/link";
import { useState } from "react";
import { Foh, Logo } from "@mafoh/ui";
import { naira } from "@mafoh/shared/format";

export function ShareView({ what, name, refCode, hours, level, invited, paid }: { what: string; name: string; refCode: string; hours: number; level: { n: number; name: string } | null; invited: number; paid: number }) {
  const [showName, setShowName] = useState(true);
  const [showNums, setShowNums] = useState(true);
  const [msg, setMsg] = useState("");
  const isMap = what === "map";
  const line = isMap ? "I just mapped where AI fits in my business" : level ? `${showName && name ? `${name} just completed` : "Just completed"} Level ${level.n}: ${level.name}` : "Getting ready for AI with Mafoh";
  const origin = typeof window !== "undefined" ? location.origin : "";
  const link = `${origin}/r/${refCode}`;
  const img = `/api/share-card?what=${what}&name=${showName ? 1 : 0}&nums=${showNums ? 1 : 0}`;
  const text = `${line}. Mafoh: don't be afraid. Try the free AI Business Check-up: ${link}`;

  const share = async () => {
    try {
      const blob = await (await fetch(img)).blob();
      const file = new File([blob], "mafoh.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text }); setMsg("Shared."); return; }
    } catch { /* fall back to WhatsApp text */ }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  return (
    <div className="ob wide" style={{ maxWidth: 860 }}>
      <div className="row between"><Logo href="/home" /><Link className="btn btn-ghost btn-sm" href="/home">Done</Link></div>
      <div className="row" style={{ alignItems: "flex-start", gap: 28, justifyContent: "center" }}>
        <div className="sharecard" aria-label="Share card preview">
          <span className="motif" style={{ background: "#FF5B3A", width: 120, height: 44, right: -30, top: 120, opacity: 0.25 }} />
          <div className="row between nowrap"><span className="logo on-deep">maf<span className="sw"><i /></span>h</span><Foh mood="proud" size={64} /></div>
          <div className="spacer" />
          <div className="disp" style={{ fontSize: 30, color: "#FFF6EE" }}>Mafoh: don&apos;t be afraid</div>
          <div style={{ fontWeight: 700, color: "#FFC53D", fontSize: 17, margin: "6px 0 10px" }}>I&apos;m getting ready for AI</div>
          <div style={{ color: "#B9A7FF", fontWeight: 600, fontSize: 14 }}>{line}</div>
          <div className="stack" style={{ gap: 8, marginTop: 12, alignItems: "flex-start" }}>
            {isMap && <span className="chip" style={{ background: "#FFC53D", color: "#4A3200" }}>Free AI Business Check-up</span>}
            {showNums && hours > 0 && !isMap && <span className="chip" style={{ background: "#1FC28B", color: "#033D2A" }}>{hours.toFixed(1)} hrs saved so far</span>}
          </div>
          <div className="spacer" />
          <div style={{ fontSize: 12, color: "#C9C9DA" }}>AI is coming, but we&apos;ve got you</div>
          <div style={{ fontWeight: 700, color: "#FF5B3A", fontSize: 14 }}>mafoh.com/r/{refCode}</div>
        </div>
        <div className="stack" style={{ flex: "1 1 260px", minWidth: 0, maxWidth: 340 }}>
          <h2 style={{ fontSize: 26 }}>Share it</h2>
          <p className="soft">You choose what&apos;s shown. Nothing is ever posted for you, and no private business details appear.</p>
          <label className="toggle"><span>Show my name</span><input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} /></label>
          <label className="toggle"><span>Show my numbers</span><input type="checkbox" checked={showNums} onChange={(e) => setShowNums(e.target.checked)} /></label>
          <button className="btn btn-primary btn-block" onClick={share}>Share to WhatsApp status</button>
          <a className="btn btn-secondary btn-block" href={img} download="mafoh.png">Save the picture</a>
          <button className="btn btn-ghost btn-block" onClick={async () => { try { await navigator.clipboard.writeText(link); setMsg("Invite link copied."); } catch { setMsg(`Your link: ${link}`); } }}>Copy my invite link</button>
          <p className="soft small" role="status">{msg}</p>
          <p className="soft small">Friends who join with your link get {naira(1000)} off. You get free simulator runs.{invited ? ` ${invited} joined with your link${paid ? `, ${paid} on the Business plan` : ""}.` : ""}</p>
        </div>
      </div>
    </div>
  );
}
