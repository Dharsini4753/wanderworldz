import { describe, expect, it } from "vitest";
import { buildCustomerProfilePayload, phoneSelectorCountryCode } from "@/lib/customer-profile";

describe("customer profile payload mapping", () => {
  it("writes the selector calling code and bio using the profiles column names", () => {
    expect(buildCustomerProfilePayload({
      fullName: "  Mira Patel  ",
      phone: "+919876543210",
      phoneCountryCode: "IN",
      bio: "  Loves quiet beaches.  ",
    })).toEqual({
      full_name: "Mira Patel",
      phone: "+919876543210",
      phone_country_code: "+91",
      bio: "Loves quiet beaches.",
    });
  });

  it("derives a missing calling code from an E.164 phone and leaves omitted bio untouched", () => {
    expect(buildCustomerProfilePayload({ fullName: "Mira", phone: "+919876543210" })).toEqual({
      full_name: "Mira",
      phone: "+919876543210",
      phone_country_code: "+91",
    });
  });

  it("omits phone and phone_country_code when neither is provided and splits delimited prefixes", () => {
    expect(buildCustomerProfilePayload({ fullName: "Mira" })).toEqual({
      full_name: "Mira",
    });
    expect(buildCustomerProfilePayload({ fullName: "Marco", phone: "+39 3123456789" })).toEqual({
      full_name: "Marco",
      phone: "+39 3123456789",
      phone_country_code: "+39",
    });
  });

  it("maps a stored calling code back to the phone selector ISO value", () => {
    expect(phoneSelectorCountryCode("+91", "+919876543210")).toBe("IN");
  });
});
