import React, { useState } from "react";
import {
  CalendarCheck,
  ContactRound,
  Globe,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import { useWander } from "../context/WanderContext";
import type { AdminTab } from "../lib/admin-tabs";
import { AdminNotificationBell } from "@/components/AdminNotificationBell";

interface AdminLayoutProps {
  activeTab: AdminTab;
  setActiveTab: (tab: AdminTab) => void;
  onLogout: () => void;
  theme: "light" | "dark";
  pendingBookingCount: number;
  pageTitle: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "bookings", label: "Customer Bookings", icon: CalendarCheck },
  { id: "customers", label: "Customers", icon: ContactRound },
  { id: "wishlist", label: "Wishlist Analytics", icon: Heart },
  { id: "packages", label: "Packages & Destinations", icon: Package },
  { id: "profile", label: "Admin Profile", icon: UserRound },
  { id: "settings", label: "Settings", icon: Settings },
] as const;

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeTab,
  setActiveTab,
  onLogout,
  theme,
  pendingBookingCount,
  pageTitle,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { userProfile } = useWander();
  const currentPage =
    pageTitle || NAV_ITEMS.find((item) => item.id === activeTab)?.label || "Dashboard";
  const accountName = userProfile.name || "Dharsini";
  const initials = accountName.trim().charAt(0).toUpperCase() || "W";

  const handleNavigation = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileOpen(false);
  };

  const navigation = (mobile = false) => (
    <nav aria-label="Admin operations" className={mobile ? "space-y-1" : "space-y-1.5"}>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavigation(item.id)}
            aria-current={isActive ? "page" : undefined}
            className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium transition ${
              isActive
                ? "bg-[#C5A46D] text-[#142B3B] shadow-[0_8px_20px_-12px_rgba(197,164,109,0.8)]"
                : "text-white/65 hover:bg-white/[0.07] hover:text-white"
            }`}
          >
            <Icon
              className={`h-[18px] w-[18px] shrink-0 ${isActive ? "text-[#142B3B]" : "text-[#C5A46D]"}`}
            />
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.id === "bookings" && pendingBookingCount > 0 && (
              <span
                aria-label={`${pendingBookingCount} pending follow-up${pendingBookingCount === 1 ? "" : "s"}`}
                aria-live="polite"
                aria-atomic="true"
                className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold ${
                  isActive ? "bg-[#142B3B]/10 text-[#142B3B]" : "bg-[#C5A46D] text-[#142B3B]"
                }`}
              >
                {pendingBookingCount}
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
        <p className="mb-3 px-3 text-[9px] font-bold uppercase tracking-[0.22em] text-white/35">
          Workspace
        </p>
        {navigation(mobileOpen)}
      </div>

      <div className="mt-auto space-y-1 border-t border-white/10 p-4">
        <a
          href="/wanderworldz/"
          className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-white/60 transition hover:bg-white/[0.07] hover:text-white"
        >
          <Globe className="h-[18px] w-[18px] text-[#C5A46D]" />
          Public website
        </a>
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium text-white/60 transition hover:bg-rose-400/10 hover:text-rose-200"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Sign out
        </button>
        <p className="px-3.5 pt-3 text-[9px] tracking-wide text-white/30">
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
                className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between gap-4 border-b border-[#E8E2D6] bg-white/95 px-4 backdrop-blur-md sm:px-7 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E8E2D6] text-[#142B3B] transition hover:border-[#C5A46D] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="hidden text-[9px] font-bold uppercase tracking-[0.2em] text-[#9A8054] sm:block">
                Wanderworldz workspace
              </p>
              <h1 className="truncate font-display text-lg font-semibold text-[#142B3B] sm:mt-0.5 sm:text-xl">
                {currentPage}
              </h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <AdminNotificationBell />
            <span className="hidden text-right sm:block">
              <span className="block text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-400">
                Welcome back
              </span>
              <span className="block max-w-40 truncate text-sm font-semibold text-[#142B3B]">
                {accountName}
              </span>
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#E4D4B5] bg-[#142B3B] text-sm font-bold text-[#E4C98F]">
              {initials}
            </span>
          </div>
        </header>

        <main className="w-full flex-1 px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-9">{children}</main>
      </div>
    </div>
  );
};
