import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import { useVerifyPayment } from "../features/payments/hooks/use-payments";

export function PaymentCallbackPage() {
  const verification = useVerifyPayment();
  const started = useRef(false);
  const reference = sessionStorage.getItem("campus_commons_payment_reference");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (!reference) return;

    sessionStorage.removeItem("campus_commons_payment_reference");
    verification.mutate(reference);
  }, [reference]);

  const verifiedStatus =
    verification.data && "payment" in verification.data
      ? verification.data.payment?.status ?? verification.data.status
      : verification.data && "status" in verification.data
        ? verification.data.status
        : undefined;

  const isSuccessful =
    verification.isSuccess && verifiedStatus === "SUCCESS";

  const isFailed =
    verification.isError ||
    (verification.isSuccess && verifiedStatus === "FAILED");

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8F7F3] px-5 py-10 dark:bg-[#252D39]">
      <section className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-7 text-center shadow-sm dark:border-[#414A55] dark:bg-[#343D49] sm:p-10">
        {verification.isPending && reference ? (
          <>
            <LoaderCircle className="mx-auto animate-spin text-[#E16B4A]" size={42} />
            <h1 className="mt-5 text-2xl font-bold text-[#252D39] dark:text-[#F8F7F3]">
              Verifying your payment
            </h1>
            <p className="mt-2 text-sm leading-6 text-stone-500 dark:text-stone-400">
              Please wait while Campus Commons confirms your transaction with the payment provider.
            </p>
          </>
        ) : isSuccessful ? (
          <>
            <CheckCircle2 className="mx-auto text-emerald-600 dark:text-[#A8C5A0]" size={46} />
            <h1 className="mt-5 text-2xl font-bold text-[#252D39] dark:text-[#F8F7F3]">
              Payment successful
            </h1>
            <p className="mt-2 text-sm leading-6 text-stone-500 dark:text-stone-400">
              Your payment has been verified. You can return to your reservations.
            </p>
          </>
        ) : isFailed ? (
          <>
            <AlertCircle className="mx-auto text-red-600 dark:text-[#E6A09A]" size={46} />
            <h1 className="mt-5 text-2xl font-bold text-[#252D39] dark:text-[#F8F7F3]">
              Payment not confirmed
            </h1>
            <p className="mt-2 text-sm leading-6 text-stone-500 dark:text-stone-400">
              The transaction could not be confirmed as successful. Check your payment history before trying again.
            </p>
          </>
        ) : (
          <>
            <AlertCircle className="mx-auto text-amber-600 dark:text-[#E8C98B]" size={46} />
            <h1 className="mt-5 text-2xl font-bold text-[#252D39] dark:text-[#F8F7F3]">
              Payment reference not found
            </h1>
            <p className="mt-2 text-sm leading-6 text-stone-500 dark:text-stone-400">
              We could not find the payment reference for verification. Open your payment history to check the transaction status.
            </p>
          </>
        )}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            to="/payments"
            className="rounded-xl bg-[#E16B4A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#cc5c3d]"
          >
            View payment history
          </Link>
          <Link
            to="/reservations"
            className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-semibold text-[#252D39] transition hover:bg-[#F8F7F3] dark:border-stone-600 dark:text-[#F8F7F3] dark:hover:bg-[#414A55]"
          >
            My reservations
          </Link>
        </div>
      </section>
    </main>
  );
}
