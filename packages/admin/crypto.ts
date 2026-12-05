/** Encryption at rest for secrets (API keys, 2FA secrets): AES-256-GCM with ENCRYPTION_KEY. */
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

function key() {
  const k = process.env.ENCRYPTION_KEY;
  if (!k && process.env.NODE_ENV === "production") throw new Error("ENCRYPTION_KEY is not set");
  return createHash("sha256").update(k ?? "dev-only-encryption-key").digest();
}

export function encrypt(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

export function decrypt(enc: string): string {
  const [iv, tag, data] = enc.split(".").map((s) => Buffer.from(s, "base64url"));
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString("utf8");
}

/* ---------- TOTP (RFC 6238), for admin 2FA ---------- */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function newTotpSecret(): string {
  return [...randomBytes(20)].map((b) => B32[b % 32]).join("");
}
function b32decode(s: string): Buffer {
  let bits = "";
  for (const ch of s.replace(/=+$/, "").toUpperCase()) { const v = B32.indexOf(ch); if (v < 0) continue; bits += v.toString(2).padStart(5, "0"); }
  const out = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}
export function totpAt(secret: string, t = Date.now(), step = 30): string {
  const ctr = Buffer.alloc(8);
  ctr.writeBigUInt64BE(BigInt(Math.floor(t / 1000 / step)));
  const h = createHmac("sha1", b32decode(secret)).update(ctr).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, "0");
}
/** Accepts the current code and one step either side (clock drift). */
export function verifyTotp(secret: string, code: string, t = Date.now()): boolean {
  return /^\d{6}$/.test(code) && [-1, 0, 1].some((d) => totpAt(secret, t + d * 30_000) === code);
}
export const otpauthUrl = (secret: string, label: string) => `otpauth://totp/Mafoh:${encodeURIComponent(label)}?secret=${secret}&issuer=Mafoh`;
