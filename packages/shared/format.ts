/** Formatting helpers shared by every module. */
export const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
/** US dollars: "$30" or "$29.50". */
export const usd = (n: number) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
export type Currency = "NGN" | "USD";
/** A rounded estimate in any currency, e.g. "£24", "CN¥201", "€28". */
export const localMoney = (n: number, currency: string) => {
  try { return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0, minimumFractionDigits: 0 }).format(Math.round(n)); }
  catch { return `${Math.round(n).toLocaleString("en")} ${currency}`; }
};
/** An amount in the smallest unit (kobo or cents) shown in its currency. */
export const money = (minor: number, currency: string) => (currency === "USD" ? usd(minor / 100) : naira(minor / 100));
export const NAMES = ["Chinedu", "Aisha", "Bola", "Emeka", "Fatima", "Tunde", "Ngozi", "Yusuf", "Kemi", "Ibrahim", "Amaka", "Segun", "Halima", "Dayo"];
/** Deterministic pseudo random in [0,1) for a seed (prototype's rnd). */
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 999) * 10000;
  return x - Math.floor(x);
};
export const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o)) as T;
