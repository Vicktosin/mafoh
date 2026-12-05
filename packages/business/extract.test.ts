import { describe, it, expect } from "vitest";
import { parseCsv, extractItems, extractItemsFromText, money } from "./extract";

describe("reading price lists", () => {
  it("parses CSV with quotes and naira signs", () => {
    const rows = parseCsv('Product,Price (₦),Stock\n"Paracetamol, pack",₦800,14\nVitamin C,"3,500",6\n');
    expect(rows).toHaveLength(3);
    expect(extractItems(rows)).toEqual([{ n: "Paracetamol, pack", p: 800, stock: 14 }, { n: "Vitamin C", p: 3500, stock: 6 }]);
  });
  it("works without a header row", () => {
    expect(extractItems(parseCsv("Rice 5kg,12000\nSugar,1500"))).toEqual([{ n: "Rice 5kg", p: 12000 }, { n: "Sugar", p: 1500 }]);
  });
  it("handles semicolons", () => {
    expect(extractItems(parseCsv("Name;Amount\nJeans;15000"))).toEqual([{ n: "Jeans", p: 15000 }]);
  });
  it("skips rows without a price", () => {
    expect(extractItems(parseCsv("Item,Price\nA,\nB,abc\nC,200"))).toEqual([{ n: "C", p: 200 }]);
  });
  it("reads typed lines", () => {
    expect(extractItemsFromText("Two-piece set - 18000\nJeans: ₦15,000\nhello")).toEqual([{ n: "Two-piece set", p: 18000 }, { n: "Jeans", p: 15000 }]);
  });
  it("reads money", () => {
    expect(money("₦1,500")).toBe(1500);
    expect(money("NGN 2000")).toBe(2000);
    expect(money("free")).toBeNull();
  });
});
