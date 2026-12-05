import { describe, it, expect } from "vitest";
import { encrypt, decrypt, totpAt, verifyTotp, newTotpSecret } from "./crypto";

describe("admin crypto", () => {
  it("encrypts and decrypts, and tampering fails", () => {
    const e = encrypt("sk-secret-123");
    expect(e).not.toContain("sk-secret");
    expect(decrypt(e)).toBe("sk-secret-123");
    const parts = e.split(".");
    expect(() => decrypt([parts[0], parts[1], Buffer.from("x").toString("base64url")].join("."))).toThrow();
  });
  it("matches the RFC 6238 test vector", () => {
    // RFC 6238 SHA-1 secret "12345678901234567890" in base32, T = 59 s -> 94287082 (8 digits) -> last 6 = 287082
    expect(totpAt("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 59_000)).toBe("287082");
  });
  it("verifies with one step of drift", () => {
    const s = newTotpSecret();
    const now = 1_700_000_000_000;
    expect(verifyTotp(s, totpAt(s, now - 30_000), now)).toBe(true);
    expect(verifyTotp(s, totpAt(s, now - 120_000), now)).toBe(false);
  });
});
