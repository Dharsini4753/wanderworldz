import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarCheck,
  ChevronDown,
  Compass,
  Info,
  Menu,
  MessageCircle,
  MessageSquare,
  Search,
} from "lucide-react";
import { useState } from "react";
import { PageShell } from "@/components/PageShell";
import { buildWhatsAppUrl } from "@/components/WhatsAppButton";
import { countries } from "@/data/places";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help & How to Use — WanderWorld" },
      {
        name: "description",
        content:
          "Learn how to find destinations, plan an itinerary, change currency and share post-trip feedback.",
      },
      { property: "og:title", content: "Help & How to Use — WanderWorld" },
      {
        property: "og:description",
        content: "A simple guide to every WanderWorld page and its demo features.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Help,
});

const sections = [
  {
    icon: Search,
    title: "Search destinations",
    steps: [
      "Open Destinations and search by destination name or country.",
      "Filter by travel style, country, trip length, saved wishlist, or sort order.",
      "Choose View details for photos, highlights and a customisable day-by-day itinerary.",
    ],
    to: "/destinations",
    label: "Open Destinations",
  },
  {
    icon: Compass,
    title: "Explore countries & states",
    steps: [
      `Open Explore and choose any of the ${countries.length} countries in the Country list.`,
      "Choose a state or region, or search the selected country's tourist places.",
      "For the Taj Mahal, choose India, then Uttar Pradesh, and type Taj.",
    ],
    to: "/explore",
    label: "Open Explore",
  },
  {
    icon: CalendarCheck,
    title: "Plan a trip & itinerary",
    steps: [
      "Open Plan & Cost and choose From, To, a travel date, the transport and the number of passengers.",
      "Read the price breakdown: distance, fare, fees, taxes, cost per person and total.",
      "Check the day-by-day itinerary. When you confirm a booking, enter your customer details in the sign-up/sign-in dialog.",
    ],
    to: "/plan",
    label: "Open Trip Planner",
  },
  {
    icon: MessageSquare,
    title: "Travel history & feedback",
    steps: [
      "Open My Trips to see sample visited and upcoming journeys, including any demo bookings you confirmed.",
      "For a visited place, choose Share post-trip feedback, rate it and write at least 10 characters.",
      "Upcoming trips do not accept post-trip feedback; you can view their itinerary or mark them visited.",
    ],
    to: "/trips",
    label: "Open My Trips",
  },
  {
    icon: MessageSquare,
    title: "Read traveller reviews",
    steps: [
      "Open Reviews to read sample ratings and traveller stories.",
      "Add a name, destination, star rating and at least 10 characters.",
      "Post the review to see it appear temporarily in this session.",
    ],
    to: "/reviews",
    label: "Open Reviews",
  },
] as const;

const faqs = [
  {
    q: "Why are bus, car and train unavailable for some routes?",
    a: "In this demo calculator, ground transport (bus, car and train) is only offered when your From city and To destination are in the same country. International routes automatically switch to flight.",
  },
  {
    q: "How does currency switching work?",
    a: "Choose ₹ INR, $ USD, € EUR, £ GBP or ¥ JPY from the currency selector in the navigation bar or inside the Trip Planner price breakdown. Fixed demo rates are used to update all displayed amounts immediately.",
  },
  {
    q: "How do I find the office on the map?",
    a: "Open Contact Us and use the red location pin, the embedded map, or Get Directions. The same pin is in the footer. Both links open Google Maps in a new tab for a temporary demo office. The site does not read your device location.",
  },
  {
    q: "Are my customer details and bookings saved?",
    a: "This frontend-only demo saves customer profiles, confirmed booking records, and public wishlist likes in localStorage in this browser. Admins can review bookings under Customer Bookings and see the Top 10 public Wishlist rankings. No payment or real reservation is made; other sample journeys and reviews may reset when you refresh.",
  },
] as const;

function Help() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <PageShell eyebrow="Here to guide you" title="Help & how to use">
      <div className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-accent/25 bg-accent/10 p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <Menu className="h-6 w-6 shrink-0 text-accent" />
          <div>
            <h2 className="font-semibold">How do I open the pages?</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Use the navigation at the top of any page. On smaller screens, tap the menu icon in
              the top-right corner. Use the heart button to open your saved wishlist and the
              currency selector beside it to switch between ₹ INR, $ USD, € EUR, £ GBP and ¥ JPY.
            </p>
          </div>
        </div>
        <a
          href={buildWhatsAppUrl("Hi WanderWorld! I have a question about planning a trip.")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white shadow-card transition hover:scale-105"
        >
          <MessageCircle className="h-4 w-4" />
          WhatsApp Support
        </a>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {sections.map(({ icon: Icon, title, steps, to, label }) => (
          <section
            key={title}
            className="rounded-3xl bg-card p-7 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elegant"
          >
            <Icon className="mb-4 h-7 w-7 text-accent" />
            <h2 className="font-display text-2xl">{title}</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-muted-foreground">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <Link
              to={to}
              className="mt-6 inline-flex items-center gap-2 font-semibold text-accent hover:underline"
            >
              {label}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        ))}
      </div>

      <section className="mt-10 rounded-3xl bg-card p-7 shadow-card">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">
          Quick answers
        </p>
        <h2 className="mt-2 font-display text-3xl">Frequently asked questions</h2>
        <div className="mt-5 divide-y divide-border">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="py-4">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left font-semibold transition hover:text-accent"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-accent transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground animate-in fade-in slide-in-from-top-1">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-8 flex items-start gap-4 rounded-2xl bg-hero p-6 text-hero-foreground">
        <Info className="h-6 w-6 shrink-0 text-accent" />
        <div>
          <h2 className="font-semibold">This is a frontend travel demo</h2>
          <p className="mt-2 text-sm leading-relaxed text-hero-foreground/75">
            Prices, ratings, trips, itineraries and confirmations are samples. Currency conversion
            uses fixed demo rates, not live financial data. No payment is taken and no confirmation
            email is sent. Favourites, reviews and feedback are temporary React state; customer
            profiles and confirmed bookings are saved in this browser's localStorage. Check official
            travel advice and opening information before visiting.
          </p>
        </div>
      </section>
    </PageShell>
  );
}
