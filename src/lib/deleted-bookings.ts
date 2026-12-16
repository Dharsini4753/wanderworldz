import type { CustomerBookingRecord } from "@/lib/customer-bookings";

export const DELETED_BOOKING_IDS_KEY = "deleted_booking_ids";
const LEGACY_DELETED_BOOKING_IDS_KEY = "wwz_deleted_booking_ids_v1";
const memoryDeletedBookingIds = new Set<string>();

export function isDemoBookingRecord(booking: { id?: unknown; destination?: unknown; packageTitle?: unknown }) {
  const id = typeof booking.id === "string" ? booking.id.trim() : "";
  const destination = typeof booking.destination === "string" ? booking.destination.trim().toLowerCase() : "";
  const packageTitle = typeof booking.packageTitle === "string" ? booking.packageTitle.trim().toLowerCase() : "";
  return /^WWZ-\d{3}$/.test(id) || /^WWZ-\d{10,}$/.test(id) ||
    (destination === "maldives atoll" && packageTitle.includes("royal lagoon")) ||
    (destination === "kyoto zen heritage" && packageTitle.includes("cultural zen"));
}

export function readDeletedBookingIds(): string[] {
  if (typeof window === "undefined") return Array.from(memoryDeletedBookingIds);
  try {
    for (const key of [DELETED_BOOKING_IDS_KEY, LEGACY_DELETED_BOOKING_IDS_KEY]) {
      const saved: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
      if (Array.isArray(saved)) {
        saved.forEach((value) => {
          if (typeof value === "string") memoryDeletedBookingIds.add(value);
        });
      }
    }
    window.localStorage.setItem(DELETED_BOOKING_IDS_KEY, JSON.stringify(Array.from(memoryDeletedBookingIds)));
    window.localStorage.removeItem(LEGACY_DELETED_BOOKING_IDS_KEY);
  } catch {
    // Keep the in-memory tombstones when storage is unavailable.
  }
  return Array.from(memoryDeletedBookingIds);
}

export function markBookingDeleted(booking: Pick<CustomerBookingRecord, "id" | "databaseId">) {
  const identifiers = [booking.id, booking.databaseId].filter((value): value is string => Boolean(value));
  identifiers.forEach((id) => memoryDeletedBookingIds.add(id));
  const all = new Set([...readDeletedBookingIds(), ...identifiers]);
  const bounded = Array.from(all);
  try {
    window.localStorage.setItem(DELETED_BOOKING_IDS_KEY, JSON.stringify(bounded));
  } catch {
    // The caller still filters its current UI state if storage is unavailable.
  }
  return bounded;
}

export function isBookingDeleted(booking: { id?: string; databaseId?: string }, deletedIds?: Set<string>) {
  const deleted = deletedIds ?? new Set(readDeletedBookingIds());
  return Boolean((booking.id && deleted.has(booking.id)) || (booking.databaseId && deleted.has(booking.databaseId)));
}

export function cleanBookingArray<T extends { id?: unknown; databaseId?: unknown; destination?: unknown; packageTitle?: unknown }>(
  rows: T[],
): T[] {
  const clean = rows.filter((row) => {
    if (!row || typeof row !== "object") return false;
    if (isDemoBookingRecord(row)) {
      const id = typeof row.id === "string" ? row.id : "";
      const databaseId = typeof row.databaseId === "string" ? row.databaseId : undefined;
      if (id) markBookingDeleted({ id, ...(databaseId ? { databaseId } : {}) });
      return false;
    }
    const id = typeof row.id === "string" ? row.id : undefined;
    const databaseId = typeof row.databaseId === "string" ? row.databaseId : undefined;
    return !isBookingDeleted({ ...(id ? { id } : {}), ...(databaseId ? { databaseId } : {}) });
  });
  return clean;
}
