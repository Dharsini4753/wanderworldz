import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { isCurrentUserAdmin, supabase } from "@/lib/supabase";

export const Route = createFileRoute("/admin/login")({
  component: AdminLoginPage,
});

export function AdminLoginPage() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    void isCurrentUserAdmin().then((isAdmin) => {
      if (active && isAdmin) void navigate({ to: "/admin/dashboard" });
      if (active) setIsLoading(false);
    });
    return () => { active = false; };
  }, [navigate]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!supabase) {
      setErrorMsg("Supabase is not configured. Add its URL and publishable key to the app environment.");
      return;
    }

    setSubmitting(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (signInError) {
      setSubmitting(false);
      setErrorMsg("Sign in failed. Check your credentials and try again.");
      return;
    }

    if (!(await isCurrentUserAdmin())) {
      await supabase.auth.signOut();
      setSubmitting(false);
      setErrorMsg("This account is not listed as an authorized Wanderworldz admin.");
      return;
    }

    setSuccessMsg("Signed in successfully.");
    window.setTimeout(() => {
      void navigate({ to: "/admin/dashboard" });
    }, 350);
  };

  return (
    <main className="min-h-screen bg-[#F5F2EA] text-[#142B3B] lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative isolate flex min-h-[340px] flex-col justify-between overflow-hidden bg-[#142B3B] p-7 text-white sm:p-10 lg:min-h-screen lg:p-14">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_20%,rgba(197,164,109,0.2),transparent_35%),linear-gradient(145deg,#142B3B,#0D202D)]" />
        <div className="absolute -bottom-36 -right-32 -z-10 h-96 w-96 rounded-full border border-[#C5A46D]/20" />
        <div className="absolute -bottom-24 -right-20 -z-10 h-72 w-72 rounded-full border border-[#C5A46D]/15" />

        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#C5A46D] text-[#142B3B] shadow-lg shadow-black/20">
            <Compass className="h-6 w-6" />
          </span>
          <span>
            <span className="block font-display text-2xl font-semibold leading-none">
              Wanderworldz
            </span>
            <span className="mt-1 block text-[9px] uppercase tracking-[0.2em] text-[#E4C98F]">
              Private travel suite
            </span>
          </span>
        </div>

        <div className="mt-12 max-w-xl lg:mt-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#E4C98F]">
            Travel with intention
          </p>
          <h1 className="mt-5 font-display text-4xl font-medium leading-tight sm:text-5xl lg:text-6xl">
            A more considered way to discover the world.
          </h1>
          <p className="mt-6 max-w-md text-sm leading-7 text-white">
            Thoughtful itineraries, remarkable places, and the details that make every journey
            personal.
          </p>
          <div className="mt-10 flex items-center gap-3 text-xs text-white">
            <span className="h-px w-10 bg-[#C5A46D]" />
            <span>Discover. Design. Depart.</span>
          </div>
        </div>

        <p className="mt-12 text-[9px] uppercase tracking-[0.2em] text-white">
          Wanderworldz · Travel with intention
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10 lg:px-14">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 transition hover:text-[#142B3B]"
          >
            <span aria-hidden="true">←</span> Back to Website
          </Link>

          <div className="mt-8 rounded-[1.75rem] border border-border bg-white p-6 shadow-[0_30px_90px_-45px_rgba(20,43,59,0.35)] sm:p-9">
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-700">
              Admin portal
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-[#142B3B] sm:text-4xl">
              Welcome back
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-700">
              Sign in to manage journeys, bookings, and customer feedback.
            </p>

            {errorMsg && (
              <div
                role="alert"
                id="admin-login-error"
                className="mt-6 flex items-center gap-2.5 rounded-xl border border-[#E9C9BE] bg-[#FBF0EC] px-4 py-3 text-sm text-[#8F4638]"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mt-6 flex items-center gap-2.5 rounded-xl border border-[#D9E7D9] bg-[#F0F7EF] px-4 py-3 text-sm text-[#42684A]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
              <div>
                <label
                  htmlFor="admin-login-email"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-700"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-700" />
                  <input
                    id="admin-login-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    aria-invalid={Boolean(errorMsg)}
                    aria-describedby={errorMsg ? "admin-login-error" : undefined}
                    className="h-12 w-full rounded-xl border border-border bg-white pl-11 pr-4 text-sm text-[#142B3B] outline-none transition placeholder:text-slate-700 focus:border-[#B9785F] focus:ring-4 focus:ring-[#B9785F]/10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-login-password"
                  className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-700" />
                  <input
                    id="admin-login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    aria-invalid={Boolean(errorMsg)}
                    aria-describedby={errorMsg ? "admin-login-error" : undefined}
                    className="h-12 w-full rounded-xl border border-border bg-white py-3 pl-11 pr-12 text-sm text-[#142B3B] outline-none transition placeholder:text-slate-700 focus:border-[#B9785F] focus:ring-4 focus:ring-[#B9785F]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-700 transition hover:bg-[#F5F2EA] hover:text-[#142B3B]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || isLoading}
                className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#B9785F] px-5 text-sm font-semibold text-white shadow-[0_10px_25px_-14px_rgba(143,70,56,0.8)] transition hover:bg-[#A9654D] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#B9785F]/25"
              >
                {submitting ? "Signing in…" : "Sign in"} <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-6 text-center text-xs leading-5 text-slate-700">
              Authorized administrators only
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
