"use client";
/** Phone number with a country code picker. Nigeria is the default; "Other" takes a full number starting with +. */
import { COUNTRIES } from "@mafoh/shared/countries";

/** The value sent to the server: "+CC local" (the server drops a local leading 0), or the typed number for Other. */
export const fullPhone = (dial: string, local: string) => (dial ? `+${dial} ${local.trim()}` : local.trim());

export function PhoneField({ dial, onDial, value, onChange, disabled, autoComplete, label = "Phone number" }: { dial: string; onDial: (d: string) => void; value: string; onChange: (v: string) => void; disabled?: boolean; autoComplete?: string; label?: string }) {
  return (
    <label className="fl">{label}
      <span className="row nowrap" style={{ gap: 8 }}>
        <select className="inp" style={{ width: "auto", flex: "none" }} value={dial} onChange={(e) => onDial(e.target.value)} disabled={disabled} aria-label="Country code">
          {COUNTRIES.map(([name, d]) => <option key={name} value={d}>{d ? `${name} +${d}` : "Other: type the full number"}</option>)}
        </select>
        <input className="inp" inputMode="tel" autoComplete={autoComplete ?? "tel-national"} value={value} onChange={(e) => onChange(e.target.value)}
          placeholder={dial === "234" ? "803 000 0000" : dial ? "Your number" : "+44 7911 123456"} disabled={disabled} />
      </span>
    </label>
  );
}
