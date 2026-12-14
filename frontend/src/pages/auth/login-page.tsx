import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, GraduationCap, LockKeyhole, Mail } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../contexts/auth-context";
import { getApiErrorMessage } from "../../lib/api-error";
import { ThemeToggle } from "../../components/ui/theme-toggle";
import { AuthLoadingOverlay } from "../../components/shared/auth-loading-overlay";

export function LoginPage() {
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const from = (location.state as { from?: { pathname?: string } } | null)
    ?.from?.pathname ?? "/";

  async function handleGoogleSignIn() {
    setIsSubmitting(true);

    try {
      await loginWithGoogle();
      toast.success("Welcome back!");
      navigate(from, { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Google sign-in failed."));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      await login({
        email: email.trim().toLowerCase(),
        password,
      });

      toast.success("Welcome back!");
      navigate(from, { replace: true });
    } catch (error) {
      const message = error instanceof Error ? error.message.toLowerCase() : "";

      if (message.includes("verify")) {
        toast.error("Verify your email before signing in.");
        navigate(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
        return;
      }

      toast.error(getApiErrorMessage(error, "We couldn't sign you in."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div inert={isSubmitting} aria-busy={isSubmitting} className="min-h-screen bg-page text-ink">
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
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">
            Welcome back
          </p>

          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">
            Sign in to your account
          </h1>

          <p className="mt-2 text-sm leading-6 text-muted">
            Continue discovering and sharing campus resources.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label htmlFor="loginEmail" className="mb-2 block text-sm font-semibold">
                Email address
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-page px-4 focus-within:border-brand">
                <Mail size={18} className="shrink-0 text-muted" />

                <input
                  id="loginEmail"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-muted"
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="loginPassword" className="text-sm font-semibold">
                  Password
                </label>

                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-brand hover:underline"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-border bg-page px-4 focus-within:border-brand">
                <LockKeyhole size={18} className="shrink-0 text-muted" />

                <input
                  id="loginPassword"
                  required
                  autoComplete="current-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-muted"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="shrink-0 text-xs font-semibold text-brand"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-solid px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-solid-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
              {!isSubmitting && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="my-6 flex items-center gap-4">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted">Or continue with</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-border bg-page px-5 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-sm font-bold text-[#4285F4]">G</span>
            Continue with Google
          </button>

          <p className="mt-7 text-center text-sm text-muted">
            Don't have an account?{" "}
            <Link to="/register" className="font-bold text-brand hover:underline">
              Create account
            </Link>
          </p>
        </section>
      </main>
      </div>
      {isSubmitting && <AuthLoadingOverlay message="Please wait, signing you in..." />}
    </>
  );
}
