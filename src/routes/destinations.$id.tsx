import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock3, MapPin, Sparkles, Star } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { destinations, type Destination } from "@/data/travel";
import { getJourneyDetail } from "@/data/journeys";
import { buildItinerary } from "@/lib/itinerary";

export const Route = createFileRoute("/destinations/$id")({
  loader: ({ params }) => destinations.find((destination) => destination.id === params.id) ?? null,
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.name} Journey — WanderWorld` : "Destination Unavailable — WanderWorld";
    const description = loaderData ? `${loaderData.blurb} View the highlights, sample itinerary and plan your ${loaderData.days}-day journey.` : "This sample destination is not available.";
    return { meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(loaderData ? [{ property: "og:image", content: loaderData.image }, { name: "twitter:image", content: loaderData.image }] : []),
    ] };
  },
  component: DestinationDetails,
});

function DestinationDetails() {
  const destination = Route.useLoaderData() as Destination | null;
  if (!destination) return <PageShell eyebrow="Destination unavailable" title="We could not find that journey"><Link to="/destinations" className="inline-flex items-center gap-2 text-accent"><ArrowLeft className="h-4 w-4" />Back to destinations</Link></PageShell>;
  const journey = getJourneyDetail(destination);
  const itinerary = buildItinerary(destination, destination.days);

  return (
    <PageShell eyebrow={`${destination.country} · ${destination.category}`} title={destination.name}>
      <Link to="/destinations" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-accent"><ArrowLeft className="h-4 w-4" />All destinations</Link>
      <div className="grid overflow-hidden rounded-[2rem] bg-hero text-hero-foreground shadow-elegant lg:grid-cols-[1.25fr_1fr]">
        <div className="relative min-h-80 lg:min-h-[480px]"><img src={destination.image} alt={`${destination.name}, ${destination.country}`} className="absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-card" /><span className="glass absolute left-6 top-6 rounded-full px-4 py-2 text-xs uppercase tracking-widest">{journey.pace}</span></div>
        <div className="flex flex-col justify-center p-7 sm:p-10">
          <div className="flex items-center gap-4 text-sm text-hero-foreground/75"><span className="flex items-center gap-1"><Star className="h-4 w-4 text-accent" fill="currentColor" />{destination.rating} sample rating</span><span className="flex items-center gap-1"><Clock3 className="h-4 w-4 text-accent" />{destination.days} days</span></div>
          <p className="mt-5 leading-relaxed text-hero-foreground/80">{journey.description}</p>
          <dl className="mt-7 grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-hero-foreground/55">Best time to visit</dt><dd className="mt-1">{journey.bestTime}</dd></div><div><dt className="text-hero-foreground/55">Travel cost</dt><dd className="mt-1">Based on your city, transport and passengers</dd></div></dl>
          <Link to="/plan" search={{ destination: destination.id }} className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.02]">Calculate travel cost <ArrowRight className="h-4 w-4" /></Link>
          <p className="mt-3 text-xs text-hero-foreground/55">Demo planning only. No payment or real reservation is made.</p>
        </div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <section><p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">Signature moments</p><h2 className="mt-3 font-display text-4xl">What makes it special</h2><div className="mt-7 space-y-4">{journey.highlights.map((highlight) => <div key={highlight} className="flex items-center gap-4 rounded-2xl bg-card p-5 shadow-card"><span className="rounded-full bg-accent/15 p-2 text-accent"><Check className="h-4 w-4" /></span><span className="font-semibold">{highlight}</span></div>)}</div><div className="mt-6 flex gap-3 rounded-2xl bg-muted p-5 text-sm text-muted-foreground"><Sparkles className="h-5 w-5 shrink-0 text-accent" />Every itinerary is a sample and can be adapted to your preferred pace.</div></section>
        <section><p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">Your journey, day by day</p><h2 className="mt-3 font-display text-4xl">Sample {destination.days}-day itinerary</h2><div className="mt-7 space-y-0">{itinerary.map((item) => <div key={item.day} className="relative grid grid-cols-[52px_1fr] gap-4 pb-7"><div className="flex flex-col items-center"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary font-display text-primary-foreground">{item.day}</span>{item.day !== itinerary.length && <span className="mt-2 w-px flex-1 bg-border" />}</div><div className="rounded-2xl bg-card p-5 shadow-card"><h3 className="font-semibold">{item.title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.detail}</p></div></div>)}</div></section>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-accent/10 p-6"><p className="flex items-center gap-2 text-sm"><CalendarDays className="h-5 w-5 text-accent" />Ready to make it your own? Choose your city, transport and passengers.</p><Link to="/plan" search={{ destination: destination.id }} className="inline-flex items-center gap-2 font-semibold text-accent">Open trip planner <ArrowRight className="h-4 w-4" /></Link></div>
      <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground"><MapPin className="h-4 w-4" />Check current official travel guidance and attraction access before travelling.</p>
    </PageShell>
  );
}
