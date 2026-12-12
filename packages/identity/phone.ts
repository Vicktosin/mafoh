/**
 * Contact phone numbers (optional at sign-up, used for WhatsApp reminders and to pick the pay currency).
 * Sign-in is through Supabase Auth, not by phone.
 */

function nigerian(digits: string): string | null {
  let d = digits;
  if (d.startsWith("234")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return d.length === 10 ? `+234${d}` : null;
}

/**
 * Normalise a phone number to E.164 (+CCNNNN...). Returns null if invalid.
 * - "+44 07911 123456" (country code, a space, then the local number): the local trunk 0 is dropped.
 * - "+447911123456" or "00447911123456": taken as a full international number.
 * - No "+" (older clients, Nigerian habit): read as a Nigerian number, so "0803 000 0000" still works.
 */
export function normalisePhone(input: string): string | null {
  const raw = String(input).trim();
  const split = raw.match(/^\+(\d{1,3})\s+(.+)$/);
  if (split) {
    if (split[1] === "234") return nigerian(split[2].replace(/\D/g, ""));
    const local = split[2].replace(/\D/g, "").replace(/^0+/, "");
    const d = split[1] + local;
    return local.length >= 4 && d.length >= 8 && d.length <= 15 ? `+${d}` : null;
  }
  if (raw.startsWith("+") || raw.startsWith("00")) {
    const d = raw.replace(/\D/g, "").replace(/^00/, "");
    if (d.startsWith("234")) return nigerian(d);
    return d.length >= 8 && d.length <= 15 && !d.startsWith("0") ? `+${d}` : null;
  }
  return nigerian(raw.replace(/\D/g, ""));
}
