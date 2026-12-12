import { useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import {
  ADMIN_NOTIFICATIONS_STORAGE_KEY,
  NOTIFICATIONS_CHANGED_EVENT,
  markAdminNotificationsRead,
  readAdminNotifications,
  type AdminNotification,
} from "@/lib/admin-notifications";

export function AdminNotificationBell() {
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const refresh = () => {
      try {
        setNotifications(readAdminNotifications());
        setError("");
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not load notifications.");
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === ADMIN_NOTIFICATIONS_STORAGE_KEY) refresh();
    };
    refresh();
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, refresh);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const unreadCount = notifications.filter((notification) => !notification.readAt).length;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E8E2D6] bg-white text-[#142B3B] transition hover:border-[#C5A46D]"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B94E44] px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <section
          aria-label="Notifications"
          className="absolute right-0 top-full z-50 mt-2 w-[min(90vw,22rem)] overflow-hidden rounded-2xl border border-[#E8E2D6] bg-white shadow-xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[#EEE9DF] px-4 py-3">
            <h2 className="font-semibold text-[#142B3B]">Notifications</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  try {
                    markAdminNotificationsRead();
                    setError("");
                  } catch (caught) {
                    setError(
                      caught instanceof Error
                        ? caught.message
                        : "Could not mark notifications as read.",
                    );
                  }
                }}
                className="text-xs font-semibold text-[#80683F] hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-[65vh] overflow-y-auto p-2">
            {error ? (
              <p role="alert" className="p-4 text-sm text-rose-700">
                {error}
              </p>
            ) : notifications.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">No notifications yet.</p>
            ) : (
              notifications.map((notification) => (
                <article
                  key={notification.id}
                  className={`rounded-xl p-3 ${notification.readAt ? "" : "bg-[#F5F2EA]"}`}
                >
                  <div className="flex items-start gap-2">
                    {!notification.readAt && (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#80683F]" />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#142B3B]">{notification.title}</p>
                      <p className="mt-1 break-words text-xs leading-relaxed text-slate-600">
                        {notification.message}
                      </p>
                      <time
                        dateTime={notification.createdAt}
                        className="mt-1 block text-[10px] text-slate-400"
                      >
                        {new Date(notification.createdAt).toLocaleString()}
                      </time>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
