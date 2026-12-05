import { describe, it, expect } from "vitest";
import { hasWord, mentionsProduct, words } from "./match";
import { scorePrompt, findPrivateData } from "./rubric";
import { DEFAULT_RULES, finalStars, headline, helpFor } from "./stars";

const products = ["Paracetamol (pack)", "Vitamin C (bottle)", "Hand sanitiser", "Blood pressure monitor"];
const base = { products, bizName: "Grace Pharmacy" };

describe("generous matching", () => {
  it("allows typos, Pidgin and punctuation", () => {
    expect(hasWord("pls reply wit d price", "please")).toBe(true);
    expect(hasWord("Abeg, tell am d prize", "price")).toBe(true);
    expect(mentionsProduct("how much be paracetmol?", products)).toBe("Paracetamol (pack)");
    expect(mentionsProduct("vitamn c dey?", products)).toBe("Vitamin C (bottle)");
    expect(words("Wetin be the PRICE!!!")).toContain("what");
  });
});

describe("prompt rubric (lenient)", () => {
  it("a short informal prompt with a typo that names a product passes with at least 1 star", () => {
    const r = scorePrompt({ ...base, prompt: "pls reply wit price of paracetmol" });
    expect(r.task && r.context).toBe(true);
    expect(r.tier).not.toBe("weak");
    const s = finalStars({ got: r.points, th: [2, 3, 3], rules: DEFAULT_RULES.L1 });
    expect(s.stars).toBeGreaterThanOrEqual(1);
    expect(s.passed).toBe(true);
  });
  it("a vague prompt gets the weak reply and does not pass yet", () => {
    const r = scorePrompt({ ...base, prompt: "reply" });
    expect(r.tier).toBe("weak");
    expect(finalStars({ got: r.points, th: [2, 3, 3], rules: DEFAULT_RULES.L1 }).passed).toBe(false);
  });
  it("a clear prompt with format gets the strong reply and 3 stars", () => {
    const r = scorePrompt({ ...base, prompt: "Write a short friendly WhatsApp reply telling the customer Paracetamol is ₦800 and we deliver today" });
    expect(r.tier).toBe("strong");
    expect(finalStars({ got: r.points, th: [2, 3, 3], rules: DEFAULT_RULES.L1 }).stars).toBe(3);
  });
  it("format counts for words like simple or any length", () => {
    expect(scorePrompt({ ...base, prompt: "answer in 2 lines about vitamin c" }).format).toBe(true);
    expect(scorePrompt({ ...base, prompt: "make am simple" }).format).toBe(true);
  });
  it("an account number lowers the stars with a gentle warning but still passes", () => {
    const prompt = "Write a short polite reply for Paracetamol ₦800, pay to account 0123456789";
    const r = scorePrompt({ ...base, prompt });
    expect(r.privateData).toMatch(/account number/);
    const s = finalStars({ got: r.points, th: [2, 3, 3], rules: DEFAULT_RULES.L1, privateData: r.privateData });
    expect(s.passed).toBe(true);
    expect(s.stars).toBeLessThan(3);
    expect(s.warning).toMatch(/Careful/);
    expect(findPrivateData("call 08031234567")).toBe("a full phone number");
  });
});

describe("stars, help and tone", () => {
  it("after Show me how, the next try passes", () => {
    expect(finalStars({ got: 0, th: [3, 5, 6], rules: DEFAULT_RULES.L1, shownHow: true })).toMatchObject({ stars: 1, passed: true, boosted: true });
  });
  it("hint after 2 tries, Show me how after 3", () => {
    expect(helpFor(1, DEFAULT_RULES.L1, false)).toEqual({ hint: false, showMe: false });
    expect(helpFor(2, DEFAULT_RULES.L1, false)).toEqual({ hint: true, showMe: false });
    expect(helpFor(3, DEFAULT_RULES.L1, false)).toEqual({ hint: true, showMe: true });
  });
  it("Levels 3 and 4 need 2 stars", () => {
    expect(finalStars({ got: 3, th: [3, 5, 6], rules: DEFAULT_RULES.BL3 }).passed).toBe(false);
  });
  it("never uses harsh words", () => {
    for (const s of [0, 1, 2, 3]) expect(headline(s, s > 0)).not.toMatch(/wrong|fail|bad/i);
  });
});
