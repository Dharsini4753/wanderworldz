import { useState, type FormEvent } from "react";
import { LoaderCircle, Star } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

const inputClass =
  "mt-2 w-full rounded-xl border border-border bg-white px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-accent focus:ring-2 focus:ring-accent/20";

export function CustomerFeedbackForm() {
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) {
      toast.error("Feedback is not available yet. Please configure the Supabase project settings.");
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from("feedbacks").insert({
      customer_name: customerName.trim(),
      customer_email: customerEmail.trim(),
      rating,
      message: message.trim(),
    });
    setSubmitting(false);

    if (error) {
      toast.error("We could not submit your feedback. Please try again.");
      return;
    }

    setSubmitted(true);
    setCustomerName("");
    setCustomerEmail("");
    setRating(5);
    setMessage("");
    toast.success("Thank you for sharing your feedback!");
  };

  return (
    <section aria-labelledby="customer-feedback-title" className="mt-10 rounded-3xl border border-border bg-white p-6 shadow-card sm:p-9">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Your experience matters</p>
        <h2 id="customer-feedback-title" className="mt-2 font-display text-3xl text-foreground">
          Share your feedback
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Tell us how we can make your next journey even better.
        </p>

        {submitted && (
          <p role="status" className="mt-5 rounded-xl border border-success bg-success/10 px-4 py-3 text-sm font-semibold text-success">
            Thank you. Your feedback has been received.
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-sm font-semibold text-foreground" htmlFor="feedback-name">
              Full name
              <input
                id="feedback-name"
                name="customer_name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={120}
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                className={inputClass}
                placeholder="Your name"
              />
            </label>
            <label className="text-sm font-semibold text-foreground" htmlFor="feedback-email">
              Email address
              <input
                id="feedback-email"
                name="customer_email"
                type="email"
                autoComplete="email"
                required
                maxLength={320}
                value={customerEmail}
                onChange={(event) => setCustomerEmail(event.target.value)}
                className={inputClass}
                placeholder="you@example.com"
              />
            </label>
          </div>

          <fieldset>
            <legend className="text-sm font-semibold text-foreground">Your rating</legend>
            <div className="mt-2 flex gap-1" role="group" aria-label="Rating from 1 to 5 stars">
              {Array.from({ length: 5 }, (_, index) => {
                const star = index + 1;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
                    aria-pressed={rating === star}
                    className="rounded-md p-1.5 text-amber-800 outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Star className="h-7 w-7" fill={star <= rating ? "currentColor" : "none"} />
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="block text-sm font-semibold text-foreground" htmlFor="feedback-message">
            Your feedback
            <textarea
              id="feedback-message"
              name="message"
              required
              minLength={10}
              maxLength={5000}
              rows={5}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              className={inputClass}
              placeholder="What went well, and what could we improve?"
            />
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 font-semibold text-accent-foreground transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/25 disabled:cursor-wait disabled:opacity-75"
          >
            {submitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
            {submitting ? "Submitting…" : "Submit feedback"}
          </button>
          <p className="text-xs leading-5 text-muted-foreground">Your email is visible only to authorized Wanderworldz admins.</p>
        </form>
      </div>
    </section>
  );
}
