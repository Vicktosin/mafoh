"use client";
import { useState } from "react";
import { PhonePlayer } from "@mafoh/ui/phone";
import { DEMO_ITEMS, DEMO_SCENES } from "./fixture";

const NAMES = ["Chinedu", "Aisha", "Bola", "Emeka", "Fatima", "Ngozi"];
const traffic = () => {
  const who = NAMES[Math.floor(Math.random() * NAMES.length)];
  const pool = [
    { app: "Dum bank", text: `Credit alert: ₦3,500 from ${who.toUpperCase()}` },
    { app: "Doochat", text: `${who}: "Is Vitamin C still available?"` },
    { app: "Social media", text: `${who} and 12 others liked your post` },
  ];
  return pool[Math.floor(Math.random() * pool.length)];
};

/** Development page: every phone renderer with a hand-written fixture. */
export default function DevPhonePage() {
  const [lowData, setLowData] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <div className="ob wide" style={{ gap: 14 }}>
      <div className="row between">
        <h1 style={{ fontSize: 26 }}>Phone player demo</h1>
        <label className="cb"><input type="checkbox" checked={lowData} onChange={(e) => setLowData(e.target.checked)} /><span>Low-data mode</span></label>
      </div>
      <div className="card stack" style={{ gap: 4, padding: "14px 16px" }}>
        <span className="over coral">Your task</span>
        <strong>A normal day</strong>
      </div>
      <PhonePlayer
        key={String(lowData)}
        source={{ kind: "scenes", scenes: DEMO_SCENES }}
        agentName="Dash"
        bizName="Grace Pharmacy"
        bizType={0}
        items={DEMO_ITEMS}
        lowData={lowData}
        traffic={traffic}
        next={{ onClick: () => setMsg("Results would play here") }}
      />
      {msg && <p className="soft small" role="status">{msg}</p>}
    </div>
  );
}
