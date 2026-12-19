import React, { useState } from "react";
import {
  CalendarCheck,
  CalendarClock,
  ContactRound,
  FolderCheck,
  Globe,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquareText,
  Package,
  Settings,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { useWander } from "../context/WanderContext";
import type { AdminTab } from "../lib/admin-tabs";
import { AdminNotificationBell } from "@/components/AdminNotificationBell";
import { useAdminSettings } from "@/lib/use-admin-settings";

interface AdminLayoutProps {
  activeTab: AdminTab;
  setActiveTab: (tab: AdminTab) => void;
  onLogout: () => void;
  theme: "light" | "dark";
  pendingBookingCount: number;
  confirmedBookingCount?: number;
  completedBookingCount?: number;
  cancelledBookingCount?: number;
  upcomingReminderCount?: number;
  pageTitle: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "new-bookings", label: "New Bookings", icon: CalendarCheck },
  { id: "confirmed-trips", label: "Confirmed Trips", icon: CalendarClock },
  { id: "cancelled-bookings", label: "Cancelled Bookings", icon: XCircle },
  { id: "customer-details", label: "Completed Tours", icon: FolderCheck },
  { id: "customers", label: "Customers", icon: ContactRound },
  { id: "wishlist", label: "Wishlist Analytics", icon: Heart },
  { id: "feedback", label: "Customer Feedback", icon: MessageSquareText },
  { id: "packages", label: "Tour Packages", icon: Package },
  { id: "destinations", label: "Destinations", icon: MapPin },
  { id: "profile", label: "Admin Profile", icon: UserRound },
  { id: "settings", label: "Settings", icon: Settings },
] as const;

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeTab,
  setActiveTab,
  onLogout,
  theme,
  pendingBookingCount,
  confirmedBookingCount = 0,
  completedBookingCount = 0,
  cancelledBookingCount = 0,
  upcomingReminderCount = 0,
  pageTitle,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { userProfile } = useWander();
  const { settings } = useAdminSettings();
  const normalizedTab = activeTab === "bookings" ? "new-bookings" : activeTab;
  const currentPage =
    pageTitle || NAV_ITEMS.find((item) => item.id === normalizedTab)?.label || "Dashboard";
  const accountName = settings.adminName?.trim() || userProfile.name || "Dharsini";
  const initials = accountName.trim().charAt(0).toUpperCase() || "W";

  const handleNavigation = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileOpen(false);
  };

  const navigation = (mobile = false) => (
    <nav aria-label="Admin operations" className={mobile ? "space-y-1" : "space-y-1.5"}>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = normalizedTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavigation(item.id)}
            aria-current={isActive ? "page" : undefined}
            className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium transition ${
              isActive
                ? "bg-[#C5A46D] text-[#142B3B] shadow-[0_8px_20px_-12px_rgba(197,164,109,0.8)]"
                : "text-white hover:bg-white/[0.07] hover:text-white"
            }`}
          >
            <Icon
              className={`h-[18px] w-[18px] shrink-0 ${isActive ? "text-[#142B3B]" : "text-[#C5A46D]"}`}
            />
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.id === "new-bookings" && pendingBookingCount > 0 && (
              <span
                aria-label={`${pendingBookingCount} new booking${pendingBookingCount === 1 ? "" : "s"}`}
                aria-live="polite"
                aria-atomic="true"
                className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold ${
                  isActive ? "bg-[#142B3B]/10 text-[#142B3B]" : "bg-[#C5A46D] text-[#142B3B]"
                }`}
              >
                {pendingBookingCount}
              </span>
            )}
            {item.id === "confirmed-trips" && upcomingReminderCount > 0 && (
              <span
                aria-label={`${upcomingReminderCount} confirmed trip${upcomingReminderCount === 1 ? "" : "s"} starting within 3 days`}
                className="min-w-5 rounded-full bg-amber-300 px-1.5 py-0.5 text-center text-[10px] font-bold text-[#142B3B]"
              >
                {upcomingReminderCount} soon
              </span>
            )}
            {item.id === "confirmed-trips" && confirmedBookingCount > 0 && (
              <span
                aria-label={`${confirmedBookingCount} confirmed trip${confirmedBookingCount === 1 ? "" : "s"}`}
                className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold ${
                  isActive ? "bg-[#142B3B]/10 text-[#142B3B]" : "bg-emerald-400/20 text-emerald-200"
                }`}
              >
                {confirmedBookingCount}
              </span>
            )}
            {item.id === "customer-details" && completedBookingCount > 0 && (
              <span
                aria-label={`${completedBookingCount} completed tour${completedBookingCount === 1 ? "" : "s"}`}
                className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold ${
                  isActive ? "bg-[#142B3B]/10 text-[#142B3B]" : "bg-white/15 text-[#E4C98F]"
                }`}
              >
                {completedBookingCount}
              </span>
            )}
            {item.id === "cancelled-bookings" && cancelledBookingCount > 0 && (
              <span
                aria-label={`${cancelledBookingCount} cancelled booking${cancelledBookingCount === 1 ? "" : "s"}`}
                className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold ${
                  isActive ? "bg-[#142B3B]/10 text-[#142B3B]" : "bg-rose-400/20 text-rose-200"
                }`}
              >
                {cancelledBookingCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  const sidebarContent = (
    <>
      <a
        href="/wanderworldz/"
        className="flex items-center gap-3 px-5 py-6"
        aria-label="Wanderworldz public website"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#C5A46D]/45 bg-[#C5A46D] font-display text-2xl font-bold text-[#142B3B] shadow-lg shadow-black/20">
          W
        </span>
        <span className="min-w-0">
          <span className="block truncate font-display text-lg font-semibold tracking-wide text-white">
            Wanderworldz
          </span>
          <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.2em] text-[#C5A46D]">
            Admin operations
          </span>
        </span>
      </a>

      <div className="mx-5 border-t border-white/10" />
      <div className="px-4 pb-4 pt-6">
        <p className="mb-3 px-3 text-[9px] font-bold uppercase tracking-[0.22em] text-white">
          Workspace
        </p>
        {navigation(mobileOpen)}
      </div>

      <div className="mt-auto space-y-1 border-t border-white/10 p-4">
        <a
          href="/wanderworldz/"
          className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-white transition hover:bg-white/[0.07] hover:text-white"
        >
          <Globe className="h-[18px] w-[18px] text-[#C5A46D]" />
          Public website
        </a>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium text-white transition hover:bg-rose-400/10 hover:text-rose-200"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Sign out
        </button>
        <p className="px-3.5 pt-3 text-[9px] tracking-wide text-white">
          WANDERWORLDZ · TRAVEL WITH INTENTION
        </p>
      </div>
    </>
  );

  return (
    <div data-admin-theme={theme} className="min-h-screen bg-[#F5F2EA] text-[#142B3B] lg:flex">
      <aside className="hidden w-[270px] shrink-0 flex-col bg-[#142B3B] lg:flex">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 cursor-default bg-[#091720]/65 backdrop-blur-sm"
          />
          <aside className="relative z-10 flex h-full w-[min(86vw,300px)] flex-col overflow-y-auto bg-[#142B3B] shadow-2xl">
            <div className="flex items-center justify-end px-3 pt-3">
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-2 text-white hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between gap-4 border-b border-border bg-white/95 px-4 backdrop-blur-md sm:px-7 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border text-[#142B3B] transition hover:border-[#C5A46D] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="hidden text-[9px] font-bold uppercase tracking-[0.2em] text-slate-700 sm:block">
                Wanderworldz workspace
              </p>
              <h1 className="truncate font-display text-lg font-semibold text-[#142B3B] sm:mt-0.5 sm:text-xl">
                {currentPage}
              </h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            {upcomingReminderCount > 0 && (
              <button
                type="button"
                onClick={() => handleNavigation("confirmed-trips")}
                aria-label={`${upcomingReminderCount} upcoming trip reminder${upcomingReminderCount === 1 ? "" : "s"}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#C5A46D] bg-[#142B3B] px-3 py-1.5 text-xs font-bold text-[#E4C98F] shadow-sm transition hover:bg-[#1E3B50]"
              >
                <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                <span>{upcomingReminderCount} Upcoming</span>
              </button>
            )}
            <AdminNotificationBell />
            <span className="hidden text-right sm:block">
              <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-700">
                Welcome back
              </span>
              <span className="block max-w-40 truncate text-sm font-semibold text-[#142B3B]">
                {accountName}
              </span>
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-border bg-[#142B3B] text-sm font-bold text-[#E4C98F]">
              {initials}
            </span>
          </div>
        </header>

        <main className="w-full flex-1 px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-9">{children}</main>
      </div>
    </div>
  );
};
