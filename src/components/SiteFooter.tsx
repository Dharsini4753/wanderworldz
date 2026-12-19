import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUp, Compass, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { LocationPinLink } from "@/components/LocationPin";
import { COMPANY_LOCATION } from "@/data/company-location";
import { countries } from "@/data/places";
import { CONTACT_INFO } from "@/lib/contact";
import { useAdminSettings } from "@/lib/use-admin-settings";

const QUICK_LINKS = [
  ["/", "Home"],
  ["/destinations", "Destinations"],
  ["/explore", "Explore"],
  ["/plan", "Plan & Cost"],
  ["/trips", "My Trips"],
  ["/reviews", "Reviews"],
  ["/help", "Help"],
  ["/contact", "Contact Us"],
  ["/credits", "Photo Credits"],
] as const;

export function SiteFooter() {
  const { settings } = useAdminSettings();
  const companyPhone =
    settings.companyPhone?.trim() ||
    settings.contactPhone?.trim() ||
    CONTACT_INFO.phoneDisplay;
  const companyTelHref = companyPhone
    ? `tel:${companyPhone.replace(/[^\d+]/g, "")}`
    : CONTACT_INFO.telHref;
  const companyEmail =
    settings.companyEmail?.trim() ||
    settings.contactEmail?.trim() ||
    "concierge@wanderworldz.com";

  return (
    <footer className="border-t border-hero-foreground/10 bg-hero text-hero-foreground">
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
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-hero-foreground">
              Hand-picked escapes, hidden gems, and transparent trip planning across India and
              selected highlights in {countries.length} countries — crafted for curious travellers.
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
            <h2 className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
              Quick Links
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {QUICK_LINKS.map(([to, label]) => (
                <li key={to}>
                  <Link
                    to={to}
                    className="inline-block text-hero-foreground transition duration-200 hover:translate-x-0.5 hover:text-accent"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
              Contact Details
            </h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li>
                <a
                  href={companyTelHref}
                  className="inline-flex items-center gap-2.5 text-hero-foreground transition hover:text-accent"
                >
                  <Phone className="h-4 w-4 shrink-0 text-accent" />
                  <span>{companyPhone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${companyEmail}`}
                  className="inline-flex items-center gap-2.5 text-hero-foreground transition hover:text-accent"
                >
                  <Mail className="h-4 w-4 shrink-0 text-accent" />
                  <span>{companyEmail}</span>
                </a>
              </li>
              <li>
                <a
                  href={CONTACT_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-hero-foreground transition hover:text-[#25D366]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#25D366]" />
                  <span>WhatsApp Chat</span>
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-hero-foreground">
                <MapPin className="h-4 w-4 shrink-0 text-accent" />
                <span>{CONTACT_INFO.location}</span>
              </li>
              <li>
                <div className="flex items-start gap-3 rounded-2xl border border-hero-foreground/10 bg-hero-foreground/5 p-3">
                  <LocationPinLink
                    className="h-11 w-11 bg-white/10 hover:bg-white/15"
                    iconClassName="h-7 w-7"
                  />
                  <div className="min-w-0 pt-0.5">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-300">
                      Office location
                    </p>
                    <p className="mt-1 text-sm font-medium leading-snug text-hero-foreground">
                      {COMPANY_LOCATION.name}
                    </p>
                  </div>
                </div>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
              Connect With Us
            </h2>
            <p className="mt-4 text-sm text-hero-foreground">
              Chat with us on WhatsApp for custom route ideas.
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
            </div>
            <Link
              to="/contact"
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-hero-foreground/20 bg-hero-foreground/10 px-4 py-2 text-xs font-semibold text-hero-foreground transition hover:border-accent hover:text-accent"
            >
              Contact Us <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-hero-foreground/10 pt-6 text-xs text-hero-foreground sm:flex-row">
          <span>© 2026 WanderWorld. Crafted for curious souls.</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex items-center gap-1 font-semibold text-hero-foreground transition hover:text-accent"
            >
              Back to top <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
