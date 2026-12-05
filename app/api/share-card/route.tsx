import { ImageResponse } from "next/og";
import { getSession } from "@mafoh/identity/session";
import { getUser } from "@mafoh/identity/users";
import { getStreak } from "@mafoh/engagement/server";
import { LEVELS } from "@mafoh/learning/content";

/** Share card image, 1080 x 1920 (spec 10.3). No line ends with a full stop. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const what = q.get("what") ?? "invite";
  const showName = q.get("name") !== "0", showNums = q.get("nums") !== "0";
  const s = await getSession();
  const user = s ? await getUser(s.uid) : null;
  const streak = s ? await getStreak(s.uid) : null;
  const L = LEVELS[what as keyof typeof LEVELS];
  const first = showName && user?.name ? user.name : null;
  const line = what === "map" ? "I just mapped where AI fits in my business" : L ? `${first ? `${first} just completed` : "Just completed"} Level ${L.n}: ${L.name}` : "Getting ready for AI with Mafoh";
  const hrs = streak && showNums && streak.minutesSaved > 0 && what !== "map" ? `${(streak.minutesSaved / 60).toFixed(1)} hrs saved so far` : null;
  const ref = user?.refCode ? `mafoh.com/r/${user.refCode}` : "mafoh.com";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#1A1B3A", color: "#FFF6EE", padding: 90, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 72, fontWeight: 800 }}>
          maf
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", width: 54, height: 39, borderRadius: 20, background: "#FF5B3A", padding: 5, margin: "14px 3px 0" }}><div style={{ width: 29, height: 29, borderRadius: 15, background: "#fff" }} /></div>
          h
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1.05 }}>Mafoh: don&apos;t be afraid</div>
        <div style={{ fontSize: 54, fontWeight: 700, color: "#FFC53D", marginTop: 24 }}>I&apos;m getting ready for AI</div>
        <div style={{ fontSize: 46, fontWeight: 600, color: "#B9A7FF", marginTop: 30 }}>{line}</div>
        {what === "map" && <div style={{ display: "flex", alignSelf: "flex-start", background: "#FFC53D", color: "#4A3200", borderRadius: 60, padding: "16px 34px", fontSize: 38, fontWeight: 700, marginTop: 36 }}>Free AI Business Check-up</div>}
        {hrs && <div style={{ display: "flex", alignSelf: "flex-start", background: "#1FC28B", color: "#033D2A", borderRadius: 60, padding: "16px 34px", fontSize: 38, fontWeight: 700, marginTop: 36 }}>{hrs}</div>}
        <div style={{ flex: 1 }} />
        <div style={{ fontSize: 38, color: "#C9C9DA" }}>AI is coming, but we&apos;ve got you</div>
        <div style={{ fontSize: 44, fontWeight: 700, color: "#FF5B3A", marginTop: 10 }}>{ref}</div>
      </div>
    ),
    { width: 1080, height: 1920 },
  );
}
