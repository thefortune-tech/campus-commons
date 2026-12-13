import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Compass,
  PackagePlus,
  Search,
  ShieldCheck,
} from "lucide-react";

const actions = [
  {
    number: "01",
    title: "Find what you need",
    description: "Explore equipment, materials and useful resources available around your campus.",
    icon: Search,
    link: "/explore",
    action: "Explore resources",
  },
  {
    number: "02",
    title: "Put resources to use",
    description: "List equipment you own and make it accessible to people who need it.",
    icon: PackagePlus,
    link: "/listings",
    action: "Create a listing",
  },
  {
    number: "03",
    title: "Keep things moving",
    description: "Manage reservation requests, approvals, handovers and returns.",
    icon: CalendarCheck,
    link: "/reservations",
    action: "View reservations",
  },
];

export function DashboardPage() {
  return (
    <div className="space-y-8">
      {/* Mobile-specific dashboard */}
      <section className="space-y-6 lg:hidden">
        <div className="relative overflow-hidden rounded-[1.6rem] bg-[#252D39] px-5 py-7 text-white">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full border border-white/10" />

          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Your campus resource network
            </div>
            <h2 className="mt-5 max-w-xs font-display text-[2rem] font-bold leading-[1.12] tracking-tight">
              Make more happen with what your campus has.
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-white/75">
              Discover useful resources, connect with owners and share what you have.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Link to="/explore" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-3 py-3 text-xs font-bold text-white">
                <Search size={16} />
                Explore
              </Link>
              <Link to="/listings" className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-3 py-3 text-xs font-bold text-white">
                <PackagePlus size={16} />
                Share a resource
              </Link>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">Quick access</p>
            <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-ink">
              What would you like to do?
            </h2>
          </div>
          <div className="space-y-3">
            {actions.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.number} to={item.link} className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 transition-colors active:bg-page">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-stone text-ink">
                    <Icon size={21} strokeWidth={1.9} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-ink">{item.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-muted">{item.description}</p>
                  </div>
                  <ArrowRight size={18} className="shrink-0 text-brand" />
                </Link>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-brand">
            <ShieldCheck size={17} />
            <p className="text-[10px] font-bold uppercase tracking-[0.16em]">How it works</p>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {["Discover", "Reserve", "Share"].map((step, index) => (
              <div key={step} className="rounded-xl bg-page px-2 py-3 text-center">
                <span className="text-[10px] font-bold text-brand">0{index + 1}</span>
                <p className="mt-1 text-xs font-semibold text-ink">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Existing desktop dashboard */}
      <div className="hidden lg:block space-y-10">
      <section className="relative isolate overflow-hidden rounded-[1.75rem] bg-[#252D39] text-white">
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-20">
          <div className="absolute -right-20 -top-36 h-[28rem] w-[28rem] rounded-full border border-white/50" />
          <div className="absolute -right-8 -top-24 h-[22rem] w-[22rem] rounded-full border border-white/40" />
          <div className="absolute -bottom-40 right-56 h-[25rem] w-[25rem] rounded-full border border-white/30" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px)] bg-[size:36px_36px]" />
        </div>

        <div className="relative grid gap-10 px-6 py-9 sm:px-10 sm:py-12 lg:grid-cols-[1.35fr_0.65fr] lg:items-end lg:px-12 lg:py-14">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 border-b border-white/25 pb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">
              <span className="h-2 w-2 rounded-full bg-accent" />
              The campus resource network
            </div>

            <h2 className="mt-7 max-w-2xl font-display text-4xl font-semibold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">
              Good resources shouldn't sit unused.
            </h2>

            <p className="mt-5 max-w-lg text-sm leading-7 text-white/85 sm:text-base">
              Discover what is available around you, connect with resource
              owners and make more happen with what your campus already has.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/explore"
                className="group inline-flex items-center gap-3 rounded-lg bg-accent px-5 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#C65D43]"
              >
                Explore resources
                <ArrowUpRight size={17} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>

              <Link
                to="/listings"
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3.5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-white/10"
              >
                <PackagePlus size={17} />
                Share a resource
              </Link>
            </div>
          </div>

          <div className="hidden lg:block">
            <div className="border-l border-white/20 pl-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75">
                A better way to share
              </p>
              <p className="mt-4 font-display text-2xl font-medium leading-snug text-white/90">
                Discover.
                <br />
                Reserve.
                <br />
                Make it count.
              </p>
              <div className="mt-6 flex items-center gap-2 text-xs text-white/75">
                <ShieldCheck size={15} />
                Built around campus communities
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap border-t border-white/15 px-6 py-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/75 sm:px-10 lg:px-12">
          <span className="mr-8">01 / Discover</span>
          <span className="mr-8">02 / Reserve</span>
          <span>03 / Share</span>
        </div>
      </section>

      <section>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
              Start here
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Make the most of your campus.
            </h2>
            <p className="mt-2 text-sm font-medium text-ink">
              Three simple ways to get involved with Campus Commons.
            </p>
          </div>
          <span className="hidden text-xs font-semibold text-ink sm:block">
            YOUR CAMPUS. MORE POSSIBILITIES.
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {actions.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.number}
                to={item.link}
                className="group relative flex min-h-[245px] flex-col overflow-hidden rounded-2xl border border-border bg-surface p-6 transition-all duration-200 hover:-translate-y-1 hover:border-brand/50 hover:shadow-xl hover:shadow-ink/5"
              >
                <div className="flex items-start justify-between">
                  <span className="font-display text-xs font-bold tracking-widest text-ink">
                    {item.number} / 03
                  </span>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone text-ink transition-colors group-hover:bg-brand-light group-hover:text-brand">
                    <Icon size={21} strokeWidth={2} />
                  </div>
                </div>

                <h3 className="mt-8 font-display text-lg font-bold text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 max-w-sm text-sm font-medium leading-6 text-ink">
                  {item.description}
                </p>

                <div className="mt-auto flex items-center gap-2 pt-6 text-sm font-bold text-brand">
                  {item.action}
                  <ArrowRight
                    size={16}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </div>

                <div className="pointer-events-none absolute -bottom-12 -right-8 h-28 w-28 rounded-full border border-border/70 transition-transform duration-300 group-hover:scale-125" />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
            The idea behind it
          </p>
          <h2 className="mt-3 max-w-lg font-display text-2xl font-bold leading-snug text-ink">
            Useful things become more valuable when they are shared.
          </h2>
          <p className="mt-3 max-w-xl text-sm font-medium leading-7 text-ink">
            Campus Commons brings resource owners and people who need those
            resources together. Find an item, request a reservation, get
            approval and coordinate its use through one platform.
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
              The process
            </span>
            <Compass size={20} className="text-brand" />
          </div>
          <div className="mt-8 space-y-4">
            {["Discover a resource", "Request and get approval", "Pay and coordinate handover"].map((step, index) => (
              <div key={step} className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-ink/40 text-xs font-bold text-ink">
                  {index + 1}
                </span>
                <p className="text-sm font-semibold text-ink">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
          </div>
    </div>
  );
}
