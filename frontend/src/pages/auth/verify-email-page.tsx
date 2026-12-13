import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, GraduationCap, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { resendVerificationCode, verifyEmail } from "../../features/auth/api/auth.api";
import { getApiErrorMessage } from "../../lib/api-error";
import { ThemeToggle } from "../../components/ui/theme-toggle";

export function VerifyEmailPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [code, setCode] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!/^\d{6}$/.test(code)) {
      toast.error("Enter the six-digit verification code.");
      return;
    }

    setIsVerifying(true);

    try {
      const response = await verifyEmail({
        email: email.trim().toLowerCase(),
        code,
      });

      toast.success(response.message);
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(getApiErrorMessage(error, "We couldn't verify your email."));
    } finally {
      setIsVerifying(false);
    }
  }

  async function handleResend() {
    if (!email.trim()) {
      toast.error("Enter the email address you registered with.");
      return;
    }

    setIsResending(true);

    try {
      const response = await resendVerificationCode(email.trim().toLowerCase());
      toast.success(response.message);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "We couldn't resend the code."));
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
            We sent a six-digit verification code to your email address.
            Enter it below to activate your account.
          </p>

          <form onSubmit={handleVerify} className="mt-8 space-y-5">
            <div>
              <label htmlFor="verificationEmail" className="mb-2 block text-sm font-semibold">Email address</label>
              <input id="verificationEmail" type="email" required value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-border bg-page px-4 py-3.5 text-sm outline-none focus:border-brand" />
            </div>

            <div>
              <label htmlFor="verificationCode" className="mb-2 block text-sm font-semibold">Verification code</label>
              <input id="verificationCode" required inputMode="numeric"
                autoComplete="one-time-code" maxLength={6} value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className="w-full rounded-xl border border-border bg-page px-4 py-4 text-center font-display text-2xl font-bold tracking-[0.45em] outline-none focus:border-brand" />
              <p className="mt-2 text-xs text-muted">Enter the six-digit code sent to your inbox.</p>
            </div>

            <button type="submit" disabled={isVerifying || code.length !== 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-solid px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-solid-hover disabled:cursor-not-allowed disabled:opacity-60">
              {isVerifying ? "Verifying..." : "Verify email"}
              {!isVerifying && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="mt-6 border-t border-border pt-5 text-center">
            <p className="text-sm text-muted">Didn't receive a code?</p>
            <button type="button" onClick={handleResend} disabled={isResending}
              className="mt-2 text-sm font-bold text-brand hover:underline disabled:opacity-60">
              {isResending ? "Sending..." : "Resend verification code"}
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
