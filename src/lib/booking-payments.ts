export type PaymentStatus =
  "advance_pending" | "advance_submitted" | "advance_received" | "fully_paid";

export type AdminNotificationToggles = {
  newBooking: boolean;
  advanceSubmitted: boolean;
  cancellationRequests: boolean;
  tripReminders: boolean;
};

export type AdminSettings = {
  advancePercent: number;
  upiId: string;
  businessName: string;
  freeCancellationCutoffDays: number;
  refundPercent: number;
  reminderDays: number[];
  cancellationPolicy: string;
  notifications: AdminNotificationToggles;
};

export type PaymentSplit = {
  totalAmount: number;
  advanceAmount: number;
  balanceAmount: number;
  totalDisplayAmount: number;
  advanceDisplayAmount: number;
  balanceDisplayAmount: number;
};

export type CancellationRefund = {
  refundEligible: boolean;
  refundAmount: number;
};

export const ADMIN_SETTINGS_STORAGE_KEY = "wwz_admin_settings";
export const SETTINGS_CHANGED_EVENT = "wwz-admin-settings-change";
export const BOOKINGS_CHANGED_EVENT = "wwz-bookings-change";
export const ADMIN_FOLLOW_UP_STORAGE_KEY = "wwz_admin_booking_followups";
export const ADMIN_FOLLOW_UPS_CHANGED_EVENT = "wwz-admin-booking-followups-change";
export const ADMIN_BOOKINGS_CHANGED_EVENT = "wwz-admin-bookings-change";
export const ALLOWED_REMINDER_DAYS = [7, 3, 1] as const;
export const PAYMENT_STATUSES: PaymentStatus[] = [
  "advance_pending",
  "advance_submitted",
  "advance_received",
  "fully_paid",
];

export const DEFAULT_ADMIN_SETTINGS: AdminSettings = {
  advancePercent: 75,
  upiId: "",
  businessName: "WanderWorld",
  freeCancellationCutoffDays: 3,
  refundPercent: 100,
  reminderDays: [7, 3, 1],
  cancellationPolicy:
    "The advance is refundable only if you cancel more than 3 days before travel. " +
    "Within 3 days of travel, the advance is non-refundable because flights and stays are already arranged. " +
    "The balance is due after the trip is completed.",
  notifications: {
    newBooking: true,
    advanceSubmitted: true,
    cancellationRequests: true,
    tripReminders: true,
  },
};

export function validateAdminSettings(settings: AdminSettings): string[] {
  const errors: string[] = [];
  if (
    !Number.isInteger(settings.advancePercent) ||
    settings.advancePercent < 10 ||
    settings.advancePercent > 100
  ) {
    errors.push("Advance percentage must be between 10 and 100.");
  }
  if (
    !Number.isInteger(settings.freeCancellationCutoffDays) ||
    settings.freeCancellationCutoffDays < 0 ||
    settings.freeCancellationCutoffDays > 30
  ) {
    errors.push("Free-cancellation cutoff must be between 0 and 30 days.");
  }
  if (
    !Number.isInteger(settings.refundPercent) ||
    settings.refundPercent < 0 ||
    settings.refundPercent > 100
  ) {
    errors.push("Refund percentage must be between 0 and 100.");
  }
  if (!settings.businessName.trim()) errors.push("Enter a business name.");
  if (
    settings.upiId.trim() &&
    !/^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$/.test(settings.upiId.trim())
  ) {
    errors.push("Enter a valid UPI ID or leave it blank.");
  }
  if (!settings.cancellationPolicy.trim()) errors.push("Enter the cancellation and refund policy.");
  if (
    !Array.isArray(settings.reminderDays) ||
    settings.reminderDays.length === 0 ||
    settings.reminderDays.some((day) => !ALLOWED_REMINDER_DAYS.includes(day as 7 | 3 | 1))
  ) {
    errors.push("Reminder days must be selected from 7, 3, and 1.");
  }
  return errors;
}

export function readAdminSettings(): AdminSettings {
  const saved = window.localStorage.getItem(ADMIN_SETTINGS_STORAGE_KEY);
  if (!saved) return DEFAULT_ADMIN_SETTINGS;
  const parsed: unknown = JSON.parse(saved);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Saved admin settings must be an object.");
  }
  const value = parsed as Partial<AdminSettings>;
  const settings: AdminSettings = {
    ...DEFAULT_ADMIN_SETTINGS,
    ...value,
    notifications: {
      ...DEFAULT_ADMIN_SETTINGS.notifications,
      ...(value.notifications ?? {}),
    },
  };
  const errors = validateAdminSettings(settings);
  if (errors.length) throw new Error(`Saved admin settings are invalid: ${errors.join(" ")}`);
  return settings;
}

export function saveAdminSettings(settings: AdminSettings) {
  const errors = validateAdminSettings(settings);
  if (errors.length) throw new Error(errors.join(" "));
  window.localStorage.setItem(ADMIN_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  window.dispatchEvent(new Event(SETTINGS_CHANGED_EVENT));
}

export function splitPaymentAmount(
  totalAmount: number,
  advancePercent: number,
  displayCurrencyRate: number,
): PaymentSplit {
  if (!Number.isFinite(totalAmount) || totalAmount < 0) {
    throw new Error("Total amount must be a non-negative number.");
  }
  if (!Number.isInteger(advancePercent) || advancePercent < 10 || advancePercent > 100) {
    throw new Error("Advance percentage must be between 10 and 100.");
  }
  if (!Number.isFinite(displayCurrencyRate) || displayCurrencyRate <= 0) {
    throw new Error("Display currency rate must be greater than zero.");
  }

  const totalDisplayAmount = Math.round(totalAmount * displayCurrencyRate);
  const advanceDisplayAmount = Math.round((totalDisplayAmount * advancePercent) / 100);
  const balanceDisplayAmount = totalDisplayAmount - advanceDisplayAmount;
  const advanceAmount = advanceDisplayAmount / displayCurrencyRate;

  return {
    totalAmount,
    advanceAmount,
    balanceAmount: totalAmount - advanceAmount,
    totalDisplayAmount,
    advanceDisplayAmount,
    balanceDisplayAmount,
  };
}

export function getPaymentStatus(booking: { paymentStatus?: PaymentStatus }): PaymentStatus {
  return booking.paymentStatus ?? "advance_pending";
}

export function canSetConfirmed(currentStatus: string, paymentStatus: PaymentStatus): boolean {
  return (
    currentStatus === "Confirmed" ||
    paymentStatus === "advance_received" ||
    paymentStatus === "fully_paid"
  );
}

export function transitionPaymentStatus(
  current: PaymentStatus,
  next: PaymentStatus,
): PaymentStatus {
  const allowed: Record<PaymentStatus, PaymentStatus[]> = {
    advance_pending: ["advance_submitted", "advance_received"],
    advance_submitted: ["advance_received"],
    advance_received: ["fully_paid"],
    fully_paid: [],
  };
  if (current === next) return current;
  if (!allowed[current].includes(next)) {
    throw new Error(`Payment status cannot change from ${current} to ${next}.`);
  }
  return next;
}

export function getDaysBeforeTravel(travelDate: string, now = new Date()): number {
  const dateParts = travelDate.split("-").map(Number);
  if (dateParts.length !== 3 || dateParts.some((part) => !Number.isInteger(part))) {
    throw new Error("Travel date must use YYYY-MM-DD.");
  }
  const [year, month, day] = dateParts;
  const travelDay = Date.UTC(year!, month! - 1, day!);
  const parsedDate = new Date(travelDay);
  if (
    !Number.isFinite(travelDay) ||
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() !== month! - 1 ||
    parsedDate.getUTCDate() !== day
  ) {
    throw new Error("Travel date must be a valid calendar date.");
  }
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor((travelDay - today) / 86_400_000);
}

export function calculateCancellationRefund({
  daysBeforeTravel,
  cutoffDays,
  advanceAmount,
  refundPercent,
  paymentStatus,
}: {
  daysBeforeTravel: number;
  cutoffDays: number;
  advanceAmount: number;
  refundPercent: number;
  paymentStatus: PaymentStatus;
}): CancellationRefund {
  const refundEligible =
    daysBeforeTravel > cutoffDays &&
    (paymentStatus === "advance_received" || paymentStatus === "fully_paid") &&
    advanceAmount > 0;
  return {
    refundEligible,
    refundAmount: refundEligible ? (advanceAmount * refundPercent) / 100 : 0,
  };
}

export function claimReminderMilestone(
  notified: Record<string, number[]>,
  bookingId: string,
  days: number,
): { claimed: boolean; notified: Record<string, number[]> } {
  const previous = notified[bookingId] ?? [];
  if (previous.includes(days)) return { claimed: false, notified };
  return {
    claimed: true,
    notified: { ...notified, [bookingId]: [...previous, days] },
  };
}

export function buildWhatsAppLink(phone: string | undefined, message: string): string | null {
  if (!phone?.trim()) return null;
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildUpiLink({
  upiId,
  businessName,
  amountInRupees,
  bookingId,
}: {
  upiId: string;
  businessName: string;
  amountInRupees: number;
  bookingId: string;
}): string {
  const params = new URLSearchParams({
    pa: upiId,
    pn: businessName,
    am: amountInRupees.toFixed(2),
    cu: "INR",
    tn: bookingId,
  });
  return `upi://pay?${params.toString()}`;
}
