import { Link } from "@tanstack/react-router";
import { Compass, Heart, Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CurrencySelect } from "@/components/CurrencySelect";
import { SiteFooter } from "@/components/SiteFooter";
import { useTravelState } from "@/lib/travel-state";

export const navItems = [
  ["/", "Home"], ["/destinations", "Destinations"], ["/explore", "Explore"], ["/plan", "Plan & Cost"],
  ["/trips", "My Trips"], ["/reviews", "Reviews"], ["/help", "Help"], ["/contact", "Contact"],
] as const;

export function PageShell({ eyebrow, title, showFooter = false, children }: { eyebrow: string; title: string; showFooter?: boolean; children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  const { favourites, savedExplorePlaces, setFavouritesOpen } = useTravelState();
  const savedCount = favourites.length + savedExplorePlaces.length;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="bg-hero">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5">
          <Link to="/" className="flex items-center gap-2 font-display text-2xl text-hero-foreground transition hover:opacity-90"><Compass className="h-7 w-7 text-accent" /> WanderWorld</Link>
          <div className="hidden items-center gap-4 xl:flex">
            {navItems.map(([to, label]) => <Link key={to} to={to} className="whitespace-nowrap text-sm text-hero-foreground/75 transition hover:text-accent" activeProps={{ className: "text-accent font-semibold" }} activeOptions={{ exact: true }}>{label}</Link>)}
            <button
              type="button"
              onClick={() => setFavouritesOpen(true)}
              aria-label={`Open saved wishlist (${savedCount} saved)`}
              className="inline-flex items-center gap-1.5 rounded-full border border-hero-foreground/20 bg-hero-foreground/10 px-3 py-2 text-xs font-semibold text-hero-foreground transition hover:border-accent hover:text-accent"
            >
              <Heart className="h-3.5 w-3.5 text-accent" fill={savedCount > 0 ? "currentColor" : "none"} />
              <span>{savedCount}</span>
            </button>
            <CurrencySelect dark />
          </div>
          <div className="flex items-center gap-2 xl:hidden">
            <button
              type="button"
              onClick={() => setFavouritesOpen(true)}
              aria-label={`Open saved wishlist (${savedCount} saved)`}
              className="inline-flex items-center gap-1 rounded-full border border-hero-foreground/20 bg-hero-foreground/10 px-2.5 py-2 text-xs font-semibold text-hero-foreground transition hover:border-accent"
            >
              <Heart className="h-3.5 w-3.5 text-accent" fill={savedCount > 0 ? "currentColor" : "none"} />
              <span>{savedCount}</span>
            </button>
            <CurrencySelect dark />
            <button aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)} className="rounded-full p-2 text-hero-foreground transition hover:bg-hero-foreground/10">{menu ? <X /> : <Menu />}</button>
          </div>
        </nav>
        {menu && <div className="glass mx-4 mb-4 grid grid-cols-2 gap-1 rounded-2xl p-4 xl:hidden animate-in fade-in slide-in-from-top-2">{navItems.map(([to, label]) => <Link key={to} to={to} onClick={() => setMenu(false)} className="rounded-lg px-3 py-3 text-hero-foreground transition hover:bg-hero-foreground/10" activeProps={{ className: "text-accent font-semibold" }} activeOptions={{ exact: true }}>{label}</Link>)}</div>}
        <div className="mx-auto max-w-7xl px-6 pb-14 pt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">{eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl text-hero-foreground sm:text-6xl">{title}</h1>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-14">{children}</main>
      {showFooter && <SiteFooter />}
    </div>
  );
}
