import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, GraduationCap, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { confirmPasswordReset } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { ThemeToggle } from "../../components/ui/theme-toggle";

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("oobCode") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!token) {
      toast.error("This password reset link is invalid or incomplete.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      toast.error("Your password must contain between 8 and 72 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Your passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      await confirmPasswordReset(auth, token, newPassword);
      toast.success("Your password has been updated. Sign in with your new password.");
      navigate("/login", { replace: true });
    } catch {
      toast.error("This reset link is invalid or expired. Request a new one.");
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
            <LockKeyhole size={26} />
          </div>

          <h1 className="mt-7 font-display text-3xl font-bold tracking-tight">
            Set a new password
          </h1>

          <p className="mt-3 text-sm leading-6 text-muted">
            Choose a new password for your Campus Commons account.
          </p>

          {!token ? (
            <div className="mt-7 rounded-xl border border-border bg-page p-4">
              <p className="text-sm text-ink">
                This reset link is missing its token. Request a new password reset link.
              </p>

              <Link
                to="/forgot-password"
                className="mt-3 inline-block text-sm font-bold text-brand hover:underline"
              >
                Request another link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="newPassword" className="mb-2 block text-sm font-semibold">
                  New password
                </label>

                <input
                  id="newPassword"
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  type={showPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl border border-border bg-page px-4 py-3.5 text-sm outline-none focus:border-brand"
                />
              </div>

              <div>
                <label htmlFor="confirmPassword" className="mb-2 block text-sm font-semibold">
                  Confirm new password
                </label>

                <input
                  id="confirmPassword"
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Enter the password again"
                  className="w-full rounded-xl border border-border bg-page px-4 py-3.5 text-sm outline-none focus:border-brand"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-muted">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(event) => setShowPassword(event.target.checked)}
                  className="accent-brand"
                />
                Show passwords
              </label>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-solid px-5 py-3.5 text-sm font-semibold text-white hover:bg-brand-solid-hover disabled:opacity-60"
              >
                {isSubmitting ? "Updating password..." : "Reset password"}
                {!isSubmitting && <ArrowRight size={17} />}
              </button>
            </form>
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
