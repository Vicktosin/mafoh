import { describe, it, expect } from "vitest";
import { normalisePhone } from "./phone";
import { currencyForPhone } from "@mafoh/shared/countries";

describe("normalisePhone", () => {
  it("keeps Nigerian numbers working in every old format", () => {
    for (const x of ["0803 000 0000", "803 000 0000", "2348030000000", "+2348030000000", "+234 0803 000 0000", "+234 803 000 0000"]) expect(normalisePhone(x), x).toBe("+2348030000000");
  });
  it("accepts international numbers and drops the local trunk 0", () => {
    expect(normalisePhone("+44 07911 123456")).toBe("+447911123456");
    expect(normalisePhone("+447911123456")).toBe("+447911123456");
    expect(normalisePhone("00447911123456")).toBe("+447911123456");
    expect(normalisePhone("+1 415 555 2671")).toBe("+14155552671");
    expect(normalisePhone("+254 0712 345678")).toBe("+254712345678");
  });
  it("rejects nonsense", () => {
    for (const x of ["", "123", "+1 2", "+12345678901234567", "080300"]) expect(normalisePhone(x), x).toBeNull();
  });
  it("picks naira for Nigerian numbers and dollars for the rest", () => {
    expect(currencyForPhone("+2348030000000")).toBe("NGN");
    expect(currencyForPhone("+447911123456")).toBe("USD");
  });
});

import { localCurrencyForPhone, localCurrencyForCountry } from "@mafoh/shared/countries";
import { localMoney } from "@mafoh/shared/format";
describe("local currency estimates", () => {
  it("finds the currency from a phone number or a country", () => {
    expect(localCurrencyForPhone("+447911123456")).toBe("GBP");
    expect(localCurrencyForPhone("+8613800138000")).toBe("CNY");
    expect(localCurrencyForPhone("+14155552671")).toBe("USD");
    expect(localCurrencyForPhone("+2348030000000")).toBe("NGN");
    expect(localCurrencyForCountry("gb")).toBe("GBP");
    expect(localCurrencyForCountry("CA")).toBe("CAD");
    expect(localCurrencyForCountry("ZZ")).toBeNull();
  });
  it("formats a rounded estimate", () => {
    expect(localMoney(23.4, "GBP")).toBe("£23");
    expect(localMoney(200.6, "EUR")).toBe("€201");
  });
});
