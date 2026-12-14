import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, GraduationCap, LockKeyhole, Mail, UserRound } from "lucide-react";
import { toast } from "sonner";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
} from "firebase/auth";
import { auth } from "../../lib/firebase";
import { useAuth } from "../../contexts/auth-context";
import { getApiErrorMessage } from "../../lib/api-error";
import { ThemeToggle } from "../../components/ui/theme-toggle";
import { AuthLoadingOverlay } from "../../components/shared/auth-loading-overlay";

export function RegisterPage() {
  const navigate = useNavigate();
  const { loginWithGoogle } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (fullName.trim().length < 2) {
      toast.error("Enter your full name.");
      return;
    }

    if (password.length < 8 || password.length > 72) {
      toast.error("Your password must contain between 8 and 72 characters.");
      return;
    }

    setIsSubmitting(true);

    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim().toLowerCase(),
        password,
      );

      await updateProfile(credential.user, {
        displayName: fullName.trim(),
      });

      await sendEmailVerification(credential.user);

      toast.success("Verification link sent. Check your email inbox.");
      navigate(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "We couldn't create your account."));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignUp() {
    setIsSubmitting(true);

    try {
      await loginWithGoogle();
      toast.success("Welcome to Campus Commons!");
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Google sign-up failed."));
    } finally {
      setIsSubmitting(false);
    }
  }
  return (
    <>
      <div inert={isSubmitting} aria-busy={isSubmitting} className="min-h-screen bg-page text-ink">
      <header className="flex items-center justify-between px-5 py-5 sm:px-10">
        <Link to="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-solid text-white">
            <GraduationCap size={23} />
          </span>
          <span className="text-lg font-bold tracking-tight">
            Campus<span className="text-brand">Commons</span>
          </span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-80px)] max-w-6xl items-center gap-12 px-5 py-10 lg:grid-cols-2 lg:px-10">
        <section className="hidden lg:block">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand">
            A better way to share campus resources
          </p>
          <h1 className="mt-6 max-w-lg font-display text-5xl font-bold leading-[1.12] tracking-tight">
            What you have can help someone else.
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-muted">
            Discover useful resources around your campus, share what you own,
            and make student life a little easier.
          </p>
          <div className="mt-12 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-2xl font-bold text-brand">Discover</p>
              <p className="mt-2 text-sm text-muted">Find resources within your campus community.</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-5">
              <p className="text-2xl font-bold text-brand">Connect</p>
              <p className="mt-2 text-sm text-muted">Share equipment and make better use of it.</p>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand">
              Get started
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight">
              Create your account
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Join your campus community. It only takes a moment.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="fullName" className="mb-2 block text-sm font-semibold">Full name</label>
                <div className="flex items-center gap-3 rounded-xl border border-border bg-page px-4 focus-within:border-brand">
                  <UserRound size={18} className="shrink-0 text-muted" />
                  <input id="fullName" required minLength={2} maxLength={100}
                    autoComplete="name" value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Your full name"
                    className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-muted" />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-semibold">Email address</label>
                <div className="flex items-center gap-3 rounded-xl border border-border bg-page px-4 focus-within:border-brand">
                  <Mail size={18} className="shrink-0 text-muted" />
                  <input id="email" required type="email" autoComplete="email"
                    value={email} onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-muted" />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-semibold">Password</label>
                <div className="flex items-center gap-3 rounded-xl border border-border bg-page px-4 focus-within:border-brand">
                  <LockKeyhole size={18} className="shrink-0 text-muted" />
                  <input id="password" required minLength={8} maxLength={72}
                    autoComplete="new-password" type={showPassword ? "text" : "password"}
                    value={password} onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-muted" />
                  <button type="button" onClick={() => setShowPassword((value) => !value)}
                    className="shrink-0 text-xs font-semibold text-brand">
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <p className="mt-2 text-xs text-muted">Use between 8 and 72 characters.</p>
              </div>

              <button type="submit" disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-solid px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-solid-hover disabled:cursor-not-allowed disabled:opacity-60">
                {isSubmitting ? "Creating account..." : "Create account"}
                {!isSubmitting && <ArrowRight size={17} />}
              </button>
            </form>

                        <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted">
                Or sign up with
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <button
              type="button"
              onClick={handleGoogleSignUp}
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-border bg-page px-5 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-sm font-bold text-[#4285F4]">
                G
              </span>
              Continue with Google
            </button>
<p className="mt-7 text-center text-sm text-muted">
              Already have an account?{" "}
              <Link to="/login" className="font-bold text-brand hover:underline">Sign in</Link>
            </p>
          </div>
          <p className="mt-5 text-center text-xs text-muted">
            By creating an account, you agree to use Campus Commons responsibly.
          </p>
        </section>
      </main>
      </div>
      {isSubmitting && <AuthLoadingOverlay message="Please wait, setting up your account..." />}
    </>
  );
}



