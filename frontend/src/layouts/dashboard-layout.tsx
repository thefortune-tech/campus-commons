import { useState } from "react";
import { LogOut, MoreHorizontal, X } from "lucide-react";
import { NavLink, Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Compass,
  Package,
  CalendarDays,
  CreditCard,
  Bell,
  UserRound,
  Settings,
  GraduationCap,
  Plus,
} from "lucide-react";
import { ThemeToggle } from "../components/ui/theme-toggle";
import { useAuth } from "../contexts/auth-context";
import { useUnreadNotificationCount } from "../features/notifications/hooks/use-notifications";

const navigation = [
  { label: "Overview", path: "/", icon: LayoutDashboard },
  { label: "Explore resources", path: "/explore", icon: Compass },
  { label: "My listings", path: "/listings", icon: Package },
  { label: "Reservations", path: "/reservations", icon: CalendarDays },
  { label: "Payments", path: "/payments", icon: CreditCard },
];

const accountNavigation = [
  { label: "Notifications", path: "/notifications", icon: Bell },
  { label: "My profile", path: "/profile", icon: UserRound },
  { label: "Settings", path: "/settings", icon: Settings },
];

function NavigationLink({
  item,
  }: {
  item: (typeof navigation)[number];
}) {
  const Icon = item.icon;

  return (
    <NavLink
      to={item.path}
      end={item.path === "/"}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
          isActive
            ? "bg-brand-light text-brand"
            : "text-muted hover:bg-page hover:text-ink"
        }`
      }
    >
      <Icon size={19} strokeWidth={1.8} />
      {item.label}
    </NavLink>
  );
}

export function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // The local session is cleared by AuthProvider even if the request fails.
    }
    navigate("/login", { replace: true });
  }

  const allNavigation = [...navigation, ...accountNavigation];
  const currentPage =
    allNavigation.find((item) => item.path === location.pathname)?.label ??
    "Overview";

  return (
    <div className="min-h-screen bg-page">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-border bg-surface px-5 py-6 lg:flex">
        <Link to="/" className="mb-10 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-solid text-white">
            <GraduationCap size={23} />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-ink">
              Campus<span className="text-brand">Commons</span>
            </p>
            <p className="text-xs text-muted">Your campus, connected.</p>
          </div>
        </Link>

        <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-widest text-muted">
          Workspace
        </p>

        <nav className="flex flex-col gap-1">
          {navigation.map((item) => (
            <NavigationLink key={item.path} item={item} />
          ))}
        </nav>

        <p className="mb-3 mt-9 px-3 text-[11px] font-semibold uppercase tracking-widest text-muted">
          Account
        </p>

        <nav className="flex flex-col gap-1">
          {accountNavigation.map((item) => (
            <NavigationLink key={item.path} item={item} />
          ))}
        </nav>

        <div className="mt-auto rounded-2xl bg-brand-light p-4">
          <p className="text-sm font-semibold text-brand">
            Have something to share?
          </p>
          <p className="mt-1 text-xs leading-5 text-muted">
            List your unused resources and make them useful to someone else.
          </p>
          <Link
            to="/listings"
            className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-brand-solid px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-solid-hover"
          >
            <Plus size={15} />
            Add a resource
          </Link>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface px-4 sm:px-7 lg:h-[72px] lg:px-9">
          <div>
            <p className="text-xs text-muted">Campus Commons</p>
            <h1 className="max-w-[150px] truncate text-sm font-bold text-ink sm:max-w-none sm:text-base">
              {currentPage}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <ThemeToggle />

            <Link
              to="/notifications"
              aria-label="Notifications"
              className="relative rounded-xl border border-border p-2.5 text-muted transition-colors hover:bg-page hover:text-brand"
            >
              <Bell size={19} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-solid px-1 text-[9px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/profile"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-light text-sm font-bold text-brand"
              aria-label="My profile"
            >
              {user?.fullName?.charAt(0).toUpperCase() ?? "CC"}
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl border border-border px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-page hover:text-ink"
              aria-label="Sign out"
            >
              <LogOut size={17} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto min-h-[calc(100vh-72px)] max-w-[1440px] px-4 py-7 pb-24 sm:px-7 lg:px-9 lg:pb-10">
          <Outlet />
        </main>
      </div>

      <div className="lg:hidden">
        {showMoreMenu && (
          <div className="fixed inset-x-3 bottom-[5.5rem] z-50 rounded-2xl border border-border bg-surface p-3 shadow-xl">
            <div className="mb-3 flex items-center justify-between px-1">
              <p className="text-sm font-semibold text-ink">More options</p>
              <button
                type="button"
                onClick={() => setShowMoreMenu(false)}
                aria-label="Close menu"
                className="rounded-lg p-1.5 text-muted hover:bg-page"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[navigation[2], navigation[4], accountNavigation[0], accountNavigation[2]].map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={() => setShowMoreMenu(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl border border-border p-3 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-brand-light text-brand"
                          : "text-muted hover:bg-page hover:text-ink"
                      }`
                    }
                  >
                    <Icon size={19} />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        )}

        <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-1 overflow-x-auto overscroll-x-contain border-t border-border bg-surface/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(0,0,0,0.04)] backdrop-blur-lg [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            navigation[0],
            navigation[1],
            navigation[3],
            accountNavigation[1],
          ].map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `flex min-h-12 min-w-[76px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition-colors ${
                    isActive ? "text-brand" : "text-muted"
                  }`
                }
              >
                <Icon size={20} />
                {item.label === "Explore resources"
                  ? "Explore"
                  : item.label === "Reservations"
                    ? "Bookings"
                    : item.label === "My profile"
                      ? "Profile"
                      : "Home"}
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setShowMoreMenu((previous) => !previous)}
            aria-expanded={showMoreMenu}
            aria-label="More navigation options"
            className={`flex min-h-12 min-w-[76px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition-colors ${
              showMoreMenu ||
              ["/payments", "/listings", "/notifications", "/settings"].includes(location.pathname)
                ? "text-brand"
                : "text-muted"
            }`}
          >
            {showMoreMenu ? <X size={20} /> : <MoreHorizontal size={20} />}
            More
          </button>
        </nav>
      </div>
    </div>
  );
}










