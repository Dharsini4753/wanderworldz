import { describe, expect, it } from "vitest";
import { convertCurrency, formatCurrency } from "@/lib/currency";

describe("display currencies", () => {
  it("converts the USD sample price to INR at the fixed demo rate", () => {
    expect(convertCurrency(100, "INR")).toBe(8300);
  });

  it.each(["INR", "USD", "EUR", "GBP", "JPY"] as const)("formats %s with its currency symbol", (code) => {
    const symbols = { INR: "₹", USD: "$", EUR: "€", GBP: "£", JPY: "￥" };
    expect(formatCurrency(100, code)).toContain(symbols[code]);
  });
});
