import type { CancellationRequest, CustomerBookingRecord } from "@/lib/customer-bookings";
import { shouldAutoCompleteBooking } from "@/lib/booking-payments";
import { isBookingDeleted, markBookingDeleted } from "@/lib/deleted-bookings";
import { supabase } from "@/lib/supabase";
import { saveCustomerProfile } from "@/lib/customer-profile";

type BookingRow = Record<string, unknown>;
const cachedBookings = new Map<string, CustomerBookingRecord>();

const objectValue = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const numberValue = (value: unknown, fallback = 0) =>
  typeof value === "number" ? value : Number(value ?? fallback);

export function mapSupabaseBooking(row: BookingRow): CustomerBookingRecord {
  const estimate = objectValue(row["estimate_snapshot"]);
  const stay = objectValue(row["stay_snapshot"]);
  const breakdown = objectValue(estimate["estimatedBreakdown"]);
  const rates = objectValue(row["rates_snapshot"]);
  const quote = objectValue(row["quote"]);
  const submissions = Array.isArray(row["booking_payment_submissions"])
    ? (row["booking_payment_submissions"] as BookingRow[])
    : [];
  const latestSubmission = [...submissions].sort(
    (first, second) => String(second["submitted_at"] ?? "").localeCompare(String(first["submitted_at"] ?? "")),
  )[0];
  const cancellations = Array.isArray(row["booking_cancellation_requests"])
    ? (row["booking_cancellation_requests"] as BookingRow[])
    : [];
  const latestCancellation = [...cancellations].sort(
    (first, second) => String(second["created_at"] ?? "").localeCompare(String(first["created_at"] ?? "")),
  )[0];
  const amount = numberValue(row["total_amount"]);
  const code = String(row["booking_code"] ?? row["id"] ?? "");
  const totalLabel = String(estimate["totalCost"] ?? `$${amount.toFixed(2)}`);
  const cancellationReason = String(row["cancellation_reason"] ?? "").trim();

  return {
    id: code,
    databaseId: String(row["id"] ?? ""),
    userId: String(row["user_id"] ?? ""),
    destination: String(row["destination"] ?? "Trip"),
    destinationId: String(row["destination_id"] ?? ""),
    packageTitle: String(row["package_title"] ?? "WanderWorld trip"),
    date: String(row["travel_date"] ?? ""),
    guests: numberValue(row["guests"], 1),
    price: totalLabel,
    totalCost: totalLabel,
    status: (row["status"] as CustomerBookingRecord["status"]) ?? "Upcoming",
    totalAmount: amount,
    advanceAmount: numberValue(row["advance_amount"]),
    balanceAmount: numberValue(row["balance_amount"]),
    paymentStatus: latestSubmission?.["status"] === "submitted" && row["payment_status"] === "advance_pending"
      ? "advance_submitted"
      : (row["payment_status"] as CustomerBookingRecord["paymentStatus"]) ?? "advance_pending",
    advanceReference: String(latestSubmission?.["reference"] ?? estimate["advanceReference"] ?? ""),
    advanceSubmittedAt: String(latestSubmission?.["submitted_at"] ?? estimate["advanceSubmittedAt"] ?? ""),
    advanceReceivedAt: String(estimate["advanceReceivedAt"] ?? ""),
    balanceReceivedAt: String(estimate["balanceReceivedAt"] ?? ""),
    policyAcceptedAt: String(row["policy_accepted_at"] ?? ""),
    ...(cancellationReason ? { cancellationReason } : {}),
    ...(latestCancellation
      ? {
          cancellationRequest: {
            requestedAt: String(latestCancellation["created_at"] ?? ""),
            daysBeforeTravel: numberValue(latestCancellation["days_before_travel"]),
            refundEligible: Boolean(latestCancellation["refund_eligible"]),
            refundAmount: numberValue(latestCancellation["refund_amount"]),
            reason: String(latestCancellation["reason"] ?? ""),
            status: latestCancellation["status"] as CancellationRequest["status"],
            ...(latestCancellation["refund_sent_at"] ? { refundSentAt: String(latestCancellation["refund_sent_at"]) } : {}),
            ...(latestCancellation["refund_reference"] ? { refundReference: String(latestCancellation["refund_reference"]) } : {}),
          },
        }
      : {}),
    refundCutoffDays: numberValue(estimate["refundCutoffDays"]),
    refundPercent: numberValue(estimate["refundPercent"], 100),
    statusHistory: Array.isArray(row["status_history"])
      ? (row["status_history"] as CustomerBookingRecord["statusHistory"])
      : [],
    nights: numberValue(row["nights"]),
    tripDays: numberValue(row["trip_days"]),
    rooms: numberValue(row["rooms"]),
    selectedNearby: Array.isArray(row["selected_nearby"])
      ? row["selected_nearby"].map(String)
      : [],
    stayOptionId: String(row["stay_option_id"] ?? ""),
    stayName: String(stay["name"] ?? ""),
    stayArea: String(stay["area"] ?? ""),
    stayTier: stay["tier"] as CustomerBookingRecord["stayTier"],
    pricePerNightAtBooking: numberValue(stay["pricePerNightAtBooking"]),
    priceSource: stay["priceSource"] as CustomerBookingRecord["priceSource"],
    transportMode: String(estimate["transportMode"] ?? ""),
    estimatedBreakdown: breakdown as CustomerBookingRecord["estimatedBreakdown"],
    ratesSnapshot: rates as CustomerBookingRecord["ratesSnapshot"],
    estimateInput: objectValue(estimate["estimateInput"]) as CustomerBookingRecord["estimateInput"],
    mealPreference: objectValue(row["meal_preference"]) as unknown as CustomerBookingRecord["mealPreference"],
    quote: quote as unknown as CustomerBookingRecord["quote"],
    quoteHistory: Array.isArray(row["quote_history"])
      ? (row["quote_history"] as CustomerBookingRecord["quoteHistory"])
      : [],
    fullName: String(row["customer_name"] ?? ""),
    customerName: String(row["customer_name"] ?? ""),
    email: String(row["customer_email"] ?? ""),
    phone: String(row["customer_phone"] ?? ""),
    phoneCountryCode: String(row["phone_country_code"] ?? ""),
    phoneVerified: Boolean(estimate["phoneVerified"]),
    phoneVerifiedAt: String(estimate["phoneVerifiedAt"] ?? ""),
    otpMode: estimate["otpMode"] === "sms" ? "sms" : "demo",
    bookedAt: String(row["booked_at"] ?? row["created_at"] ?? ""),
  } as unknown as CustomerBookingRecord;
}

function rememberBookings(rows: CustomerBookingRecord[]) {
  const activeRows = rows.filter((row) => !isBookingDeleted(row));
  for (const row of activeRows) cachedBookings.set(row.id, row);
  return activeRows;
}

export async function persistAdminBookingChanges(booking: CustomerBookingRecord) {
  if (!supabase || !booking.databaseId) return;
  const estimate = {
    totalCost: booking.totalCost,
    transportMode: booking.transportMode,
    estimatedBreakdown: booking.estimatedBreakdown,
    estimateInput: booking.estimateInput,
    refundCutoffDays: booking.refundCutoffDays,
    refundPercent: booking.refundPercent,
    advancePercent: booking.advancePercent,
    ...(booking.advanceReference ? { advanceReference: booking.advanceReference } : {}),
    ...(booking.advanceSubmittedAt ? { advanceSubmittedAt: booking.advanceSubmittedAt } : {}),
    ...(booking.advanceReceivedAt ? { advanceReceivedAt: booking.advanceReceivedAt } : {}),
    ...(booking.balanceReceivedAt ? { balanceReceivedAt: booking.balanceReceivedAt } : {}),
    phoneVerified: booking.phoneVerified,
    phoneVerifiedAt: booking.phoneVerifiedAt,
    otpMode: booking.otpMode,
  };
  const cancellationReason =
    (booking as CustomerBookingRecord & { cancellationReason?: string }).cancellationReason?.trim() ||
    booking.cancellationRequest?.reason?.trim() ||
    "";
  const { data: updatedRow, error } = await supabase
    .from("bookings")
    .update({
      status: booking.status,
      ...(cancellationReason ? { cancellation_reason: cancellationReason } : {}),
      payment_status: booking.paymentStatus ?? "advance_pending",
      total_amount: booking.totalAmount ?? 0,
      advance_amount: booking.advanceAmount ?? 0,
      balance_amount: booking.balanceAmount ?? 0,
      meal_preference: booking.mealPreference ?? {},
      quote: booking.quote ?? {},
      quote_history: booking.quoteHistory ?? [],
      status_history: booking.statusHistory ?? [],
      rates_snapshot: booking.ratesSnapshot ?? {},
      estimate_snapshot: estimate,
    })
    .eq("id", booking.databaseId)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  // A row deleted elsewhere updates nothing and raises no error, so say so
  // instead of letting the change look saved.
  if (!updatedRow) {
    console.warn("Booking row no longer exists in Supabase", booking.id);
    return;
  }
  if (booking.cancellationRequest) {
    const { data: request, error: requestError } = await supabase
      .from("booking_cancellation_requests")
      .select("id, status, refund_reference, refund_sent_at")
      .eq("booking_id", booking.databaseId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (requestError) throw new Error(requestError.message);
    if (
      request &&
      (request.status !== booking.cancellationRequest.status ||
        request.refund_reference !== (booking.cancellationRequest.refundReference ?? null) ||
        request.refund_sent_at !== (booking.cancellationRequest.refundSentAt ?? null))
    ) {
      const { data: authData } = await supabase.auth.getUser();
      const { error: updateError } = await supabase
        .from("booking_cancellation_requests")
        .update({
          reason: booking.cancellationRequest.reason,
          days_before_travel: booking.cancellationRequest.daysBeforeTravel,
          refund_eligible: booking.cancellationRequest.refundEligible,
          refund_amount: booking.cancellationRequest.refundAmount,
          status: booking.cancellationRequest.status,
          refund_sent_at: booking.cancellationRequest.refundSentAt ?? null,
          refund_reference: booking.cancellationRequest.refundReference ?? null,
          reviewed_by: authData.user?.id ?? null,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", request.id);
      if (updateError) throw new Error(updateError.message);
    }
  }
  cachedBookings.set(booking.id, booking);
}

export async function deleteAdminBookingFromSupabase(booking: CustomerBookingRecord) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = booking.databaseId
    ? await supabase
        .from("bookings")
        .delete()
        .eq("id", booking.databaseId)
        .select("id")
        .maybeSingle()
    : await supabase
        .from("bookings")
        .delete()
        .eq("booking_code", booking.id)
        .select("id")
        .maybeSingle();
  if (error) throw new Error(error.message);

  cachedBookings.delete(booking.id);
  markBookingDeleted(booking);
  window.dispatchEvent(new Event("wwz-bookings-change"));
  return Boolean(data);
}

export async function submitBookingPaymentReference(booking: CustomerBookingRecord, reference: string) {
  if (!supabase || !booking.databaseId) throw new Error("This booking is not connected to Supabase.");
  const { data, error: authError } = await supabase.auth.getUser();
  if (authError || !data.user) throw new Error("Sign in to your customer account and try again.");
  const { error } = await supabase.from("booking_payment_submissions").insert({
    booking_id: booking.databaseId,
    user_id: data.user.id,
    reference,
    amount: booking.quote?.advanceAmount ?? booking.advanceAmount ?? 0,
  });
  if (error) throw new Error(error.message);
  window.dispatchEvent(new Event("wwz-bookings-change"));
}

export async function submitBookingCancellation(
  booking: CustomerBookingRecord,
  request: { reason: string; daysBeforeTravel: number; refundEligible: boolean; refundAmount: number },
) {
  if (!supabase || !booking.databaseId) throw new Error("This booking is not connected to Supabase.");
  const { data, error: authError } = await supabase.auth.getUser();
  if (authError || !data.user) throw new Error("Sign in to your customer account and try again.");
  const { error } = await supabase.from("booking_cancellation_requests").insert({
    booking_id: booking.databaseId,
    user_id: data.user.id,
    reason: request.reason,
    days_before_travel: request.daysBeforeTravel,
    refund_eligible: request.refundEligible,
    refund_amount: request.refundAmount,
    status: "requested",
  });
  if (error) throw new Error(error.message);
  window.dispatchEvent(new Event("wwz-bookings-change"));
}

export async function acceptSupabaseBookingQuote(booking: CustomerBookingRecord) {
  if (!supabase || !booking.databaseId) throw new Error("This booking is not connected to Supabase.");
  const { error } = await supabase.rpc("wwz_accept_booking_quote", { booking_row_id: booking.databaseId });
  if (error) throw new Error(error.message);
  window.dispatchEvent(new Event("wwz-bookings-change"));
}

export async function markSupabaseBookingQuoteRead(booking: CustomerBookingRecord) {
  if (!supabase || !booking.databaseId) throw new Error("This booking is not connected to Supabase.");
  const { error } = await supabase.rpc("wwz_mark_booking_quote_read", {
    booking_row_id: booking.databaseId,
  });
  if (error) throw new Error(error.message);
  window.dispatchEvent(new Event("wwz-bookings-change"));
}

export async function insertCustomerBooking(
  values: Omit<CustomerBookingRecord, "databaseId"> & { destinationId: string },
) {
  if (!supabase) throw new Error("Supabase is not configured. Please try again later.");
  const { data: authData, error: authError } = await supabase.auth.getUser();
  const user = authData.user;
  if (authError || !user) throw new Error("Sign in to your customer account before booking.");
  if (user.email?.toLowerCase() !== values.email.toLowerCase()) {
    throw new Error("Use the email address for the account you just signed in to.");
  }

  // The profile is a convenience copy for the admin view; a failure there must
  // not stop the booking itself from being created.
  try {
    await saveCustomerProfile(user.id, {
      fullName: values.customerName,
      phone: values.phone,
      phoneCountryCode: values.phoneCountryCode,
    });
  } catch (caught) {
    console.error("Could not save the customer profile before booking", caught);
  }

  const { data, error } = await supabase
    .from("bookings")
    .insert({
      booking_code: values.id,
      user_id: user.id,
      destination_id: values.destinationId || null,
      destination: values.destination,
      package_title: values.packageTitle,
      travel_date: values.date,
      guests: values.guests,
      customer_name: values.customerName,
      customer_email: values.email,
      customer_phone: values.phone,
      phone_country_code: values.phoneCountryCode ?? null,
      status: "Upcoming",
      payment_status: "advance_pending",
      total_amount: values.totalAmount ?? 0,
      advance_amount: values.advanceAmount ?? 0,
      balance_amount: values.balanceAmount ?? 0,
      currency: "USD",
      nights: values.nights ?? null,
      trip_days: values.tripDays ?? null,
      rooms: values.rooms ?? null,
      stay_option_id: values.stayOptionId ?? null,
      stay_snapshot: {
        name: values.stayName,
        area: values.stayArea,
        tier: values.stayTier,
        pricePerNightAtBooking: values.pricePerNightAtBooking,
        priceSource: values.priceSource,
      },
      selected_nearby: values.selectedNearby ?? [],
      estimate_snapshot: {
        totalCost: values.totalCost,
        transportMode: values.transportMode,
        estimatedBreakdown: values.estimatedBreakdown,
        estimateInput: values.estimateInput,
        refundCutoffDays: values.refundCutoffDays,
        refundPercent: values.refundPercent,
        advancePercent: values.advancePercent,
        phoneVerified: values.phoneVerified,
        phoneVerifiedAt: values.phoneVerifiedAt,
        otpMode: values.otpMode,
      },
      rates_snapshot: values.ratesSnapshot ?? {},
      meal_preference: values.mealPreference ?? {},
      quote: values.quote ?? {},
      quote_history: values.quoteHistory ?? [],
      status_history: values.statusHistory ?? [],
      policy_accepted_at: values.policyAcceptedAt,
      booked_at: values.bookedAt,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return mapSupabaseBooking(data as BookingRow);
}

export async function loadBookingsForCurrentCustomer() {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return null;

  const { data, error } = await supabase
    .from("bookings")
    .select("*, booking_payment_submissions(status, reference, submitted_at), booking_cancellation_requests(status, reason, days_before_travel, refund_eligible, refund_amount, refund_sent_at, refund_reference, created_at)")
    .eq("user_id", authData.user.id)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  // A customer with no bookings gets an empty array, never a crash.
  return rememberBookings((data ?? []).map((row) => mapSupabaseBooking(row as BookingRow)));
}

export async function loadBookingsForAdmin() {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) throw new Error("Sign in as an administrator to view bookings.");

  const { data: adminRow, error: adminError } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", authData.user.id)
    .maybeSingle();
  if (adminError || !adminRow) throw new Error("This account is not authorized to view bookings.");

  const { data, error } = await supabase
    .from("bookings")
    .select("*, booking_payment_submissions(status, reference, submitted_at), booking_cancellation_requests(status, reason, days_before_travel, refund_eligible, refund_amount, refund_sent_at, refund_reference, created_at)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  const bookingRows = data ?? [];
  const userIds = [
    ...new Set(bookingRows.map((row) => String((row as BookingRow)["user_id"] ?? "")).filter(Boolean)),
  ];
  const profileByUserId = new Map<
    string,
    { full_name?: string | null; phone?: string | null; phone_country_code?: string | null }
  >();
  if (userIds.length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, phone, phone_country_code")
      .in("id", userIds);
    for (const profile of profiles ?? []) {
      const id = String((profile as BookingRow)["id"] ?? "");
      if (id) {
        profileByUserId.set(id, profile as {
          full_name?: string | null;
          phone?: string | null;
          phone_country_code?: string | null;
        });
      }
    }
  }

  const mapped = bookingRows.map((row) => {
    const record = mapSupabaseBooking(row as BookingRow);
    const profile = record.userId ? profileByUserId.get(record.userId) : undefined;
    if (!profile) return record;
    const profileName = profile.full_name?.trim() || "";
    const profilePhone = profile.phone?.trim() || "";
    const profileCountryCode = profile.phone_country_code?.trim() || "";
    return {
      ...record,
      fullName: profileName || record.fullName || record.customerName,
      customerName: record.customerName || profileName,
      phone: record.phone || profilePhone,
      phoneCountryCode: record.phoneCountryCode || profileCountryCode,
    };
  });

  const activeRows = rememberBookings(mapped);
  const completedRows = await Promise.all(
    activeRows.map(async (booking) => {
      if (!shouldAutoCompleteBooking(booking)) return booking;
      const completedBooking: CustomerBookingRecord = {
        ...booking,
        status: "Completed",
        statusHistory: [
          ...(booking.statusHistory ?? []),
          { status: "Completed", at: new Date().toISOString() },
        ],
      };
      try {
        await persistAdminBookingChanges(completedBooking);
        return completedBooking;
      } catch (caught) {
        console.error("Failed to auto-complete booking in Supabase", booking.id, caught);
        return booking;
      }
    }),
  );
  return rememberBookings(completedRows);
}

export function getCachedSupabaseBooking(bookingCode: string) {
  return cachedBookings.get(bookingCode);
}
