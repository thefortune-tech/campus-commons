import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  CreditCard,
  LoaderCircle,
  ReceiptText,
} from "lucide-react";

import { useMyPayments } from "../features/payments/hooks/use-payments";
import type { PaymentStatus } from "../features/payments/api/payment.api";

const statusStyles: Record<PaymentStatus, string> = {
  SUCCESS:
    "bg-emerald-100 text-emerald-800 dark:bg-[#A8C5A0] dark:text-[#252D39]",
  PENDING:
    "bg-amber-100 text-amber-800 dark:bg-[#E8C98B] dark:text-[#252D39]",
  FAILED:
    "bg-red-100 text-red-800 dark:bg-[#E6A09A] dark:text-[#252D39]",
};

const statusLabels: Record<PaymentStatus, string> = {
  SUCCESS: "Successful",
  PENDING: "Pending",
  FAILED: "Failed",
};

function formatAmount(amountKobo: number, currency: string) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amountKobo / 100);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function PaymentsPage() {
  const payments = useMyPayments();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7 pb-10">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#E16B4A]">
          Transactions
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#252D39] dark:text-[#F8F7F3] sm:text-4xl">
          Payment history
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500 dark:text-stone-400 sm:text-base">
          Review payments you've made for approved resource reservations.
        </p>
      </div>

      {(payments.data?.length ?? 0) > 0 && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-[#414A55] dark:bg-[#252D39]">
            <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Total transactions</p>
            <p className="mt-2 text-2xl font-bold text-[#252D39] dark:text-[#F8F7F3]">
              {payments.data?.length ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-4 dark:border-[#414A55] dark:bg-[#252D39]">
            <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Successful</p>
            <p className="mt-2 text-2xl font-bold text-emerald-600 dark:text-[#A8C5A0]">
              {payments.data?.filter((payment) => payment.status === "SUCCESS").length ?? 0}
            </p>
          </div>
          <div className="col-span-2 rounded-2xl border border-stone-200 bg-white p-4 dark:border-[#414A55] dark:bg-[#252D39] sm:col-span-1">
            <p className="text-xs font-semibold text-stone-500 dark:text-stone-400">Pending</p>
            <p className="mt-2 text-2xl font-bold text-amber-600 dark:text-[#E8C98B]">
              {payments.data?.filter((payment) => payment.status === "PENDING").length ?? 0}
            </p>
          </div>
        </section>
      )}
      {payments.isLoading && (
        <div className="flex min-h-52 items-center justify-center gap-3 text-sm text-stone-500 dark:text-stone-400">
          <LoaderCircle className="animate-spin" size={20} />
          Loading payment history...
        </div>
      )}

      {payments.isError && !payments.isLoading && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900 dark:bg-[#343D49]">
          <AlertCircle className="mx-auto text-red-600 dark:text-red-300" size={28} />
          <p className="mt-3 font-semibold text-[#252D39] dark:text-[#F8F7F3]">
            Could not load payment history
          </p>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => payments.refetch()}
            className="mt-4 rounded-xl bg-[#252D39] px-4 py-2 text-sm font-semibold text-white hover:bg-[#394453]"
          >
            Try again
          </button>
        </div>
      )}

      {!payments.isLoading &&
        !payments.isError &&
        (payments.data?.length ?? 0) === 0 && (
          <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center dark:border-stone-700 dark:bg-[#252D39]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F8F7F3] text-stone-500 dark:bg-[#343D49] dark:text-stone-300">
              <ReceiptText size={25} />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#252D39] dark:text-[#F8F7F3]">
              No payments yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-500 dark:text-stone-400">
              Payments for your approved reservations will appear here.
            </p>
          </div>
        )}

      <section className="space-y-4">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E16B4A]">
            Your activity
          </p>
          <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-[#252D39] dark:text-[#F8F7F3] sm:text-2xl">
            Recent transactions.
          </h2>
          <p className="mt-1 text-xs font-medium text-stone-500 dark:text-stone-400">
            A record of payments made for your reservations.
          </p>
        </div>      {(payments.data?.length ?? 0) > 0 && (
        <div className="space-y-3">
          {payments.data?.map((payment) => {
            const StatusIcon =
              payment.status === "SUCCESS"
                ? CheckCircle2
                : payment.status === "FAILED"
                  ? AlertCircle
                  : Clock3;

            return (
              <article
                key={payment.id}
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:shadow-md dark:border-[#414A55] dark:bg-[#343D49] sm:p-6"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F8F7F3] text-[#E16B4A] dark:bg-[#252D39]">
                      <CreditCard size={20} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate font-bold text-[#252D39] dark:text-[#F8F7F3]">
                        {payment.reservation?.resource?.title ?? "Resource reservation"}
                      </h2>
                      <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                        Reference: {payment.providerRef}
                      </p>
                      <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                        {formatDate(payment.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                    <p className="text-lg font-bold tabular-nums text-[#252D39] dark:text-[#F8F7F3]">
                      {formatAmount(payment.amountKobo, payment.currency)}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[payment.status]}`}
                    >
                      <StatusIcon size={14} />
                      {statusLabels[payment.status]}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </section>
    </div>
  );
}

