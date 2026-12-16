import { describe, expect, it } from "vitest";
import { DemoOtpProvider } from "../lib/otp";

describe("DemoOtpProvider", () => {
  it("expires codes after five minutes", async () => {
    let now = 1_000;
    const provider = new DemoOtpProvider(
      () => now,
      () => "482913",
    );
    await provider.sendOtp("+919876543210");
    now += 5 * 60_000;
    expect(await provider.verifyOtp("+919876543210", "482913")).toEqual({ status: "expired" });
  });

  it("prevents resend before thirty seconds and allows it afterward", async () => {
    let now = 1_000;
    const provider = new DemoOtpProvider(
      () => now,
      () => "482913",
    );
    const first = await provider.sendOtp("+919876543210");
    expect(first.status).toBe("sent");
    expect(await provider.sendOtp("+919876543210")).toMatchObject({ status: "resend-wait" });
    now += 30_000;
    expect(await provider.sendOtp("+919876543210")).toMatchObject({ status: "sent" });
  });

  it("locks verification for five minutes after five incorrect attempts", async () => {
    let now = 1_000;
    const provider = new DemoOtpProvider(
      () => now,
      () => "482913",
    );
    await provider.sendOtp("+919876543210");
    for (let attempt = 0; attempt < 4; attempt += 1) {
      expect(await provider.verifyOtp("+919876543210", "000000")).toEqual({ status: "wrong" });
    }
    const locked = await provider.verifyOtp("+919876543210", "000000");
    expect(locked).toEqual({ status: "locked", lockedUntil: now + 5 * 60_000 });
    now += 5 * 60_000 - 1;
    expect((await provider.verifyOtp("+919876543210", "482913")).status).toBe("locked");
  });
});
