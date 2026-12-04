/** Formatting helpers shared by every module. */
export const naira = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
export const NAMES = ["Chinedu", "Aisha", "Bola", "Emeka", "Fatima", "Tunde", "Ngozi", "Yusuf", "Kemi", "Ibrahim", "Amaka", "Segun", "Halima", "Dayo"];
/** Deterministic pseudo random in [0,1) for a seed (prototype's rnd). */
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 999) * 10000;
  return x - Math.floor(x);
};
export const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o)) as T;
