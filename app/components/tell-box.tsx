"use client";
/** One open question: a text box, and a voice note that is turned into text and added to it (the audio is never kept). */
import { VoiceNote } from "./voice-note";

export function TellBox({ id, q, sub, ph, value, onChange, max = 1200, err, rows = 4 }: { id: string; q: string; sub?: string; ph?: string; value: string; onChange: (v: string | ((cur: string) => string)) => void; max?: number; err?: string; rows?: number }) {
  return (
    <div className="stack tell" style={{ gap: 8 }}>
      <label htmlFor={id} style={{ fontFamily: "var(--display)", fontWeight: 800, fontSize: 21, lineHeight: 1.2, letterSpacing: "-.02em" }}>{q}</label>
      {sub && <span className="soft">{sub}</span>}
      <textarea id={id} placeholder={ph} value={value} onChange={(e) => onChange(e.target.value)} maxLength={max} rows={rows} aria-invalid={!!err} style={err ? { borderColor: "var(--error)" } : undefined} />
      {err && <span className="small" role="alert" style={{ color: "var(--error)", fontWeight: 600 }}>{err}</span>}
      <VoiceNote key={id} onText={(t) => onChange((cur) => { const prev = cur.trim(); return (prev ? `${prev} ${t}` : t).slice(0, max); })} />
    </div>
  );
}
