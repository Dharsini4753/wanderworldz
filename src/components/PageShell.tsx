import { Link } from "@tanstack/react-router";
import { Compass, Heart, Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CurrencySelect } from "@/components/CurrencySelect";
import { MoreMenu } from "@/components/MoreMenu";
import { SiteFooter } from "@/components/SiteFooter";
import { useTravelState } from "@/lib/travel-state";

export const navItems = [
  ["/", "Home"],
  ["/destinations", "Destinations"],
  ["/explore", "Explore"],
  ["/plan", "Plan & Cost"],
  ["/trips", "My Trips"],
  ["/reviews", "Reviews"],
] as const;

export function PageShell({
  eyebrow,
  title,
  unreadTripsCount = 0,
  showFooter = false,
  children,
}: {
  eyebrow: string;
  title: string;
  unreadTripsCount?: number;
  showFooter?: boolean;
  children: ReactNode;
}) {
  const [menu, setMenu] = useState(false);
  const { favourites, savedExplorePlaces, setFavouritesOpen } = useTravelState();
  const savedCount = favourites.length + savedExplorePlaces.length;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="bg-hero">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-5 sm:px-6 xl:gap-6">
          {/* Left: Brand Logo + Currency Selector (separated from nav links & Contact) */}
          <div className="flex shrink-0 items-center gap-3 sm:gap-4">
            <Link
              to="/"
              className="flex items-center gap-1.5 font-display text-lg text-hero-foreground transition hover:opacity-90 sm:gap-2 sm:text-2xl"
            >
              <Compass className="h-5 w-5 shrink-0 text-accent sm:h-7 sm:w-7" />
              <span>WanderWorld</span>
            </Link>
            <span className="hidden h-5 w-px bg-hero-foreground/20 xl:block" aria-hidden="true" />
            <div className="hidden xl:block">
              <CurrencySelect dark />
            </div>
          </div>

          {/* Center: Main Navigation Links */}
          <div className="hidden items-center gap-5 xl:flex 2xl:gap-7">
            {navItems.map(([to, label]) => (
              <Link
                key={to}
                to={to}
                className="group relative whitespace-nowrap text-sm tracking-wide text-hero-foreground transition hover:text-accent"
                activeProps={{ className: "group relative whitespace-nowrap text-sm tracking-wide text-accent font-semibold" }}
                activeOptions={{ exact: true }}
              >
                {label}
                {to === "/trips" && unreadTripsCount > 0 && (
                  <span className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    {unreadTripsCount}
                  </span>
                )}
                <span className="absolute -bottom-1 left-0 h-px w-0 bg-accent transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
            <Link
              to="/contact"
              className="group relative whitespace-nowrap text-sm tracking-wide text-hero-foreground transition hover:text-accent"
              activeProps={{ className: "group relative whitespace-nowrap text-sm tracking-wide text-accent font-semibold" }}
              activeOptions={{ exact: true }}
            >
              Contact
              <span className="absolute -bottom-1 left-0 h-px w-0 bg-accent transition-all duration-300 group-hover:w-full" />
            </Link>
            <MoreMenu className="group relative inline-flex items-center gap-1 whitespace-nowrap text-sm tracking-wide text-hero-foreground transition hover:text-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent" />
          </div>

          {/* Right: Wishlist & Mobile Controls */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="xl:hidden">
              <CurrencySelect dark />
            </div>
            <button
              type="button"
              onClick={() => setFavouritesOpen(true)}
              aria-label={`Open saved wishlist (${savedCount} saved)`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-hero-foreground/20 bg-hero-foreground/10 px-2.5 py-2 text-xs font-semibold text-hero-foreground transition hover:border-accent hover:text-accent sm:px-3"
            >
              <Heart className="h-3.5 w-3.5 text-accent" fill={savedCount > 0 ? "currentColor" : "none"} />
              <span>{savedCount}</span>
            </button>
            <button
              type="button"
              aria-label={menu ? "Close menu" : "Open menu"}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
              className="rounded-full p-2 text-hero-foreground transition hover:bg-hero-foreground/10 xl:hidden"
            >
              {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        {menu && (
          <div className="glass mx-4 mb-4 grid grid-cols-2 gap-1.5 rounded-2xl p-4 xl:hidden animate-in fade-in slide-in-from-top-2">
            {navItems.map(([to, label]) => (
              <Link
                key={to}
                to={to}
                onClick={() => setMenu(false)}
                className="rounded-xl px-3 py-2.5 text-sm text-hero-foreground transition hover:bg-hero-foreground/10"
                activeProps={{ className: "rounded-xl bg-hero-foreground/10 px-3 py-2.5 text-sm text-accent font-semibold" }}
                activeOptions={{ exact: true }}
              >
                {label}
                {to === "/trips" && unreadTripsCount > 0 && (
                  <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    {unreadTripsCount}
                  </span>
                )}
              </Link>
            ))}
            <Link
              to="/contact"
              onClick={() => setMenu(false)}
              className="rounded-xl px-3 py-2.5 text-sm text-hero-foreground transition hover:bg-hero-foreground/10"
              activeProps={{ className: "rounded-xl bg-hero-foreground/10 px-3 py-2.5 text-sm text-accent font-semibold" }}
              activeOptions={{ exact: true }}
            >
              Contact
            </Link>
            <MoreMenu
              onNavigate={() => setMenu(false)}
              className="flex w-full items-center justify-start gap-1 rounded-xl px-3 py-2.5 text-sm text-hero-foreground transition hover:bg-hero-foreground/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
            />
          </div>
        )}

        <div className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">{eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl text-hero-foreground sm:text-6xl">{title}</h1>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6">{children}</main>
      {showFooter && <SiteFooter />}
    </div>
  );
}
