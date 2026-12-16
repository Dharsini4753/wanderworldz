export type OtpMode = "demo" | "sms";

export type OtpSendResult =
  | { status: "sent"; mode: OtpMode; demoCode?: string; expiresAt: number; resendAt: number }
  | { status: "resend-wait"; resendAt: number };

export type OtpVerificationResult =
  | { status: "verified" }
  | { status: "wrong" }
  | { status: "expired" }
  | { status: "locked"; lockedUntil: number };

export interface OtpProvider {
  sendOtp(e164Phone: string): Promise<OtpSendResult>;
  verifyOtp(e164Phone: string, code: string): Promise<OtpVerificationResult>;
}

interface OtpAttempt {
  code: string;
  expiresAt: number;
  resendAt: number;
  attempts: number;
  lockedUntil: number;
}

export class DemoOtpProvider implements OtpProvider {
  private readonly attempts = new Map<string, OtpAttempt>();

  constructor(
    private readonly now: () => number = Date.now,
    private readonly generateCode: () => string = () =>
      String(Math.floor(Math.random() * 1_000_000)).padStart(6, "0"),
  ) {}

  async sendOtp(e164Phone: string): Promise<OtpSendResult> {
    const now = this.now();
    const existing = this.attempts.get(e164Phone);
    if (existing && now < existing.resendAt) {
      return { status: "resend-wait", resendAt: existing.resendAt };
    }

    const attempt: OtpAttempt = {
      code: this.generateCode(),
      expiresAt: now + 5 * 60_000,
      resendAt: now + 30_000,
      attempts: existing?.attempts ?? 0,
      lockedUntil: existing?.lockedUntil ?? 0,
    };
    this.attempts.set(e164Phone, attempt);
    return {
      status: "sent",
      mode: "demo",
      demoCode: attempt.code,
      expiresAt: attempt.expiresAt,
      resendAt: attempt.resendAt,
    };
  }

  async verifyOtp(e164Phone: string, code: string): Promise<OtpVerificationResult> {
    const attempt = this.attempts.get(e164Phone);
    if (!attempt) return { status: "expired" };

    const now = this.now();
    if (now < attempt.lockedUntil) {
      return { status: "locked", lockedUntil: attempt.lockedUntil };
    }
    if (now >= attempt.expiresAt) {
      return { status: "expired" };
    }
    if (code === attempt.code) return { status: "verified" };

    attempt.attempts += 1;
    if (attempt.attempts >= 5) {
      attempt.lockedUntil = now + 5 * 60_000;
      return { status: "locked", lockedUntil: attempt.lockedUntil };
    }
    return { status: "wrong" };
  }
}

export const otpProvider: OtpProvider = new DemoOtpProvider();
