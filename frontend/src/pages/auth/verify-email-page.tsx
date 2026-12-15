import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, GraduationCap, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { auth } from "../../lib/firebase";
import { sendEmailVerification } from "firebase/auth";
import { ThemeToggle } from "../../components/ui/theme-toggle";

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  async function handleVerify() {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast.error("Sign in again to check your verification status.");
      navigate("/login");
      return;
    }

    setIsVerifying(true);

    try {
      await currentUser.reload();

      if (!auth.currentUser?.emailVerified) {
        toast.error("Your email is not verified yet. Open the link in your inbox first.");
        return;
      }

      toast.success("Email verified successfully. Sign in to continue.");
      await auth.signOut();
      navigate("/login", { replace: true });
    } catch {
      toast.error("We couldn't check your verification status. Try again.");
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleResend() {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      toast.error("Sign in again to request another verification link.");
      navigate("/login");
      return;
    }

    if (currentUser.email?.toLowerCase() !== email.trim().toLowerCase()) {
      toast.error("This email does not match the account currently signed in.");
      return;
    }

    setIsResending(true);

    try {
      await sendEmailVerification(currentUser);
      toast.success("A new verification link has been sent.");
    } catch {
      toast.error("We couldn't resend the verification link. Try again shortly.");
    } finally {
      setIsResending(false);
    }
  }

  return (
    <div className="min-h-screen bg-page text-ink">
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

      <main className="flex min-h-[calc(100vh-80px)] items-center justify-center px-5 py-10">
        <section className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-9">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-light text-brand">
            <MailCheck size={27} />
          </div>

          <p className="mt-7 text-xs font-bold uppercase tracking-[0.18em] text-brand">
            Email verification
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight">
            Check your inbox
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            We sent a verification link to your email address. Open the link
            in your inbox to verify your account, then return here.
          </p>
          <p className="mt-2 text-xs leading-5 text-muted">
            Can't find the email? Check your Gmail Spam folder.
          </p>

          <div className="mt-8 space-y-5">
            <div>
              <label htmlFor="verificationEmail" className="mb-2 block text-sm font-semibold">
                Email address
              </label>
              <input
                id="verificationEmail"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-border bg-page px-4 py-3.5 text-sm outline-none focus:border-brand"
              />
            </div>

            <button
              type="button"
              onClick={handleVerify}
              disabled={isVerifying}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-solid px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-solid-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isVerifying ? "Checking..." : "I've verified my email"}
              {!isVerifying && <ArrowRight size={17} />}
            </button>
          </div>

          <div className="mt-6 border-t border-border pt-5 text-center">
            <p className="text-sm text-muted">Didn't receive the email?</p>
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              className="mt-2 text-sm font-bold text-brand hover:underline disabled:opacity-60"
            >
              {isResending ? "Sending..." : "Resend verification link"}
            </button>
          </div>

          <Link to="/register" className="mt-6 flex items-center justify-center gap-2 text-sm font-semibold text-muted hover:text-brand">
            <ArrowLeft size={16} /> Back to registration
          </Link>
        </section>
      </main>
    </div>
  );
}
