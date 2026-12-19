import { ContactLocationCard } from '../components/CompanyLocation';
import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { CompanyLocation } from "@/components/CompanyLocation";
import { CustomerFeedbackForm } from "@/components/CustomerFeedbackForm";
import { PageShell } from "@/components/PageShell";
import { CONTACT_INFO } from "@/lib/contact";
import { supabase } from "@/lib/supabase";
import { useAdminSettings } from "@/lib/use-admin-settings";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Us — WanderWorld" },
      { name: "description", content: "Call, chat on WhatsApp, or send a message to WanderWorld for curated trip assistance." },
      { property: "og:title", content: "Contact Us — WanderWorld" },
      { property: "og:description", content: "Reach WanderWorld directly via phone call, WhatsApp, or our message form." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
});

type FormState = { name: string; email: string; message: string };
type FormErrors = Partial<Record<keyof FormState, string>>;
type SentMessage = FormState & { id: string; sentAt: string };

function ContactPage() {
  const { settings } = useAdminSettings();
  const [form, setForm] = useState<FormState>({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([]);
  const [justSent, setJustSent] = useState<SentMessage | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const companyPhone =
    settings.companyPhone?.trim() ||
    settings.contactPhone?.trim() ||
    CONTACT_INFO.phoneDisplay;
  const companyEmail =
    settings.companyEmail?.trim() ||
    settings.contactEmail?.trim() ||
    ((CONTACT_INFO as { email?: string }).email ?? "concierge@wanderworldz.com");
  const companyTelHref = companyPhone
    ? `tel:${companyPhone.replace(/[^\d+]/g, "")}`
    : CONTACT_INFO.telHref;

  const validate = (values: FormState): FormErrors => {
    const next: FormErrors = {};
    if (values.name.trim().length < 2) {
      next.name = "Please enter your full name (at least 2 characters).";
    }
    if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) {
      next.email = "Please enter a valid email address.";
    }
    if (values.message.trim().length < 10) {
      next.message = "Please enter a message of at least 10 characters.";
    }
    return next;
  };

  const handleFieldChange = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validate(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      toast.error("Please fix the highlighted fields before sending.");
      return;
    }

    if (!supabase) {
      toast.error("Messaging service is unavailable right now. Please call or use WhatsApp.");
      return;
    }

    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedMessage = form.message.trim();

    setSubmitting(true);
    try {
      const { error: insertError } = await supabase.from("feedbacks").insert({
        name: trimmedName,
        email: trimmedEmail,
        message: trimmedMessage,
      });
      if (insertError) {
        console.error("Failed to save contact message to Supabase", insertError);
        toast.error("Could not send your message. Please try again.");
        return;
      }

      const entry: SentMessage = {
        id: `MSG-${String(Date.now()).slice(-5)}`,
        name: trimmedName,
        email: trimmedEmail,
        message: trimmedMessage,
        sentAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setSentMessages((prev) => [entry, ...prev]);
      setJustSent(entry);
      setForm({ name: "", email: "", message: "" });
      toast.success("Your message has been sent!");
    } catch (caught) {
      console.error("Contact form submission failed", caught);
      toast.error("Could not send your message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const focusMessageForm = () => {
    nameInputRef.current?.focus();
  };

  const inputClass = (hasError?: string) =>
    `w-full rounded-xl border bg-background px-4 py-3 text-sm outline-hidden transition focus:border-accent ${
      hasError ? "border-destructive" : "border-border"
    }`;

  return (
    <PageShell eyebrow="Personal travel concierge" title="Contact WanderWorld" showFooter>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
        {/* Direct Contact Options */}
        <div className="space-y-5">
          <div className="rounded-3xl bg-card p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elegant">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <span className="rounded-2xl bg-accent/15 p-3 text-accent">
                  <Phone className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Call directly</p>
                  <h2 className="mt-1 font-display text-2xl">Speak with us</h2>
                  <p className="mt-1 text-sm font-medium text-foreground">{companyPhone}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Mail className="h-3.5 w-3.5 text-accent" />
                    <a href={`mailto:${companyEmail}`} className="hover:underline">
                      {companyEmail}
                    </a>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-accent" />
                    {CONTACT_INFO.hours}
                  </p>
                </div>
              </div>
            </div>
            <a
              href={companyTelHref}
              aria-label={`Call ${companyPhone}`}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 hover:scale-[1.01] active:scale-[0.98]"
            >
              <Phone className="h-4 w-4 text-accent" />
              Call {companyPhone}
            </a>
          </div>

          <div className="rounded-3xl bg-card p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-elegant">
            <div className="flex items-start gap-4">
              <span className="rounded-2xl bg-[#25D366]/15 p-3 text-emerald-900">
                <MessageCircle className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-emerald-900">Instant chat</p>
                <h2 className="mt-1 font-display text-2xl">WhatsApp Concierge</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Quick itinerary questions, custom trip ideas, or transport help on WhatsApp.
                </p>
              </div>
            </div>
            <a
              href={CONTACT_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat on WhatsApp"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-semibold text-white shadow-card transition hover:bg-[#20bd5a] hover:scale-[1.01] active:scale-[0.98]"
            >
              <MessageCircle className="h-4 w-4" />
              Open WhatsApp Chat
            </a>
          </div>

          <div className="rounded-3xl bg-hero p-6 text-hero-foreground shadow-elegant">
            <div className="flex items-start gap-4">
              <span className="rounded-2xl bg-hero-foreground/10 p-3 text-accent">
                <MessageSquare className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
                  Office location
                </p>
                <h2 className="mt-1 font-display text-2xl">Kovilpatti office</h2>
                <p className="mt-1.5 flex items-center gap-2 text-xs text-hero-foreground">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />
                  {CONTACT_INFO.location}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={focusMessageForm}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-hero-foreground/20 bg-hero-foreground/10 px-5 py-2.5 text-sm font-semibold text-hero-foreground transition hover:border-accent hover:text-accent"
            >
              <Send className="h-4 w-4" />
              Send a message using the form
            </button>
          </div>
        </div>

        {/* Message Form */}
        <div className="rounded-3xl bg-card p-7 shadow-elegant sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">Direct message</p>
          <h2 className="mt-2 font-display text-3xl">Send us a message</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Tell us where you are dreaming of going and how many travellers are joining.
          </p>

          {justSent ? (
            <div className="mt-6 rounded-2xl border border-success/30 bg-success/10 p-6 text-center animate-in zoom-in-95">
              <CheckCircle2 className="mx-auto h-11 w-11 text-success" />
              <h3 className="mt-3 font-display text-2xl">Message received, {justSent.name}!</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Reference <span className="font-semibold text-foreground">{justSent.id}</span> · Confirmation for{" "}
                <span className="font-medium text-foreground">{justSent.email}</span>.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setJustSent(null)}
                  className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-glow transition hover:scale-105"
                >
                  Send another message
                </button>
                <a
                  href={CONTACT_INFO.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-2.5 text-sm font-semibold transition hover:border-[#25D366] hover:text-emerald-900"
                >
                  <MessageCircle className="h-4 w-4" />
                  Chat on WhatsApp
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div>
                <label htmlFor="contact-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Name
                </label>
                <input
                  ref={nameInputRef}
                  id="contact-name"
                  type="text"
                  placeholder="Your full name"
                  value={form.name}
                  onChange={(e) => handleFieldChange("name", e.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "contact-name-error" : undefined}
                  className={inputClass(errors.name)}
                />
                {errors.name && (
                  <p id="contact-name-error" className="mt-1.5 text-xs text-destructive">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="contact-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "contact-email-error" : undefined}
                  className={inputClass(errors.email)}
                />
                {errors.email && (
                  <p id="contact-email-error" className="mt-1.5 text-xs text-destructive">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="contact-message" className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Message
                  </label>
                  <span className="text-xs text-muted-foreground">{form.message.trim().length} chars</span>
                </div>
                <textarea
                  id="contact-message"
                  rows={5}
                  placeholder="Tell us your preferred destinations, dates, or questions..."
                  value={form.message}
                  onChange={(e) => handleFieldChange("message", e.target.value)}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "contact-message-error" : undefined}
                  className={inputClass(errors.message)}
                />
                {errors.message && (
                  <p id="contact-message-error" className="mt-1.5 text-xs text-destructive">
                    {errors.message}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3.5 font-semibold text-accent-foreground shadow-glow transition hover:scale-[1.01] active:scale-[0.98] disabled:opacity-80"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending message...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Send Message
                  </>
                )}
              </button>
            </form>
          )}

          {sentMessages.length > 0 && (
            <div className="mt-6 border-t border-border pt-5">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Sent in this session ({sentMessages.length})
              </p>
              <div className="mt-3 space-y-2.5">
                {sentMessages.slice(0, 3).map((item) => (
                  <div key={item.id} className="rounded-xl bg-muted/60 px-4 py-3 text-xs">
                    <div className="flex items-center justify-between font-semibold">
                      <span>{item.id} · {item.name}</span>
                      <span className="text-muted-foreground">{item.sentAt}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-muted-foreground">{item.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <CustomerFeedbackForm />
      <CompanyLocation />
    </PageShell>
  );
}
