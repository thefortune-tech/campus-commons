import { useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  CreditCard,
  Check,
  CheckCheck,
  LoaderCircle,
  MapPin,
  Package,
  RotateCcw,
  X,
} from "lucide-react";

import {
  useIncomingReservations,
  useMyReservations,
  useReservationAction,
} from "../features/reservations/hooks/use-reservations";

import { useMyPayments, useCreatePaymentCheckout } from "../features/payments/hooks/use-payments";
import type { PaymentStatus } from "../features/payments/api/payment.api";

import type {
  ReservationAction,
  ReservationRecord,
  ReservationStatus,
} from "../features/reservations/api/reservation.api";

type Tab = "outgoing" | "incoming";

const statusStyles: Record<ReservationStatus, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-[#E8C98B] dark:text-[#252D39] dark:ring-[#E8C98B]",
  APPROVED: "bg-orange-50 text-orange-800 ring-orange-200 dark:bg-[#E8A18D] dark:text-[#252D39] dark:ring-[#E8A18D]",
  REJECTED: "bg-red-50 text-red-700 ring-red-200 dark:bg-[#E6A09A] dark:text-[#252D39] dark:ring-[#E6A09A]",
  CANCELLED: "bg-stone-100 text-stone-600 ring-stone-200 dark:bg-[#D6D0C5] dark:text-[#252D39] dark:ring-[#D6D0C5]",
  COMPLETED: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-[#A8C5A0] dark:text-[#252D39] dark:ring-[#A8C5A0]",
};

const statusLabels: Record<ReservationStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
  COMPLETED: "Completed",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatDateRange(startAt: string, endAt: string) {
  return `${formatDate(startAt)} - ${formatDate(endAt)}`;
}

function ReservationCard({
  reservation,
  incoming,
  onAction,
  isPending,
  paymentStatus,
  onPay,
  isPaying,
}: {
  reservation: ReservationRecord;
  incoming: boolean;
  onAction: (id: string, action: ReservationAction) => void;
  isPending: boolean;
  paymentStatus?: PaymentStatus;
  onPay: (reservationId: string) => void;
  isPaying: boolean;
}) {
  const actions: {
    label: string;
    action: ReservationAction;
    icon: typeof Check;
    style: string;
  }[] = [];

  if (incoming && reservation.status === "PENDING") {
    actions.push(
      {
        label: "Approve request",
        action: "approve",
        icon: Check,
        style: "bg-[#252D39] text-white hover:bg-[#394453]",
      },
      {
        label: "Reject",
        action: "reject",
        icon: X,
        style: "border border-stone-300 dark:border-stone-600 text-stone-700 hover:bg-stone-100 dark:hover:bg-[#414A55]",
      },
    );
  }

  if (
    incoming &&
    reservation.status === "APPROVED" &&
    !reservation.handedOverAt
  ) {
    actions.push({
      label: "Confirm handover",
      action: "handover",
      icon: Package,
      style: "bg-[#252D39] text-white hover:bg-[#394453]",
    });
  }

  if (
    !incoming &&
    reservation.handedOverAt &&
    !reservation.receivedAt
  ) {
    actions.push({
      label: "Confirm receipt",
      action: "confirm-receipt",
      icon: CheckCheck,
      style: "bg-[#252D39] text-white hover:bg-[#394453]",
    });
  }

  if (
    !incoming &&
    reservation.receivedAt &&
    !reservation.returnInitiatedAt
  ) {
    actions.push({
      label: "Initiate return",
      action: "initiate-return",
      icon: RotateCcw,
      style: "bg-[#252D39] text-white hover:bg-[#394453]",
    });
  }

  if (
    incoming &&
    reservation.returnInitiatedAt &&
    !reservation.returnConfirmedAt
  ) {
    actions.push({
      label: "Confirm return",
      action: "confirm-return",
      icon: CheckCheck,
      style: "bg-[#252D39] text-white hover:bg-[#394453]",
    });
  }

  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:shadow-md dark:border-[#414A55] dark:bg-[#343D49] sm:p-6">
      <div className="lg:hidden">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F8F7F3] text-[#E16B4A] dark:bg-[#252D39]">
              <Package size={21} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#E16B4A]">
                {incoming ? "Incoming booking" : "Your reservation"}
              </p>
              <h3 className="mt-1 text-base font-bold leading-snug text-[#252D39] dark:text-[#F8F7F3]">
                {reservation.resource.title}
              </h3>
              <p className="mt-1 flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
                <MapPin size={13} />
                <span className="truncate">{reservation.resource.location}</span>
              </p>
            </div>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ${statusStyles[reservation.status]}`}>
            {statusLabels[reservation.status]}
          </span>
        </div>

        <div className="mt-5 rounded-xl border border-stone-200 bg-[#F8F7F3] p-3 dark:border-[#414A55] dark:bg-[#252D39]">
          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
            Reservation period
          </p>
          <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#252D39] dark:text-[#F8F7F3]">
            <CalendarDays size={16} className="shrink-0 text-[#E16B4A]" />
            {formatDateRange(reservation.startAt, reservation.endAt)}
          </div>
        </div>

        <div className="mt-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
            {incoming ? "Requested by" : "Reservation progress"}
          </p>
          <p className="mt-1 text-sm font-semibold text-[#252D39] dark:text-[#F8F7F3]">
            {incoming
              ? reservation.requester?.fullName ?? "Requester"
              : reservation.returnConfirmedAt
                ? "Item returned and reservation completed"
                : reservation.returnInitiatedAt
                  ? "Return initiated — awaiting owner confirmation"
                  : reservation.receivedAt
                    ? "Item received by you"
                    : reservation.handedOverAt
                      ? "Handover confirmed — awaiting receipt"
                      : reservation.status === "COMPLETED"
                        ? "Reservation completed"
                        : reservation.status === "APPROVED"
                          ? "Approved — awaiting next step"
                          : reservation.status === "PENDING"
                            ? "Awaiting owner response"
                            : statusLabels[reservation.status]}
          </p>
          {incoming && reservation.requester?.email && (
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              {reservation.requester.email}
            </p>
          )}
        </div>

        {!incoming && reservation.status === "APPROVED" && paymentStatus === "SUCCESS" && (
          <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 dark:bg-[#A8C5A0] dark:text-[#252D39]">
            <Check size={14} className="mr-1 inline" /> Payment completed
          </p>
        )}

        {!incoming && reservation.status === "APPROVED" && paymentStatus === "PENDING" && (
          <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-700 dark:bg-[#E8C98B] dark:text-[#252D39]">
            Payment awaiting verification
          </p>
        )}

        {!incoming && reservation.status === "APPROVED" && paymentStatus !== "SUCCESS" && paymentStatus !== "PENDING" && (
          <button
            type="button"
            disabled={isPaying}
            onClick={() => onPay(reservation.id)}
            className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E16B4A] px-4 py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {isPaying ? <LoaderCircle size={17} className="animate-spin" /> : <CreditCard size={17} />}
            {isPaying ? "Preparing checkout..." : paymentStatus === "FAILED" ? "Try payment again" : "Pay now"}
          </button>
        )}

        {actions.length > 0 && (
          <div className="mt-4 grid gap-2">
            {actions.map(({ label, action, icon: Icon, style }) => (
              <button
                key={action}
                type="button"
                disabled={isPending}
                onClick={() => onAction(reservation.id, action)}
                className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition disabled:opacity-50 ${style}`}
              >
                {isPending ? <LoaderCircle size={17} className="animate-spin" /> : <Icon size={17} />}
                {label}
              </button>
            ))}
          </div>
        )}

        {incoming && reservation.status === "APPROVED" && !reservation.handedOverAt && (
          <p className="mt-3 text-xs leading-5 text-stone-400">
            Handover can only be confirmed after successful payment.
          </p>
        )}

        <div className="mt-4 border-t border-stone-100 pt-3 dark:border-[#414A55]">
          <p className="text-[10px] font-medium text-stone-400">
            REQUEST #{reservation.id.slice(-8)}
          </p>
        </div>
      </div>

      <div className="hidden lg:block">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex min-w-[100px] items-center justify-center rounded-full px-4 py-1.5 text-xs font-semibold ring-1 dark:text-[#252D39] ${statusStyles[reservation.status]}`}
            >
              {statusLabels[reservation.status]}
            </span>
            <span className="text-xs text-stone-400 dark:text-stone-500">
              Request #{reservation.id.slice(-8)}
            </span>
          </div>

          <h3 className="text-lg font-bold text-[#252D39] dark:text-[#F8F7F3]">
            {reservation.resource.title}
          </h3>

          <p className="mt-1 flex items-center gap-1.5 text-sm text-stone-500 dark:text-stone-400">
            <MapPin size={14} />
            {reservation.resource.location}
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
          <CalendarDays size={16} />
          <span>
            {formatDateRange(reservation.startAt, reservation.endAt)}
          </span>
        </div>
      </div>

      <div className="mt-5 grid gap-3 rounded-xl bg-[#F8F7F3] dark:bg-[#252D39] p-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-stone-400 dark:text-stone-500">
            {incoming ? "Requested by" : "Request submitted"}
          </p>
          <p className="mt-1 text-sm font-semibold text-[#252D39] dark:text-[#F8F7F3]">
            {incoming
              ? reservation.requester?.fullName ?? "Requester"
              : formatDate(reservation.createdAt)}
          </p>
          {incoming && reservation.requester?.email && (
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              {reservation.requester.email}
            </p>
          )}
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-stone-400 dark:text-stone-500">
            Reservation progress
          </p>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
            {reservation.returnConfirmedAt
              ? "Item returned and reservation completed"
              : reservation.returnInitiatedAt
                ? "Return initiated - awaiting owner confirmation"
                : reservation.receivedAt
                  ? "Item received by requester"
                  : reservation.handedOverAt
                    ? "Handover confirmed - awaiting receipt"
                    : reservation.status === "COMPLETED"
                      ? "Reservation completed"
                      : reservation.status === "APPROVED"
                        ? "Approved - awaiting next step"
                        : reservation.status === "PENDING"
                          ? "Awaiting owner response"
                          : statusLabels[reservation.status]}
          </p>
        </div>
      </div>

      {actions.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {actions.map(({ label, action, icon: Icon, style }) => (
            <button
              key={action}
              type="button"
              disabled={isPending}
              onClick={() => onAction(reservation.id, action)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${style}`}
            >
              {isPending ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Icon size={16} />
              )}
              {label}
            </button>
          ))}
        </div>
      )}

      {!incoming && reservation.status === "APPROVED" && paymentStatus === "SUCCESS" && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:bg-[#A8C5A0] dark:text-[#252D39]">
          Payment completed
        </p>
      )}

      {!incoming && reservation.status === "APPROVED" && paymentStatus === "PENDING" && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:bg-[#E8C98B] dark:text-[#252D39]">
          Payment awaiting verification
        </p>
      )}

      {!incoming &&
        reservation.status === "APPROVED" &&
        paymentStatus !== "SUCCESS" &&
        paymentStatus !== "PENDING" && (
          <div className="mt-5">
            <button
              type="button"
              disabled={isPaying}
              onClick={() => onPay(reservation.id)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E16B4A] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#cc5c3d] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {isPaying ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <CreditCard size={16} />
              )}
              {isPaying ? "Preparing checkout..." : paymentStatus === "FAILED" ? "Try payment again" : "Pay now"}
            </button>
          </div>
        )}

      {incoming &&
        reservation.status === "APPROVED" &&
        !reservation.handedOverAt && (
          <p className="mt-3 text-xs text-stone-400 dark:text-stone-500">
            Handover can only be confirmed after successful payment. The
            backend will verify payment before accepting this action.
          </p>
        )}
      </div>
    </article>
  );
}

export function ReservationsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("outgoing");

  const myReservations = useMyReservations();
  const incomingReservations = useIncomingReservations();
  const reservationAction = useReservationAction();
  const payments = useMyPayments();
  const checkout = useCreatePaymentCheckout();

  const reservations =
    activeTab === "outgoing"
      ? myReservations.data ?? []
      : incomingReservations.data ?? [];

  const isLoading =
    activeTab === "outgoing"
      ? myReservations.isLoading
      : incomingReservations.isLoading;

  const error =
    activeTab === "outgoing"
      ? myReservations.isError
      : incomingReservations.isError;

  function handleAction(id: string, action: ReservationAction) {
    const messages: Record<ReservationAction, string> = {
      approve: "Reservation approved.",
      reject: "Reservation request rejected.",
      cancel: "Reservation cancelled.",
      handover: "Handover confirmed.",
      "confirm-receipt": "Receipt confirmed.",
      "initiate-return": "Return initiated.",
      "confirm-return": "Return confirmed. Reservation completed.",
    };

    reservationAction.mutate(
      { id, action },
      {
        onSuccess: () => toast.success(messages[action]),
        onError: () =>
          toast.error(
            "Action could not be completed. Check the reservation requirements and try again.",
          ),
      },
    );
  }

  function handlePay(reservationId: string) {
    checkout.mutate(reservationId, {
      onSuccess: (result) => {
        sessionStorage.setItem(
          "campus_commons_payment_reference",
          result.reference,
        );
        window.location.assign(result.checkoutUrl);
      },
      onError: () => {
        toast.error("Could not start checkout. Please try again.");
      },
    });
  }

  const pendingCount = reservations.filter(
    (reservation) => reservation.status === "PENDING",
  ).length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 pb-10 sm:space-y-7">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#E16B4A]">
          Resource management
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#252D39] dark:text-[#F8F7F3] sm:text-4xl">
          Reservations
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500 dark:text-stone-400 sm:text-base">
          Track your requests, manage incoming bookings and coordinate
          resource handovers and returns.
        </p>
      </div>

      <div className="hidden gap-4 sm:grid-cols-3 lg:grid">
        <div className="rounded-2xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-[#252D39] p-5">
          <p className="text-sm text-stone-500 dark:text-stone-400">My requests</p>
          <p className="mt-2 text-3xl font-bold text-[#252D39] dark:text-[#F8F7F3]">
            {myReservations.data?.length ?? "-"}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-[#252D39] p-5">
          <p className="text-sm text-stone-500 dark:text-stone-400">Incoming requests</p>
          <p className="mt-2 text-3xl font-bold text-[#252D39] dark:text-[#F8F7F3]">
            {incomingReservations.data?.length ?? "-"}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white dark:border-stone-700 dark:bg-[#252D39] p-5">
          <p className="text-sm text-stone-500 dark:text-stone-400">Pending in this view</p>
          <p className="mt-2 text-3xl font-bold text-[#E16B4A]">
            {isLoading ? "-" : pendingCount}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:hidden">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-[#252D39]">
          <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">My requests</p>
          <p className="mt-2 text-2xl font-bold text-[#252D39] dark:text-[#F8F7F3]">
            {myReservations.data?.length ?? "-"}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-[#252D39]">
          <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Incoming</p>
          <p className="mt-2 text-2xl font-bold text-[#252D39] dark:text-[#F8F7F3]">
            {incomingReservations.data?.length ?? "-"}
          </p>
        </div>
        <div className="col-span-2 flex items-center justify-between rounded-2xl border border-[#E16B4A]/20 bg-[#E16B4A]/5 p-4 dark:bg-[#E16B4A]/10">
          <div>
            <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Pending in this view</p>
            <p className="mt-1 text-sm font-semibold text-[#252D39] dark:text-[#F8F7F3]">
              Requests waiting for a response
            </p>
          </div>
          <span className="text-2xl font-bold text-[#E16B4A]">
            {isLoading ? "-" : pendingCount}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-stone-200 bg-[#EDEAE2] p-1.5 dark:border-[#414A55] dark:bg-[#343D49]">
  <button
    type="button"
    onClick={() => setActiveTab("outgoing")}
    className={`flex min-h-11 items-center justify-center rounded-lg border px-2 py-3 text-center text-xs font-semibold transition sm:px-4 sm:text-sm ${
      activeTab === "outgoing"
        ? "border-[#E16B4A] bg-[#E16B4A] text-white shadow-sm"
        : "border-transparent text-stone-600 hover:bg-white/70 dark:text-stone-200 dark:hover:bg-[#414A55]"
    }`}
  >
    My reservations
  </button>
  <button
    type="button"
    onClick={() => setActiveTab("incoming")}
    className={`flex min-h-11 items-center justify-center rounded-lg border px-2 py-3 text-center text-xs font-semibold transition sm:px-4 sm:text-sm ${
      activeTab === "incoming"
        ? "border-[#E16B4A] bg-[#E16B4A] text-white shadow-sm"
        : "border-transparent text-stone-600 hover:bg-white/70 dark:text-stone-200 dark:hover:bg-[#414A55]"
    }`}
  >
    Incoming requests
  </button>
</div>{isLoading && (
        <div className="flex min-h-52 items-center justify-center gap-3 text-sm text-stone-500 dark:text-stone-400">
          <LoaderCircle className="animate-spin" size={20} />
          Loading reservations...
        </div>
      )}

      {error && !isLoading && (
        <div className="rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-[#E6A09A] p-6 text-center">
          <p className="font-semibold text-red-800 dark:text-red-300">
            Could not load reservations
          </p>
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">
            Check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() =>
              activeTab === "outgoing"
                ? myReservations.refetch()
                : incomingReservations.refetch()
            }
            className="mt-4 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-red-700 dark:bg-[#252D39] dark:text-red-300 dark:text-red-300 ring-1 ring-red-900"
          >
            Try again
          </button>
        </div>
      )}

      {!isLoading && !error && reservations.length === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 dark:border-stone-600 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8F7F3] dark:bg-[#343D49] text-stone-500 dark:text-stone-400">
            {activeTab === "outgoing" ? (
              <CalendarDays size={25} />
            ) : (
              <Package size={25} />
            )}
          </div>
          <h3 className="mt-4 text-lg font-bold text-[#252D39] dark:text-[#F8F7F3]">
            {activeTab === "outgoing"
              ? "No reservations yet"
              : "No incoming requests"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-500 dark:text-stone-400">
            {activeTab === "outgoing"
              ? "When you request a resource, your reservation will appear here."
              : "Requests made for your listed resources will appear here."}
          </p>
        </div>
      )}

      {!isLoading && !error && reservations.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E16B4A]">
                {activeTab === "outgoing" ? "Your activity" : "Resource activity"}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-[#252D39] dark:text-[#F8F7F3] sm:text-2xl">
                {activeTab === "outgoing" ? "Your reservations." : "Incoming requests."}
              </h2>
              <p className="mt-1 text-xs font-medium text-stone-500 dark:text-stone-400">
                {reservations.length} {reservations.length === 1 ? "reservation" : "reservations"} in this section
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {reservations.map((reservation) => (
              <ReservationCard
                key={reservation.id}
                reservation={reservation}
                incoming={activeTab === "incoming"}
                onAction={handleAction}
                isPending={reservationAction.isPending}
                paymentStatus={payments.data?.find((payment) => payment.reservationId === reservation.id)?.status}
                onPay={handlePay}
                isPaying={checkout.isPending && checkout.variables === reservation.id}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}


