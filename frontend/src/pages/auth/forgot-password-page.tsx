import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, GraduationCap, Mail } from "lucide-react";
import { toast } from "sonner";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { ThemeToggle } from "../../components/ui/theme-toggle";

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      setSubmitted(true);
      toast.success("Password reset link sent. Check your inbox.");
    } catch {
      toast.error("We couldn't send the reset link. Check the email address and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="flex items-center justify-between px-5 py-5 sm:px-10">
        <Link to="/login" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-solid text-white">
            <GraduationCap size={23} />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Campus<span className="text-brand">Commons</span>
          </span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex min-h-[calc(100vh-80px)] items-center justify-center px-5 py-10">
        <section className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-9">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-light text-brand">
            <Mail size={26} />
          </div>

          <h1 className="mt-7 font-display text-3xl font-bold tracking-tight">
            Forgot your password?
          </h1>

          <p className="mt-3 text-sm leading-6 text-muted">
            Enter the email address associated with your account. If it is
            eligible for recovery, we'll send you a password reset link.
          </p>

          {!submitted ? (
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="recoveryEmail" className="mb-2 block text-sm font-semibold">
                  Email address
                </label>

                <input
                  id="recoveryEmail"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-border bg-page px-4 py-3.5 text-sm outline-none focus:border-brand"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-solid px-5 py-3.5 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
              >
                {isSubmitting ? "Sending..." : "Send reset link"}
                {!isSubmitting && <ArrowRight size={17} />}
              </button>
            </form>
          ) : (
            <div className="mt-8 rounded-xl border border-border bg-page p-4">
              <p className="text-sm font-semibold text-ink">Check your inbox</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                If an account is eligible for recovery, a password reset
                link will arrive at the email address you provided.
              </p>
            </div>
          )}

          <Link
            to="/login"
            className="mt-7 flex items-center justify-center gap-2 text-sm font-semibold text-muted hover:text-brand"
          >
            <ArrowLeft size={16} /> Back to sign in
          </Link>
        </section>
      </main>
    </div>
  );
}
