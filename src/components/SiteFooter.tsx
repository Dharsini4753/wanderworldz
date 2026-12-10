import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUp, Compass, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { LocationPinLink } from "@/components/LocationPin";
import { COMPANY_LOCATION } from "@/data/company-location";
import { CONTACT_INFO } from "@/lib/contact";

const QUICK_LINKS = [
  ["/", "Home"],
  ["/destinations", "Destinations"],
  ["/explore", "Explore"],
  ["/plan", "Plan & Cost"],
  ["/trips", "My Trips"],
  ["/reviews", "Reviews"],
  ["/help", "Help"],
  ["/contact", "Contact Us"],
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-hero-foreground/10 bg-hero text-hero-foreground/80">
      <div className="mx-auto max-w-7xl px-6 py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1.15fr_1fr]">
          {/* Logo & About */}
          <div>
            <Link
              to="/"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex items-center gap-2 font-display text-2xl text-hero-foreground transition hover:text-accent"
            >
              <Compass className="h-7 w-7 text-accent" />
              WanderWorld
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-hero-foreground/70">
              Hand-picked escapes, hidden gems, and transparent trip planning across India and 195 countries — crafted for curious travellers.
            </p>
            <Link
              to="/plan"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition hover:translate-x-0.5 hover:underline"
            >
              Plan your next journey <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Quick Links */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Quick Links</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {QUICK_LINKS.map(([to, label]) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="inline-block text-hero-foreground/75 transition duration-200 hover:translate-x-0.5 hover:text-accent"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Contact Details</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a
                  href={CONTACT_INFO.telHref}
                  className="inline-flex items-center gap-2.5 text-hero-foreground/80 transition hover:text-accent"
                >
                  <Phone className="h-4 w-4 shrink-0 text-accent" />
                  <span>{CONTACT_INFO.phoneDisplay}</span>
                </a>
              </li>
              <li>
                <a
                  href={CONTACT_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-hero-foreground/80 transition hover:text-[#25D366]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#25D366]" />
                  <span>WhatsApp Chat</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${CONTACT_INFO.email}`}
                  className="inline-flex items-center gap-2.5 text-hero-foreground/80 transition hover:text-accent"
                >
                  <Mail className="h-4 w-4 shrink-0 text-accent" />
                  <span className="truncate">{CONTACT_INFO.email}</span>
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-hero-foreground/65">
                <MapPin className="h-4 w-4 shrink-0 text-accent" />
                <span>{CONTACT_INFO.location}</span>
              </li>
              <li>
                <div className="flex items-start gap-3 rounded-2xl border border-hero-foreground/10 bg-hero-foreground/5 p-3">
                  <LocationPinLink className="h-11 w-11 bg-white/10 hover:bg-white/15" iconClassName="h-7 w-7" />
                  <div className="min-w-0 pt-0.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-300">Office location</p>
                    <p className="mt-1 text-sm font-medium leading-snug text-hero-foreground">{COMPANY_LOCATION.name}</p>
                  </div>
                </div>
              </li>
            </ul>
          </div>

          {/* Social Media & Connect */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Connect With Us</h2>
            <p className="mt-4 text-sm text-hero-foreground/70">
              Follow our travel stories or reach out anytime for custom route ideas.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <a
                href={CONTACT_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-hero-foreground/15 bg-hero-foreground/10 text-hero-foreground transition duration-300 hover:-translate-y-0.5 hover:border-[#25D366] hover:bg-[#25D366] hover:text-white"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-hero-foreground/15 bg-hero-foreground/10 text-hero-foreground transition duration-300 hover:-translate-y-0.5 hover:border-accent hover:bg-accent hover:text-accent-foreground"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href="https://x.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X (Twitter)"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-hero-foreground/15 bg-hero-foreground/10 text-hero-foreground transition duration-300 hover:-translate-y-0.5 hover:border-accent hover:bg-accent hover:text-accent-foreground"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-hero-foreground/15 bg-hero-foreground/10 text-hero-foreground transition duration-300 hover:-translate-y-0.5 hover:border-accent hover:bg-accent hover:text-accent-foreground"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
                  <path d="m10 15 5-3-5-3v6Z" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-hero-foreground/15 bg-hero-foreground/10 text-hero-foreground transition duration-300 hover:-translate-y-0.5 hover:border-accent hover:bg-accent hover:text-accent-foreground"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
            </div>
            <Link
              to="/contact"
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-hero-foreground/20 bg-hero-foreground/10 px-4 py-2 text-xs font-semibold text-hero-foreground transition hover:border-accent hover:text-accent"
            >
              Contact Us <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-hero-foreground/10 pt-6 text-xs text-hero-foreground/60 sm:flex-row">
          <span>© 2026 WanderWorld. Crafted for curious souls.</span>
          <div className="flex items-center gap-5">
            <span>Frontend Travel Demo</span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex items-center gap-1 font-semibold text-hero-foreground/80 transition hover:text-accent"
            >
              Back to top <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
