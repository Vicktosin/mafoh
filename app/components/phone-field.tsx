"use client";
/**
 * Phone number with a country code picker. Nigeria is the default; "Other" takes a full number starting with +.
 * The code box stays small and shows only the code ("+234"); tapping it opens the full country list. The number box
 * takes the rest of the row.
 */
import { useId } from "react";
import { COUNTRIES } from "@mafoh/shared/countries";

/** The value sent to the server: "+CC local" (the server drops a local leading 0), or the typed number for Other. */
export const fullPhone = (dial: string, local: string) => (dial ? `+${dial} ${local.trim()}` : local.trim());

export function PhoneField({ dial, onDial, value, onChange, disabled, autoComplete, label = "Phone number" }: { dial: string; onDial: (d: string) => void; value: string; onChange: (v: string) => void; disabled?: boolean; autoComplete?: string; label?: string }) {
  const id = useId();
  const country = COUNTRIES.find(([, d]) => d === dial)?.[0] ?? "Other";
  return (
    <div className="fl">
      <label htmlFor={id}>{label}</label>
      <div className="phone-row">
        <span className="phone-code">
          <span aria-hidden="true">{dial ? `+${dial}` : "Other"}</span>
          <svg aria-hidden="true" viewBox="0 0 12 12" width="12" height="12"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <select value={dial} onChange={(e) => onDial(e.target.value)} disabled={disabled} aria-label={`Country code: ${country}`}>
            {COUNTRIES.map(([name, d]) => <option key={name} value={d}>{d ? `${name} (+${d})` : "Other: type the full number"}</option>)}
          </select>
        </span>
        <input id={id} className="inp" type="tel" inputMode="tel" autoComplete={autoComplete ?? "tel-national"} value={value} onChange={(e) => onChange(e.target.value)}
          placeholder={dial === "234" ? "803 000 0000" : dial ? "Your number" : "+44 7911 123456"} disabled={disabled} />
      </div>
    </div>
  );
}
