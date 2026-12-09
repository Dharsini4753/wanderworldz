import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MessageSquare,
  Plane,
  Star,
  Trash2,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { destinations } from "@/data/travel";
import { type TripStatus } from "@/data/trips";
import { canReviewTrip } from "@/lib/trips";
import { useTravelState, type TripFeedback } from "@/lib/travel-state";

export const Route = createFileRoute("/trips")({
  head: () => ({
    meta: [
      { title: "My Trips & Travel History — WanderWorld" },
      { name: "description", content: "Review visited and upcoming journeys, ratings and post-trip feedback in your WanderWorld travel history." },
      { property: "og:title", content: "My Trips & Travel History — WanderWorld" },
      { property: "og:description", content: "Keep your sample travel history and share feedback after completed journeys." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Trips,
});

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function Trips() {
  const [filter, setFilter] = useState<"all" | TripStatus>("all");
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<TripFeedback>({ rating: 5, text: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const { trips: stateTrips, tripFeedback, saveTripFeedback, removeDemoTrip, markTripStatus } = useTravelState();

  const trips = useMemo(
    () =>
      stateTrips.flatMap((trip) => {
        const destination = destinations.find((item) => item.id === trip.destinationId);
        return destination ? [{ ...trip, destination }] : [];
      }),
    [stateTrips],
  );

  const visible = trips.filter((trip) => filter === "all" || trip.status === filter);
  const visited = trips.filter((trip) => trip.status === "visited");
  const ratings = visited
    .map((trip) => tripFeedback[trip.id]?.rating ?? trip.rating)
    .filter((rating): rating is number => typeof rating === "number");
  const average = ratings.length ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1) : "—";

  const openFeedback = (id: string) => {
    setEditing(id);
    setForm(tripFeedback[id] ?? { rating: 5, text: "" });
    setError("");
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || form.text.trim().length < 10) {
      setError("Please share at least 10 characters about your trip.");
      return;
    }
    setSaving(true);
    setTimeout(() => {
      saveTripFeedback(editing, { rating: form.rating, text: form.text.trim() });
      setSaving(false);
      setEditing(null);
      setError("");
      toast.success("Post-trip feedback saved!");
    }, 350);
  };

  return (
    <PageShell eyebrow="Your WanderWorld story" title="My trips & travel history">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={<CheckCircle2 />} value={String(visited.length)} label="Places visited" />
        <Stat icon={<Plane />} value={String(trips.length - visited.length)} label="Upcoming journeys" />
        <Stat icon={<Star />} value={average} label="Your average rating" />
      </div>

      <div className="mt-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-3">
          {([
            ["all", "All trips"],
            ["visited", "Visited"],
            ["upcoming", "Upcoming"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 active:scale-95 ${
                filter === value
                  ? "border-primary bg-primary text-primary-foreground shadow-elegant"
                  : "border-border bg-card hover:border-accent hover:text-accent"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <Link to="/plan" className="inline-flex items-center gap-2 font-semibold text-accent hover:underline">
          Plan another trip <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-8 space-y-6">
        {visible.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border p-12 text-center text-muted-foreground">
            No trips in this view yet.
          </div>
        ) : (
          visible.map((trip) => {
            const saved = tripFeedback[trip.id];
            const isDemoAdded = trip.id.startsWith("trip-demo-");
            return (
              <article
                key={trip.id}
                className="grid overflow-hidden rounded-3xl bg-card shadow-card transition duration-300 hover:shadow-elegant md:grid-cols-[260px_1fr] animate-fade-slide"
              >
                <Link
                  to="/destinations/$id"
                  params={{ id: trip.destination.id }}
                  className="group relative min-h-52 overflow-hidden"
                >
                  <img
                    src={trip.destination.image}
                    alt={trip.destination.name}
                    className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-card" />
                  <span
                    className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-semibold ${
                      trip.status === "visited"
                        ? "bg-success text-success-foreground"
                        : "bg-accent text-accent-foreground"
                    }`}
                  >
                    {trip.status === "visited" ? "Visited" : "Upcoming"}
                  </span>
                  {isDemoAdded && (
                    <span className="glass absolute right-4 top-4 rounded-full px-2.5 py-1 text-[11px] font-semibold text-hero-foreground">
                      Demo booking
                    </span>
                  )}
                  <div className="absolute bottom-4 left-4 text-hero-foreground">
                    <p className="text-xs">{trip.destination.country}</p>
                    <h2 className="font-display text-2xl">{trip.destination.name}</h2>
                  </div>
                </Link>
                <div className="p-6 sm:p-7">
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-accent" />
                      {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
                    </span>
                    <span className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-accent" />
                      {trip.travellers} {trip.travellers === 1 ? "traveller" : "travellers"}
                    </span>
                    <span className="flex items-center gap-2">
                      <Clock3 className="h-4 w-4 text-accent" />
                      {trip.destination.days} days
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm text-muted-foreground">{trip.destination.category} journey</span>
                    <div className="flex flex-wrap items-center gap-4">
                      {trip.status === "upcoming" && (
                        <>
                          <Link
                            to="/destinations/$id"
                            params={{ id: trip.destination.id }}
                            className="text-sm font-semibold text-accent hover:underline"
                          >
                            View itinerary
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              markTripStatus(trip.id, "visited");
                              toast.success(`Marked ${trip.destination.name} as visited!`);
                            }}
                            className="text-xs font-semibold text-muted-foreground transition hover:text-accent"
                          >
                            Mark as visited
                          </button>
                        </>
                      )}
                      {isDemoAdded && (
                        <button
                          type="button"
                          onClick={() => {
                            removeDemoTrip(trip.id);
                            toast.info(`Cancelled demo booking for ${trip.destination.name}`);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Cancel demo
                        </button>
                      )}
                    </div>
                  </div>
                  {saved ? (
                    <div className="mt-5 rounded-2xl bg-muted p-5">
                      <div className="flex gap-1" aria-label={`${saved.rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${star <= saved.rating ? "text-accent" : "text-muted-foreground/30"}`}
                            fill={star <= saved.rating ? "currentColor" : "none"}
                          />
                        ))}
                      </div>
                      <p className="mt-3 text-sm leading-relaxed">“{saved.text}”</p>
                      <button
                        type="button"
                        onClick={() => openFeedback(trip.id)}
                        className="mt-3 text-xs font-semibold text-accent hover:underline"
                      >
                        Edit feedback
                      </button>
                    </div>
                  ) : canReviewTrip(trip.status) ? (
                    <button
                      type="button"
                      onClick={() => openFeedback(trip.id)}
                      className="mt-5 inline-flex items-center gap-2 rounded-full border border-accent px-5 py-2.5 text-sm font-semibold text-accent transition hover:bg-accent hover:text-accent-foreground active:scale-95"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Share post-trip feedback
                    </button>
                  ) : (
                    <p className="mt-5 rounded-2xl bg-muted p-4 text-sm text-muted-foreground">
                      Post-trip feedback becomes available after this upcoming journey.
                    </p>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Post-trip feedback"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-hero/70 p-4 backdrop-blur-sm"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={submit}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg rounded-3xl bg-card p-7 shadow-elegant animate-in zoom-in-95"
          >
            <h2 className="font-display text-3xl">How was your trip?</h2>
            <p className="mt-2 text-sm text-muted-foreground">Your rating and feedback are temporary demo data.</p>
            <div className="mt-6 flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`${star} stars`}
                  onClick={() => setForm({ ...form, rating: star })}
                  className="transition hover:scale-110"
                >
                  <Star
                    className={`h-8 w-8 ${star <= form.rating ? "text-accent" : "text-muted-foreground/30"}`}
                    fill={star <= form.rating ? "currentColor" : "none"}
                  />
                </button>
              ))}
            </div>
            <textarea
              aria-label="Post-trip feedback"
              value={form.text}
              onChange={(event) => setForm({ ...form, text: event.target.value })}
              placeholder="What did you love? What could be better?"
              className="mt-5 min-h-32 w-full rounded-xl border border-border bg-background p-4 outline-hidden focus:border-accent"
            />
            {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-border px-5 py-2.5 transition hover:border-accent"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.02] disabled:opacity-80"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : (
                  "Save feedback"
                )}
              </button>
            </div>
          </form>
        </div>
      )}
      <p className="mt-8 text-xs text-muted-foreground">
        Travel history, upcoming journeys and feedback are sample data held in React state; refreshing resets your edits.
      </p>
    </PageShell>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl bg-card p-6 shadow-card transition hover:-translate-y-0.5 hover:shadow-elegant">
      <span className="rounded-2xl bg-accent/10 p-3 text-accent">{icon}</span>
      <div>
        <p className="font-display text-3xl">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
