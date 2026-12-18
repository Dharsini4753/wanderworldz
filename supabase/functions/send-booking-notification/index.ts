const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const NOTIFIABLE_STATUSES = new Set([
  "Contacted",
  "Quote Sent",
  "Advance Received",
  "Confirmed",
  "Cancelled",
] as const);

type NotifiableStatus =
  | "Contacted"
  | "Quote Sent"
  | "Advance Received"
  | "Confirmed"
  | "Cancelled";

interface NotificationPayload {
  bookingId?: string;
  customerName?: string;
  phone?: string;
  destination?: string;
  status?: string;
  quoteAmount?: number | string | null;
  advanceAmount?: number | string | null;
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function normalizePhone(rawPhone: string): string {
  const cleaned = rawPhone.replace(/^whatsapp:/i, "").replace(/[^\d+]/g, "");
  if (!cleaned) return "";
  return cleaned.startsWith("+") ? cleaned : `+${cleaned}`;
}

function formatAmount(value: number | string | null | undefined): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? `INR ${value.toLocaleString("en-IN")}` : null;
  }
  return String(value).trim() || null;
}

function buildMessageBody(payload: NotificationPayload & { status: NotifiableStatus }): string {
  const name = payload.customerName?.trim() || "Traveler";
  const destination = payload.destination?.trim() || "your destination";
  const bookingRef = payload.bookingId?.trim() ? ` (${payload.bookingId.trim()})` : "";
  const quoteText = formatAmount(payload.quoteAmount);
  const advanceText = formatAmount(payload.advanceAmount);

  switch (payload.status) {
    case "Contacted":
      return `Hi ${name}, our WanderWorld concierge team has reviewed your booking request${bookingRef} for ${destination} and will follow up shortly with your customized itinerary.`;
    case "Quote Sent":
      return `Hi ${name}, your WanderWorld quote${bookingRef} for ${destination} is ready${quoteText ? ` (Total: ${quoteText}${advanceText ? `, Advance: ${advanceText}` : ""})` : ""}. Check My Trips to review and accept.`;
    case "Advance Received":
      return `Hi ${name}, we have received your advance payment${advanceText ? ` of ${advanceText}` : ""} for ${destination}${bookingRef}. Thank you! We are finalizing your booking confirmation.`;
    case "Confirmed":
      return `Hi ${name}, great news! Your WanderWorld trip to ${destination}${bookingRef} is now Confirmed. View your itinerary and trip details in My Trips.`;
    case "Cancelled":
      return `Hi ${name}, your WanderWorld booking${bookingRef} for ${destination} has been cancelled. Reply to this message if you need any assistance or wish to rebook.`;
  }
}

async function sendTwilioMessage({
  accountSid,
  authToken,
  from,
  to,
  body,
}: {
  accountSid: string;
  authToken: string;
  from: string;
  to: string;
  body: string;
}) {
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const credentials = btoa(`${accountSid}:${authToken}`);
  const formBody = new URLSearchParams({ From: from, To: to, Body: body });

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formBody.toString(),
  });

  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const detail = typeof data["message"] === "string" ? data["message"] : `HTTP ${response.status}`;
    throw new Error(detail);
  }
  return { sid: typeof data["sid"] === "string" ? data["sid"] : null };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  let payload: NotificationPayload;
  try {
    payload = (await req.json()) as NotificationPayload;
  } catch {
    return jsonResponse({ error: "Invalid JSON request body" }, 400);
  }

  const status = payload.status?.trim();
  if (!status || !NOTIFIABLE_STATUSES.has(status as NotifiableStatus)) {
    return jsonResponse({
      skipped: true,
      reason: "Status does not trigger customer SMS/WhatsApp notification.",
    });
  }

  const normalizedPhone = normalizePhone(payload.phone ?? "");
  if (!/^\+\d{7,15}$/.test(normalizedPhone)) {
    return jsonResponse({ error: "Missing or invalid customer phone number." }, 400);
  }

  const accountSid = Deno.env.get("TWILIO_ACCOUNT_SID")?.trim() ?? "";
  const authToken = Deno.env.get("TWILIO_AUTH_TOKEN")?.trim() ?? "";
  const smsFrom = Deno.env.get("TWILIO_SMS_FROM")?.trim() ?? "";
  const whatsappFromRaw = Deno.env.get("TWILIO_WHATSAPP_FROM")?.trim() ?? "";

  if (!accountSid || !authToken || !smsFrom || !whatsappFromRaw) {
    return jsonResponse({ error: "Twilio secrets are not configured." }, 500);
  }

  const whatsappFrom = whatsappFromRaw.startsWith("whatsapp:")
    ? whatsappFromRaw
    : `whatsapp:${whatsappFromRaw}`;
  const whatsappTo = `whatsapp:${normalizedPhone}`;
  const messageBody = buildMessageBody({
    ...payload,
    status: status as NotifiableStatus,
  });

  const [smsResult, whatsappResult] = await Promise.allSettled([
    sendTwilioMessage({
      accountSid,
      authToken,
      from: smsFrom.replace(/^whatsapp:/i, ""),
      to: normalizedPhone,
      body: messageBody,
    }),
    sendTwilioMessage({
      accountSid,
      authToken,
      from: whatsappFrom,
      to: whatsappTo,
      body: messageBody,
    }),
  ]);

  const sms =
    smsResult.status === "fulfilled"
      ? { sent: true, sid: smsResult.value.sid }
      : { sent: false, error: smsResult.reason instanceof Error ? smsResult.reason.message : "SMS failed" };

  const whatsapp =
    whatsappResult.status === "fulfilled"
      ? { sent: true, sid: whatsappResult.value.sid }
      : {
          sent: false,
          error: whatsappResult.reason instanceof Error ? whatsappResult.reason.message : "WhatsApp failed",
        };

  if (!sms.sent && !whatsapp.sent) {
    return jsonResponse({ ok: false, sms, whatsapp }, 502);
  }

  return jsonResponse({ ok: sms.sent && whatsapp.sent, sms, whatsapp });
});
