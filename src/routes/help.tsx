import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, Compass, Info, Map, Menu, MessageSquare, Search } from "lucide-react";
import { PageShell } from "@/components/PageShell";

export const Route = createFileRoute("/help")({
  head: () => ({ meta: [
    { title: "Help & How to Use — WanderWorld" },
    { name: "description", content: "Learn how to find destinations, plan an itinerary, change currency, use the travel map and share post-trip feedback." },
    { property: "og:title", content: "Help & How to Use — WanderWorld" },
    { property: "og:description", content: "A simple guide to every WanderWorld page and its demo features." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Help,
});

const sections = [
  { icon: Search, title: "Search destinations", steps: ["Open Destinations and search by place, country or description.", "Filter by travel style, country and trip length.", "Choose View details for photos, highlights and a day-by-day itinerary."], to: "/destinations", label: "Open Destinations" },
  { icon: Compass, title: "Explore countries & states", steps: ["Open Explore and choose any of the 195 countries in the Country list.", "Choose a state or region, or search the selected country's tourist places.", "For the Taj Mahal, choose India, then Uttar Pradesh, and type Taj."], to: "/explore", label: "Open Explore" },
  { icon: CalendarCheck, title: "Plan a trip & itinerary", steps: ["Open Plan & Cost and choose From, To, a travel date, the transport and the number of passengers.", "Read the price breakdown: distance, fare, fees, taxes, cost per person and total.", "Add sample customer details, check the day-by-day itinerary, then confirm the demo booking."], to: "/plan", label: "Open Trip Planner" },
  { icon: Map, title: "Use the interactive map", steps: ["Open Map and choose All journeys, Visited or Upcoming.", "Select a journey in the side list or choose a map marker to fly to that place.", "Use the map controls or scroll over the map to zoom; drag to move around."], to: "/map", label: "Open Travel Map" },
  { icon: MessageSquare, title: "Travel history & feedback", steps: ["Open My Trips to see sample visited and upcoming journeys.", "For a visited place, choose Share post-trip feedback, rate it and write at least 10 characters.", "Upcoming trips do not accept post-trip feedback; you can view their itinerary instead."], to: "/trips", label: "Open My Trips" },
  { icon: MessageSquare, title: "Read traveller reviews", steps: ["Open Reviews to read sample ratings and traveller stories.", "Add a name, destination, star rating and at least 10 characters.", "Post the review to see it appear temporarily on the page."], to: "/reviews", label: "Open Reviews" },
] as const;

function Help() {
  return <PageShell eyebrow="Here to guide you" title="Help & how to use">
    <div className="mb-8 flex items-start gap-4 rounded-2xl border border-accent/25 bg-accent/10 p-6"><Menu className="h-6 w-6 shrink-0 text-accent" /><div><h2 className="font-semibold">How do I open the pages?</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Use the navigation at the top of any page. On smaller screens, tap the menu icon in the top-right corner. Use the currency selector beside the menu to switch between ₹ INR, $ USD, € EUR, £ GBP and ¥ JPY; all displayed trip prices update together.</p></div></div>
    <div className="grid gap-6 md:grid-cols-2">{sections.map(({ icon: Icon, title, steps, to, label }) => <section key={title} className="rounded-3xl bg-card p-7 shadow-card"><Icon className="mb-4 h-7 w-7 text-accent" /><h2 className="font-display text-2xl">{title}</h2><ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-muted-foreground">{steps.map((step) => <li key={step}>{step}</li>)}</ol><Link to={to} className="mt-6 inline-flex items-center gap-2 font-semibold text-accent">{label}<ArrowRight className="h-4 w-4" /></Link></section>)}</div>
    <section className="mt-8 flex items-start gap-4 rounded-2xl bg-hero p-6 text-hero-foreground"><Info className="h-6 w-6 shrink-0 text-accent" /><div><h2 className="font-semibold">This is a frontend travel demo</h2><p className="mt-2 text-sm leading-relaxed text-hero-foreground/75">Prices, ratings, trips, itineraries and confirmations are samples. Currency conversion uses fixed demo rates, not live financial data. No payment is taken and no confirmation email is sent. Favourites, reviews, feedback and customer details are temporary and reset when you leave or refresh the relevant page. Check official travel advice and opening information before visiting.</p></div></section>
  </PageShell>;
}
