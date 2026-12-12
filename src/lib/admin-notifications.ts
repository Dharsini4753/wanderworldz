import {
  claimReminderMilestone,
  getDaysBeforeTravel,
  readAdminSettings,
  type AdminNotificationToggles,
} from "@/lib/booking-payments";

export type AdminNotificationKind = keyof AdminNotificationToggles;

export type AdminNotification = {
  id: string;
  kind: AdminNotificationKind;
  title: string;
  message: string;
  createdAt: string;
  dedupeKey: string;
  readAt?: string;
};

export type ReminderBooking = {
  id: string;
  destination: string;
  date: string;
};

export const ADMIN_NOTIFICATIONS_STORAGE_KEY = "wwz_admin_notifications";
export const REMINDER_MILESTONES_STORAGE_KEY = "wwz_trip_reminder_milestones";
export const NOTIFICATIONS_CHANGED_EVENT = "wwz-admin-notifications-change";

function dispatchNotificationsChanged() {
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
}

export function readAdminNotifications(): AdminNotification[] {
  const saved = window.localStorage.getItem(ADMIN_NOTIFICATIONS_STORAGE_KEY);
  if (!saved) return [];
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) {
    throw new Error("Saved admin notifications must be an array.");
  }
  return parsed as AdminNotification[];
}

export function createAdminNotification({
  kind,
  title,
  message,
  dedupeKey,
  now = new Date(),
}: {
  kind: AdminNotificationKind;
  title: string;
  message: string;
  dedupeKey: string;
  now?: Date;
}): boolean {
  const settings = readAdminSettings();
  if (!settings.notifications[kind]) return false;

  const notifications = readAdminNotifications();
  if (notifications.some((item) => item.dedupeKey === dedupeKey)) return false;
  notifications.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    title,
    message,
    createdAt: now.toISOString(),
    dedupeKey,
  });
  window.localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
  dispatchNotificationsChanged();
  return true;
}

export function markAdminNotificationsRead() {
  const now = new Date().toISOString();
  const notifications = readAdminNotifications().map((notification) => ({
    ...notification,
    readAt: notification.readAt ?? now,
  }));
  window.localStorage.setItem(ADMIN_NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
  dispatchNotificationsChanged();
}

export function readReminderMilestones(): Record<string, number[]> {
  const saved = window.localStorage.getItem(REMINDER_MILESTONES_STORAGE_KEY);
  if (!saved) return {};
  const parsed: unknown = JSON.parse(saved);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Saved reminder milestones must be an object.");
  }
  return parsed as Record<string, number[]>;
}

export function processTripReminderNotifications(
  bookings: ReminderBooking[],
  followUps: Record<string, { status: string }>,
  now = new Date(),
): number {
  const settings = readAdminSettings();
  if (!settings.notifications.tripReminders) return 0;

  let milestones = readReminderMilestones();
  let created = 0;
  let claimedAny = false;
  for (const booking of bookings) {
    if (followUps[booking.id]?.status !== "Confirmed") continue;
    const daysBeforeTravel = getDaysBeforeTravel(booking.date, now);
    if (!settings.reminderDays.includes(daysBeforeTravel)) continue;
    const claim = claimReminderMilestone(milestones, booking.id, daysBeforeTravel);
    if (!claim.claimed) continue;

    milestones = claim.notified;
    claimedAny = true;
    const didCreate = createAdminNotification({
      kind: "tripReminders",
      title: "Upcoming confirmed trip",
      message: `Trip to ${booking.destination} starts in ${daysBeforeTravel} days.`,
      dedupeKey: `trip-reminder:${booking.id}:${daysBeforeTravel}`,
      now,
    });
    if (didCreate) created += 1;
  }

  if (claimedAny) {
    window.localStorage.setItem(REMINDER_MILESTONES_STORAGE_KEY, JSON.stringify(milestones));
  }
  return created;
}
