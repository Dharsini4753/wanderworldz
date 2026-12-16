import { describe, expect, it, vi } from "vitest";
import {
  normalizeNational,
  PHONE_COUNTRIES,
  readStoredPhone,
  toE164,
  validatePhone,
} from "../lib/phone";
import { PhoneInput } from "../components/PhoneInput";
import { fireEvent, render, screen } from "@testing-library/react";

describe("country-aware phone rules", () => {
  it.each(PHONE_COUNTRIES.map((country) => [country.name, country.isoCode, country.example]))(
    "%s accepts its example number",
    (_name, isoCode, example) => {
      expect(validatePhone(String(isoCode), String(example)).valid).toBe(true);
    },
  );

  it.each(PHONE_COUNTRIES.map((country) => [country.name, country.isoCode, country.example]))(
    "%s rejects a too-short number",
    (_name, isoCode, example) => {
      expect(validatePhone(String(isoCode), String(example).slice(1)).valid).toBe(false);
    },
  );

  it.each([
    ["IN", "1234567890"],
    ["AE", "401234567"],
    ["SG", "71234567"],
  ])("enforces mobile prefixes for %s", (countryCode, number) => {
    expect(validatePhone(countryCode, number).valid).toBe(false);
  });

  it("strips a national trunk zero and a pasted selected-country dial code", () => {
    expect(normalizeNational("09876-543210", "IN")).toBe("9876543210");
    expect(normalizeNational("+91 (98765) 43210", "IN")).toBe("9876543210");
    expect(toE164("IN", "+91 98765 43210")).toBe("+919876543210");
  });

  it("reads legacy plain ten-digit numbers as Indian E.164", () => {
    expect(readStoredPhone("9876543210")).toEqual({
      countryCode: "IN",
      nationalNumber: "9876543210",
      e164: "+919876543210",
    });
  });

  it("limits the controlled number value to the selected country's maximum", () => {
    const onChange = vi.fn();
    render(<PhoneInput value="" countryCode="IN" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: "9876543210123" },
    });
    expect(onChange).toHaveBeenCalledWith({
      countryCode: "IN",
      nationalNumber: "9876543210",
    });
  });
});
