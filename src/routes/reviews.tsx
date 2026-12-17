import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, Star, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { destinations } from "@/data/travel";
import { supabase } from "@/lib/supabase";
import { useTravelState } from "@/lib/travel-state";

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "Traveller Reviews — WanderWorld" },
      { name: "description", content: "Read and share reviews of WanderWorld journeys." },
      { property: "og:title", content: "Traveller Reviews — WanderWorld" },
      { property: "og:description", content: "Read and share reviews of WanderWorld journeys." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Reviews,
});

/**
 * Matches the columns AdminCustomerFeedback reads:
 * feedbacks(id, customer_name, customer_email, rating, message, created_at).
 * Submissions that the API refuses are held in this browser and retried, so a
 * guest review is never lost to a blocked insert.
 */
const FEEDBACK_QUEUE_KEY = "wwz_feedback_queue";

type FeedbackRow = {
  customer_name: string;
  customer_email: string;
  rating: number;
  message: string;
  created_at: string;
};

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage?.getItem === "function";
}

function readFeedbackQueue(): FeedbackRow[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(FEEDBACK_QUEUE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FeedbackRow[]) : [];
  } catch {
    return [];
  }
}

function writeFeedbackQueue(rows: FeedbackRow[]) {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(FEEDBACK_QUEUE_KEY, JSON.stringify(rows));
  } catch {
    // A full or blocked storage must not stop the form from working.
  }
}

function queueFeedback(row: FeedbackRow) {
  writeFeedbackQueue([...readFeedbackQueue(), row].slice(-50));
}

async function insertFeedback(row: FeedbackRow): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase.from("feedbacks").insert(row);
    if (error) {
      console.error("Feedback could not be saved to Supabase", error);
      return false;
    }
    return true;
  } catch (caught) {
    console.error("Feedback could not be saved to Supabase", caught);
    return false;
  }
}

/** Pushes anything queued in this browser. Returns how many were accepted. */
async function flushFeedbackQueue(): Promise<number> {
  const pending = readFeedbackQueue();
  if (pending.length === 0) return 0;
  const remaining: FeedbackRow[] = [];
  let sent = 0;
  for (const row of pending) {
    if (await insertFeedback(row)) sent += 1;
    else remaining.push(row);
  }
  writeFeedbackQueue(remaining);
  return sent;
}

function Stars({ n, onPick }: { n: number; onPick?: (n: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          disabled={!onPick}
          aria-label={`${i} stars`}
          onClick={() => onPick?.(i)}
          className={onPick ? "transition hover:scale-110" : ""}
        >
          <Star
            className={`h-5 w-5 ${i <= n ? "text-accent" : "text-muted-foreground"}`}
            fill={i <= n ? "currentColor" : "none"}
          />
        </button>
      ))}
    </div>
  );
}

function Reviews() {
  const { reviews: list, addReview, helpfulReviewIds, toggleHelpfulReview } = useTravelState();
  const [form, setForm] = useState({
    name: "",
    email: "",
    place: destinations[0]?.name ?? "",
    rating: 5,
    text: "",
  });
  const [minStars, setMinStars] = useState<number>(0);
  const [err, setErr] = useState("");
  const [posting, setPosting] = useState(false);
  const [postedBanner, setPostedBanner] = useState(false);

  // Anything queued while the API was refusing writes is pushed again here.
  useEffect(() => {
    void flushFeedbackQueue();
  }, []);

  const avg = (list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1);
  const visible = useMemo(
    () => (minStars === 0 ? list : list.filter((r) => r.rating >= minStars)),
    [list, minStars],
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim();
    const text = form.text.trim();

    if (!name || text.length < 10) {
      setErr("Please add your name and at least 10 characters.");
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErr("Enter a valid email address, or leave the email blank.");
      return;
    }

    setPosting(true);
    setErr("");

    // Listed on this page straight away, and sent to the feedback table the
    // admin Customer Feedback panel reads from.
    addReview({ name, place: form.place, rating: form.rating, text });

    const row: FeedbackRow = {
      customer_name: name,
      customer_email: email,
      rating: form.rating,
      message: `${text}\n\nTrip: ${form.place}`,
      created_at: new Date().toISOString(),
    };
    const saved = await insertFeedback(row);
    // Guests whose insert is refused by row level security keep their words
    // here instead of losing them.
    if (!saved) queueFeedback(row);

    setForm({ ...form, name: "", email: "", text: "", rating: 5 });
    setPosting(false);
    setPostedBanner(true);
    toast.success(
      saved
        ? "Your review has been published!"
        : "Review saved on this device. It will reach the team once the connection allows.",
    );
    setTimeout(() => setPostedBanner(false), 4000);
  };

  const input = "w-full rounded-xl border border-border bg-background px-4 py-3 outline-hidden transition focus:border-accent";

  return (
    <PageShell eyebrow="Stories" title="What travellers say">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="font-display text-5xl">{avg}</span>
              <div>
                <Stars n={Math.round(Number(avg))} />
                <p className="text-sm text-muted-foreground">{list.length} reviews</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {([
                [0, "All ratings"],
                [5, "5 stars only"],
                [4, "4+ stars"],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={minStars === value}
                  onClick={() => setMinStars(value)}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                    minStars === value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card hover:border-accent hover:text-accent"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {visible.map((r) => {
              const liked = helpfulReviewIds.includes(r.id);
              const helpfulCount = (r.helpful ?? 0) + (liked ? 1 : 0);
              return (
                <article
                  key={r.id}
                  className="flex flex-col justify-between rounded-3xl bg-card p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elegant animate-fade-slide"
                >
                  <div>
                    <Stars n={r.rating} />
                    <p className="mt-4 text-foreground">“{r.text}”</p>
                  </div>
                  <div className="mt-5 flex items-end justify-between gap-3 border-t border-border pt-4">
                    <div>
                      <p className="font-semibold">{r.name}</p>
                      <p className="text-xs uppercase tracking-widest text-accent">{r.place}</p>
                    </div>
                    <button
                      type="button"
                      aria-pressed={liked}
                      onClick={() => {
                        toggleHelpfulReview(r.id);
                        if (!liked) toast.success("Marked review as helpful");
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition active:scale-95 ${
                        liked
                          ? "border-accent bg-accent/10 text-accent"
                          : "border-border text-muted-foreground hover:border-accent hover:text-accent"
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span>{helpfulCount}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <form onSubmit={submit} className="h-fit space-y-4 rounded-3xl bg-card p-7 shadow-elegant lg:sticky lg:top-6">
          <h2 className="font-display text-2xl">Write a review</h2>
          {postedBanner && (
            <div className="flex items-center gap-2 rounded-2xl bg-success/15 px-4 py-3 text-sm font-medium text-success animate-in fade-in">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Review added! Thank you for sharing.
            </div>
          )}
          <input
            className={input}
            placeholder="Your name"
            aria-label="Your name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            className={input}
            type="email"
            placeholder="Your email (optional)"
            aria-label="Your email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <select
            className={input}
            aria-label="Destination"
            value={form.place}
            onChange={(e) => setForm({ ...form, place: e.target.value })}
          >
            {destinations.map((d) => (
              <option key={d.id}>{d.name}</option>
            ))}
          </select>
          <Stars n={form.rating} onPick={(rating) => setForm({ ...form, rating })} />
          <textarea
            className={`${input} min-h-28`}
            placeholder="Tell us about your trip"
            aria-label="Review"
            value={form.text}
            onChange={(e) => setForm({ ...form, text: e.target.value })}
          />
          {err && <p className="text-sm text-destructive">{err}</p>}
          <button
            type="submit"
            disabled={posting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3 font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-80"
          >
            {posting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Posting review...
              </>
            ) : (
              "Post review"
            )}
          </button>
        </form>
      </div>
    </PageShell>
  );
}
