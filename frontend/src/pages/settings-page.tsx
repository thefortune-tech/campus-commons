import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Check,
  LogOut,
  Moon,
  Sun,
  UserRound,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "../contexts/auth-context";
import { useTheme } from "../contexts/theme-context";

export function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    if (isSigningOut) return;

    setIsSigningOut(true);

    try {
      await logout();
      toast.success("You have been signed out.");
    } catch {
      toast.error("Your local session has been cleared.");
    } finally {
      navigate("/login", { replace: true });
    }
  }

  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase()
    : "Member";

  return (
    <div className="mx-auto max-w-4xl space-y-5 sm:space-y-7">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
          Campus Commons
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Settings
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Manage your account and application preferences.
        </p>
      </div>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
            <Sun size={19} />
          </div>
          <div>
            <h2 className="font-semibold text-ink">Appearance</h2>
            <p className="mt-1 text-sm text-muted">
              Choose your preferred theme.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-page p-1.5">
          <button
            type="button"
            onClick={() => setTheme("light")}
            aria-pressed={theme === "light"}
            className={`flex min-h-16 items-center justify-center gap-2 rounded-lg px-2 py-3 text-sm font-semibold transition-colors ${
              theme === "light"
                ? "bg-brand-solid text-white shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            <Sun size={18} />
            Light
            {theme === "light" && <Check size={16} />}
          </button>

          <button
            type="button"
            onClick={() => setTheme("dark")}
            aria-pressed={theme === "dark"}
            className={`flex min-h-16 items-center justify-center gap-2 rounded-lg px-2 py-3 text-sm font-semibold transition-colors ${
              theme === "dark"
                ? "bg-brand-solid text-white shadow-sm"
                : "text-muted hover:text-ink"
            }`}
          >
            <Moon size={18} />
            Dark
            {theme === "dark" && <Check size={16} />}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-7">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
            <UserRound size={19} />
          </div>
          <div>
            <h2 className="font-semibold text-ink">Account information</h2>
            <p className="mt-1 text-sm text-muted">
              Your basic account details.
            </p>
          </div>
        </div>

        <div className="mt-4 divide-y divide-border sm:mt-5">
          <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-muted">Full name</span>
            <span className="text-sm font-medium text-ink sm:text-right">
              {user?.fullName || "Not available"}
            </span>
          </div>
          <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-muted">Email address</span>
            <span className="break-all text-sm font-medium text-ink sm:text-right">
              {user?.email || "Not available"}
            </span>
          </div>
          <div className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm text-muted">Account role</span>
            <span className="text-sm font-medium text-ink sm:text-right">
              {roleLabel}
            </span>
          </div>
        </div>

        <Link
          to="/profile"
          className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand sm:w-auto"
        >
          Manage profile
          <ArrowRight size={16} />
        </Link>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-7">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
            <ShieldCheck size={19} />
          </div>
          <div>
            <h2 className="font-semibold text-ink">Security</h2>
            <p className="mt-1 text-sm text-muted">
              Keep your account access secure.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-4 rounded-xl bg-page p-4 sm:mt-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink">Sign out</p>
            <p className="mt-1 text-xs leading-5 text-muted">
              Sign out of your Campus Commons account on this device.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-600 sm:w-auto transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            <LogOut size={16} />
            {isSigningOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </section>
    </div>
  );
}


