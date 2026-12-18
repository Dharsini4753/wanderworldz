import React, { useState, useEffect } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Compass,
  Package,
  CalendarCheck,
  Heart,
  Star,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Globe,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { CurrencySelect } from "@/components/CurrencySelect";

interface LayoutProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
  { label: "Explore Destinations", path: "/admin/explore", icon: Compass },
  { label: "Travel Packages", path: "/admin/packages", icon: Package },
  { label: "My Bookings", path: "/admin/bookings", icon: CalendarCheck },
  { label: "My Wishlist", path: "/admin/wishlist", icon: Heart },
  { label: "My Reviews", path: "/admin/reviews", icon: Star },
  { label: "My Profile", path: "/admin/profile", icon: User },
  { label: "Settings", path: "/admin/settings", icon: Settings },
];

interface WorkspaceUser {
  id: string;
  fullName: string;
  email: string;
}

export function TravelWorkspaceLayout({ title, subtitle, children }: LayoutProps) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const [user, setUser] = useState<WorkspaceUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAuthenticated = Boolean(user);

  useEffect(() => {
    let active = true;
    if (!supabase) {
      setIsLoading(false);
      return () => { active = false; };
    }
    const client = supabase;

    const applySessionUser = (
      authUser: { id: string; email?: string | undefined; user_metadata?: Record<string, unknown> | undefined } | null,
    ) => {
      if (!active) return;
      if (!authUser) {
        setUser(null);
        setIsLoading(false);
        return;
      }
      const meta = authUser.user_metadata ?? {};
      const metaFullName =
        typeof meta["full_name"] === "string"
          ? meta["full_name"].trim()
          : typeof meta["name"] === "string"
            ? meta["name"].trim()
            : "";
      const email = authUser.email ?? "";
      setUser({
        id: authUser.id,
        fullName: metaFullName || email || "Member",
        email,
      });
      setIsLoading(false);
    };

    void client.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("Supabase session check failed", error);
        applySessionUser(null);
        return;
      }
      applySessionUser(data.session?.user ?? null);
    });

    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      applySessionUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      void navigate({ to: "/admin/login" });
    }
  }, [isAuthenticated, isLoading, navigate]);

  const handleLogout = async () => {
    await supabase?.auth.signOut();
    setUser(null);
    void navigate({ to: "/admin/login" });
  };

  if (isLoading || !isAuthenticated) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#FAF8F5] text-[#0B192C]">
        <div className="animate-pulse font-semibold">Loading WanderWorld Workspace...</div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#FAF8F5] text-slate-900">
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        />
      )}

      {/* Fixed Dark Navy Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 flex flex-col bg-[#0B192C] text-white transition-all duration-300 shrink-0 ${
          collapsed ? "w-20" : "w-64"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-orange-500 flex items-center justify-center shrink-0 shadow-md">
              <Compass className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="font-bold text-lg tracking-tight block leading-none">
                  WanderWorld
                </span>
                <span className="text-[10px] uppercase tracking-widest text-orange-300">
                  Member Suite
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex p-1.5 rounded-lg text-white hover:bg-white/10 cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.endsWith(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate({ to: item.path as never });
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  isActive
                    ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
                    : "text-white hover:bg-white/10"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-white/10 space-y-1">
          <button
            type="button"
            onClick={() => navigate({ to: "/" })}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-blue-300 hover:bg-white/10 cursor-pointer"
          >
            <Globe className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Public Website</span>}
          </button>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-300 hover:bg-red-500/20 hover:text-red-200 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <header className="h-16 bg-white border-b border-border px-4 sm:px-6 flex items-center justify-between shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-border text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="truncate">
              <h1 className="text-lg sm:text-xl font-bold text-[#0B192C] truncate">{title}</h1>
              {subtitle && <p className="text-xs text-slate-700 truncate hidden sm:block">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Existing Currency / Money Selection preserved */}
            <CurrencySelect />

            <div className="flex items-center gap-2.5 bg-[#FAF8F5] border border-border px-3 py-1.5 rounded-full">
              <div className="w-7 h-7 rounded-full bg-[#0B192C] text-white text-xs font-bold flex items-center justify-center">
                {user?.fullName?.charAt(0).toUpperCase() || "W"}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-[#0B192C] leading-none">{user?.fullName}</p>
                <p className="text-[10px] text-slate-700 leading-tight">{user?.email}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
