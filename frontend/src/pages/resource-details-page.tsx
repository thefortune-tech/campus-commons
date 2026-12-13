import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Package,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useResource } from "../features/resources/hooks/use-resources";
import { createReservation } from "../features/reservations/api/reservation.api";

const currency = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function toLocalIso(date: string, hour: number) {
  const [year, month, day] = date.split("-").map(Number);
  const value = new Date(year, month - 1, day, hour, 0, 0);

  return value.toISOString();
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(date));
}

export function ResourceDetailsPage() {
  const { id = "" } = useParams();
  const { data: resource, isLoading, isError, refetch } = useResource(id);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const reservationMutation = useMutation({
    mutationFn: () => {
      if (!resource) {
        throw new Error("Resource information is unavailable.");
      }

      return createReservation(resource.id, {
        startAt: toLocalIso(startDate, 9),
        endAt: toLocalIso(endDate, 17),
      });
    },
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Reservation request submitted.");
    },
    onError: (error: Error) => {
      toast.error(
        error.message || "Unable to submit your reservation. Try again.",
      );
    },
  });

  const handleReservation = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!startDate || !endDate) {
      toast.error("Select both reservation dates.");
      return;
    }

    if (new Date(endDate) < new Date(startDate)) {
      toast.error("The end date must be after the start date.");
      return;
    }

    reservationMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 animate-pulse">
        <div className="h-5 w-32 rounded bg-stone" />
        <div className="grid gap-6 lg:grid-cols-[1.5fr_0.85fr]">
          <div className="h-[420px] rounded-3xl bg-stone" />
          <div className="h-[420px] rounded-3xl bg-stone" />
        </div>
      </div>
    );
  }

  if (isError || !resource) {
    return (
      <section className="mx-auto max-w-xl py-20 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-stone text-muted">
          <Package size={30} />
        </div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Resource unavailable
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          We couldn't load this resource. It may have been removed or is no
          longer available.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => refetch()}
            className="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-ink transition hover:bg-stone"
          >
            Try again
          </button>
          <Link
            to="/explore"
            className="rounded-xl bg-brand-solid px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-solid-hover"
          >
            Back to Explore
          </Link>
        </div>
      </section>
    );
  }

  const isAvailable = resource.status === "ACTIVE";
  const isFree = resource.pricePerDayKobo === 0;
  const dailyPrice = resource.pricePerDayKobo / 100;

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <Link
        to="/explore"
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted transition hover:text-brand"
      >
        <ArrowLeft size={17} />
        Back to Explore
      </Link>

      <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_0.85fr]">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-3xl border border-border bg-surface">
            <div className="relative flex min-h-64 items-center justify-center overflow-hidden bg-stone px-8 py-12 sm:min-h-80">
              <div className="absolute -right-16 -top-20 h-72 w-72 rounded-full border border-ink/10" />
              <div className="absolute -right-5 -top-9 h-52 w-52 rounded-full border border-ink/10" />
              <div className="absolute -bottom-28 -left-16 h-72 w-72 rounded-full border border-ink/10" />

              <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-border bg-surface text-brand shadow-sm">
                <Package size={42} strokeWidth={1.4} />
              </div>

              <span className="absolute bottom-5 left-6 text-xs font-bold uppercase tracking-[0.2em] text-muted">
                Campus Commons / Resource
              </span>
            </div>

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-brand-light px-3 py-1.5 text-xs font-semibold text-brand">
                  {resource.category.name}
                </span>

                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                    isAvailable
                      ? "bg-emerald-500/10 text-emerald-600"
                      : "bg-stone text-muted"
                  }`}
                >
                  {resource.status === "ACTIVE"
                    ? "Available"
                    : resource.status === "UNAVAILABLE"
                      ? "Currently unavailable"
                      : "Inactive"}
                </span>
              </div>

              <h1 className="mt-5 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
                {resource.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-muted">
                <span className="inline-flex items-center gap-2">
                  <MapPin size={16} className="text-brand" />
                  {resource.location}
                </span>

                <span className="inline-flex items-center gap-2">
                  <CalendarDays size={16} className="text-brand" />
                  Listed {formatDate(resource.createdAt)}
                </span>
              </div>

              <div className="my-7 border-t border-border" />

              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  About this resource
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted">
                  {resource.description}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-surface p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone text-brand">
                <UserRound size={21} />
              </div>
              <div>
                <h2 className="font-display font-bold text-ink">
                  Resource owner
                </h2>
                <p className="text-sm text-muted">
                  Listed by {resource.owner.fullName}
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-start gap-3 rounded-2xl bg-stone/60 p-4">
              <ShieldCheck size={19} className="mt-0.5 shrink-0 text-brand" />
              <p className="text-xs leading-6 text-muted">
                Your reservation request goes directly to the resource owner.
                The owner must approve it before you can proceed to payment.
              </p>
            </div>
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-6">
          <section className="rounded-3xl border border-border bg-surface p-6 sm:p-7">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">
              Usage fee
            </p>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-3xl font-extrabold tracking-tight text-ink">
                {isFree ? "Free" : currency.format(dailyPrice)}
              </span>
              {!isFree && (
                <span className="text-sm text-muted">/ day</span>
              )}
            </div>

            <p className="mt-2 text-xs leading-5 text-muted">
              {isFree
                ? "This resource is free to use."
                : "The final usage fee is calculated by the platform based on your reservation duration."}
            </p>

            <div className="my-6 border-t border-border" />

            {submitted ? (
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                  <CheckCircle2 size={23} />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-ink">
                  Request submitted
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Your reservation is now awaiting the owner's approval. You
                  will be able to proceed to payment if it is approved.
                </p>
                <p className="mt-4 text-xs font-semibold text-emerald-600">
                  Status: Pending approval
                </p>
                <Link
                  to="/reservations"
                  className="mt-5 inline-flex w-full items-center justify-center rounded-xl bg-brand-solid px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-solid-hover"
                >
                  View reservations
                </Link>
              </div>
            ) : !isAvailable ? (
              <div className="rounded-2xl bg-stone p-5">
                <p className="font-semibold text-ink">
                  Not currently available
                </p>
                <p className="mt-2 text-sm leading-6 text-muted">
                  This resource is not accepting reservation requests right
                  now.
                </p>
              </div>
            ) : (
              <form onSubmit={handleReservation} className="space-y-5">
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">
                    Request a reservation
                  </h3>
                  <p className="mt-1 text-xs leading-5 text-muted">
                    Choose when you need this resource.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="startDate"
                    className="mb-2 block text-sm font-semibold text-ink"
                  >
                    Start date
                  </label>
                  <input
                    id="startDate"
                    type="date"
                    required
                    min={getToday()}
                    value={startDate}
                    onChange={(event) => {
                      setStartDate(event.target.value);
                      if (
                        endDate &&
                        event.target.value &&
                        endDate < event.target.value
                      ) {
                        setEndDate("");
                      }
                    }}
                    className="w-full rounded-xl border border-border bg-page px-4 py-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                  />
                  <p className="mt-1.5 text-xs text-muted">
                    Collection time: 9:00 AM
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="endDate"
                    className="mb-2 block text-sm font-semibold text-ink"
                  >
                    End date
                  </label>
                  <input
                    id="endDate"
                    type="date"
                    required
                    min={startDate || getToday()}
                    value={endDate}
                    onChange={(event) => setEndDate(event.target.value)}
                    className="w-full rounded-xl border border-border bg-page px-4 py-3 text-sm text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/15"
                  />
                  <p className="mt-1.5 text-xs text-muted">
                    Return time: 5:00 PM
                  </p>
                </div>

                {startDate && endDate && endDate >= startDate && (
                  <div className="flex items-start gap-2 rounded-xl bg-stone p-3">
                    <Clock3 size={16} className="mt-0.5 shrink-0 text-brand" />
                    <p className="text-xs leading-5 text-muted">
                      {formatDate(startDate)}-- {formatDate(endDate)}
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={
                    reservationMutation.isPending ||
                    !startDate ||
                    !endDate ||
                    endDate < startDate
                  }
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-solid px-5 py-3.5 text-sm font-bold text-white transition hover:bg-brand-solid-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {reservationMutation.isPending
                    ? "Submitting request..."
                    : "Request to reserve"}
                </button>

                <p className="text-center text-xs leading-5 text-muted">
                  No payment is taken at this stage. Payment becomes available
                  only after the owner approves your request.
                </p>
              </form>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
