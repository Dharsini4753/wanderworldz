import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Star } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { destinations } from "@/data/travel";

export const Route = createFileRoute("/reviews")({
  head: () => ({ meta: [
    { title: "Traveller Reviews — WanderWorld" }, { name: "description", content: "Read and share reviews of WanderWorld journeys." },
    { property: "og:title", content: "Traveller Reviews — WanderWorld" }, { property: "og:description", content: "Read and share reviews of WanderWorld journeys." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Reviews,
});

type Review = { id: number; name: string; place: string; rating: number; text: string };
const seed: Review[] = [
  { id: 1, name: "Ananya R.", place: "Santorini", rating: 5, text: "The sunset villa was beyond anything I imagined. Every detail was handled." },
  { id: 2, name: "Marco L.", place: "Kyoto", rating: 5, text: "Our guide opened doors to temples we never would have found alone." },
  { id: 3, name: "Sophie K.", place: "Banff", rating: 4, text: "Breathtaking lakes and a cosy lodge. Would love one more day!" },
  { id: 4, name: "Arjun P.", place: "Bali", rating: 5, text: "Perfect mix of adventure and relaxation. Booking again next year." },
];

function Stars({ n, onPick }: { n: number; onPick?: (n: number) => void }) {
  return <div className="flex gap-1">{[1, 2, 3, 4, 5].map((i) => (
    <button key={i} type="button" disabled={!onPick} aria-label={`${i} stars`} onClick={() => onPick?.(i)}>
      <Star className={`h-5 w-5 ${i <= n ? "text-accent" : "text-muted-foreground/40"}`} fill={i <= n ? "currentColor" : "none"} />
    </button>))}</div>;
}

function Reviews() {
  const [list, setList] = useState(seed);
  const [form, setForm] = useState({ name: "", place: destinations[0]?.name ?? "", rating: 5, text: "" });
  const [err, setErr] = useState("");
  const avg = (list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || form.text.trim().length < 10) return setErr("Please add your name and at least 10 characters.");
    setList([{ id: Date.now(), ...form, name: form.name.trim(), text: form.text.trim() }, ...list]);
    setForm({ ...form, name: "", text: "", rating: 5 }); setErr("");
  };
  const input = "w-full rounded-xl border border-border bg-background px-4 py-3 outline-hidden focus:border-accent";

  return (
    <PageShell eyebrow="Stories" title="What travellers say">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div>
          <div className="mb-8 flex items-center gap-4"><span className="font-display text-5xl">{avg}</span><div><Stars n={Math.round(Number(avg))} /><p className="text-sm text-muted-foreground">{list.length} reviews</p></div></div>
          <div className="grid gap-5 sm:grid-cols-2">
            {list.map((r) => (
              <article key={r.id} className="rounded-3xl bg-card p-6 shadow-card transition hover:-translate-y-1 hover:shadow-elegant animate-in fade-in">
                <Stars n={r.rating} />
                <p className="mt-4 text-foreground/90">“{r.text}”</p>
                <p className="mt-5 font-semibold">{r.name}</p><p className="text-xs uppercase tracking-widest text-accent">{r.place}</p>
              </article>
            ))}
          </div>
        </div>
        <form onSubmit={submit} className="h-fit space-y-4 rounded-3xl bg-card p-7 shadow-elegant lg:sticky lg:top-6">
          <h2 className="font-display text-2xl">Write a review</h2>
          <input className={input} placeholder="Your name" aria-label="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <select className={input} aria-label="Destination" value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })}>
            {destinations.map((d) => <option key={d.id}>{d.name}</option>)}
          </select>
          <Stars n={form.rating} onPick={(rating) => setForm({ ...form, rating })} />
          <textarea className={`${input} min-h-28`} placeholder="Tell us about your trip" aria-label="Review" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
          {err && <p className="text-sm text-destructive">{err}</p>}
          <button className="w-full rounded-xl bg-accent py-3 font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.02]">Post review</button>
        </form>
      </div>
    </PageShell>
  );
}
