/**
 * Country calling codes for sign-up and login, with each country's currency (used to show a local-currency
 * estimate next to dollar prices). Nigeria first (the default). "Other" lets anyone type a full international number.
 */
export const COUNTRIES: [name: string, dial: string, currency: string, iso: string][] = [
  ["Nigeria", "234", "NGN", "NG"], ["Ghana", "233", "GHS", "GH"], ["Kenya", "254", "KES", "KE"], ["South Africa", "27", "ZAR", "ZA"],
  ["Uganda", "256", "UGX", "UG"], ["Tanzania", "255", "TZS", "TZ"], ["Rwanda", "250", "RWF", "RW"], ["Cameroon", "237", "XAF", "CM"],
  ["Côte d'Ivoire", "225", "XOF", "CI"], ["Senegal", "221", "XOF", "SN"], ["Egypt", "20", "EGP", "EG"], ["Ethiopia", "251", "ETB", "ET"],
  ["Zambia", "260", "ZMW", "ZM"], ["Zimbabwe", "263", "USD", "ZW"],
  ["United Kingdom", "44", "GBP", "GB"], ["Ireland", "353", "EUR", "IE"], ["United States / Canada", "1", "USD", "US"],
  ["Germany", "49", "EUR", "DE"], ["France", "33", "EUR", "FR"], ["Netherlands", "31", "EUR", "NL"], ["Belgium", "32", "EUR", "BE"],
  ["Italy", "39", "EUR", "IT"], ["Spain", "34", "EUR", "ES"], ["Switzerland", "41", "CHF", "CH"], ["Sweden", "46", "SEK", "SE"],
  ["Norway", "47", "NOK", "NO"], ["Denmark", "45", "DKK", "DK"], ["United Arab Emirates", "971", "AED", "AE"], ["Saudi Arabia", "966", "SAR", "SA"],
  ["Qatar", "974", "QAR", "QA"], ["China", "86", "CNY", "CN"], ["Japan", "81", "JPY", "JP"], ["Singapore", "65", "SGD", "SG"],
  ["India", "91", "INR", "IN"], ["Australia", "61", "AUD", "AU"], ["Brazil", "55", "BRL", "BR"], ["Other", "", "", ""],
];

/** Learners with a Nigerian number pay in naira; everyone else in US dollars. */
export const currencyForPhone = (phone: string | null | undefined) => (!phone || phone.startsWith("+234") ? "NGN" : "USD") as "NGN" | "USD";

/** The local currency for a phone number (longest matching calling code), or null if unknown. */
export function localCurrencyForPhone(phone: string | null | undefined): string | null {
  if (!phone?.startsWith("+")) return null;
  const digits = phone.slice(1);
  const hit = COUNTRIES.filter(([, d]) => d && digits.startsWith(d)).sort((a, b) => b[1].length - a[1].length)[0];
  return hit?.[2] || null;
}

/** Extra countries a visitor may come from (by IP, before sign-in) beyond the calling-code list. */
const MORE: Record<string, string> = { CA: "CAD", AT: "EUR", PT: "EUR", FI: "EUR", GR: "EUR", PL: "PLN", NZ: "NZD", HK: "HKD", KR: "KRW", MX: "MXN", TR: "TRY", IL: "ILS", MA: "MAD", MY: "MYR", PH: "PHP", ID: "IDR", PK: "PKR", BD: "BDT" };

/** The local currency for a two-letter country code (from the host's IP country header), or null. */
export function localCurrencyForCountry(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const c = iso.toUpperCase();
  return COUNTRIES.find(([, , , i]) => i === c)?.[2] || MORE[c] || null;
}
