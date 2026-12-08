import { Link } from "@tanstack/react-router";
import { Compass, Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CurrencySelect } from "@/components/CurrencySelect";

export const navItems = [
  ["/", "Home"], ["/destinations", "Destinations"], ["/explore", "Explore"], ["/plan", "Plan & Cost"],
  ["/trips", "My Trips"], ["/map", "Map"], ["/reviews", "Reviews"], ["/help", "Help"],
] as const;

export function PageShell({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  const [menu, setMenu] = useState(false);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="bg-hero">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-5">
          <Link to="/" className="flex items-center gap-2 font-display text-2xl text-hero-foreground"><Compass className="h-7 w-7 text-accent" /> WanderWorld</Link>
          <div className="hidden items-center gap-5 xl:flex">
            {navItems.map(([to, label]) => <Link key={to} to={to} className="text-sm text-hero-foreground/75 transition hover:text-accent" activeProps={{ className: "text-accent" }} activeOptions={{ exact: true }}>{label}</Link>)}
            <CurrencySelect dark />
          </div>
          <div className="flex items-center gap-2 xl:hidden"><CurrencySelect dark /><button aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)} className="rounded-full p-2 text-hero-foreground">{menu ? <X /> : <Menu />}</button></div>
        </nav>
        {menu && <div className="glass mx-4 grid grid-cols-2 gap-1 rounded-2xl p-4 xl:hidden animate-in fade-in slide-in-from-top-2">{navItems.map(([to, label]) => <Link key={to} to={to} onClick={() => setMenu(false)} className="rounded-lg px-3 py-3 text-hero-foreground hover:bg-hero-foreground/10" activeProps={{ className: "text-accent" }} activeOptions={{ exact: true }}>{label}</Link>)}</div>}
        <div className="mx-auto max-w-7xl px-6 pb-14 pt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">{eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl text-hero-foreground sm:text-6xl">{title}</h1>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-14">{children}</main>
    </div>
  );
}
