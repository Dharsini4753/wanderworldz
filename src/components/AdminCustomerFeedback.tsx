import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, RefreshCw, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

type FeedbackEntry = {
  id: string;
  customer_name: string;
  customer_email: string;
  rating: number;
  message: string;
  created_at: string;
};

export function AdminCustomerFeedback() {
  const [entries, setEntries] = useState<FeedbackEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    setError("");
    if (!supabase) {
      setError("Supabase is not configured. Add the project URL and publishable key to the app environment.");
      setLoading(false);
      return;
    }

    const { data, error: queryError } = await supabase
      .from("feedbacks")
      .select("id, customer_name, customer_email, rating, message, created_at")
      .order("created_at", { ascending: false });

    if (queryError) {
      setError("Feedback could not be loaded. Sign in with a Supabase user listed in public.admin_users.");
      setLoading(false);
      return;
    }

    setEntries(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadFeedback();
  }, [loadFeedback]);

  const deleteFeedback = async (entry: FeedbackEntry) => {
    if (!supabase || !window.confirm(`Delete feedback from ${entry.customer_name}?`)) return;
    setDeletingId(entry.id);
    const { error: deleteError } = await supabase.from("feedbacks").delete().eq("id", entry.id);
    setDeletingId(null);
    if (deleteError) {
      toast.error("Feedback could not be deleted.");
      return;
    }
    setEntries((current) => current.filter((item) => item.id !== entry.id));
    toast.success("Feedback deleted.");
  };

  return (
    <section aria-labelledby="admin-feedback-title" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Customer voice</p>
          <h2 id="admin-feedback-title" className="mt-2 font-display text-3xl font-semibold text-[#142B3B]">
            Customer Feedback
          </h2>
          <p className="mt-2 text-sm text-slate-700">Read ratings and comments submitted through the website.</p>
        </div>
        <button
          type="button"
          onClick={() => void loadFeedback()}
          disabled={loading}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-white px-4 py-2 text-sm font-semibold text-[#142B3B] transition hover:bg-muted disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error && <p role="alert" className="rounded-xl border border-destructive bg-destructive/10 p-4 text-sm font-medium text-destructive">{error}</p>}

      {loading ? (
        <div className="flex items-center gap-3 rounded-2xl border border-border bg-white p-8 text-sm font-medium text-slate-700">
          <LoaderCircle className="h-5 w-5 animate-spin" /> Loading customer feedback…
        </div>
      ) : !error && entries.length === 0 ? (
        <div className="rounded-2xl border border-border bg-white p-8 text-center">
          <p className="font-semibold text-[#142B3B]">No feedback yet</p>
          <p className="mt-1 text-sm text-slate-700">New customer submissions will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => (
            <article key={entry.id} className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-semibold text-[#142B3B]">{entry.customer_name}</h3>
                  <a className="mt-1 inline-block text-sm font-medium text-slate-700 underline decoration-border underline-offset-2 hover:text-[#142B3B]" href={`mailto:${entry.customer_email}`}>
                    {entry.customer_email}
                  </a>
                  <p className="mt-2 text-xs font-medium text-slate-700">
                    {new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(entry.created_at))}
                  </p>
                </div>
                <div className="flex items-center gap-1" aria-label={`${entry.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star key={index} aria-hidden="true" className={`h-4 w-4 ${index < entry.rating ? "text-amber-800" : "text-slate-700"}`} fill={index < entry.rating ? "currentColor" : "none"} />
                  ))}
                  <span className="ml-1 text-sm font-bold text-[#142B3B]">{entry.rating}/5</span>
                </div>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#1E293B]">{entry.message}</p>
              <div className="mt-4 flex justify-end border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => void deleteFeedback(entry)}
                  disabled={deletingId === entry.id}
                  aria-label={`Delete feedback from ${entry.customer_name}`}
                  className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-rose-900 transition hover:bg-rose-50 disabled:opacity-60"
                >
                  {deletingId === entry.id ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
