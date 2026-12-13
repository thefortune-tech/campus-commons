import { api } from "../../../lib/api";

export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED";

export interface PaymentRecord {
  id: string;
  amountKobo: number;
  currency: string;
  status: PaymentStatus;
  providerStatus: string | null;
  provider: string;
  providerRef: string;
  reservationId: string;
  createdAt: string;
  updatedAt: string;
  verifiedAt: string | null;
  reservation: {
    id: string;
    resource: {
      id: string;
      title: string;
      location: string;
    };
  };
}

export interface CheckoutResponse {
  message: string;
  paymentId: string;
  reference: string;
  amountKobo: number;
  amountNaira: number;
  currency: "NGN";
  checkoutUrl: string;
}

export type VerifyPaymentResponse =
  | PaymentRecord
  | {
      message?: string;
      status?: PaymentStatus;
      payment?: PaymentRecord;
    };

export async function createPaymentCheckout(
  reservationId: string,
): Promise<CheckoutResponse> {
  const response = await api.post<CheckoutResponse>(
    `/payments/reservations/${reservationId}/checkout`,
  );

  return response.data;
}

export async function verifyPayment(
  reference: string,
): Promise<VerifyPaymentResponse> {
  const response = await api.post<VerifyPaymentResponse>(
    `/payments/${encodeURIComponent(reference)}/verify`,
  );

  return response.data;
}

export async function getMyPayments(): Promise<PaymentRecord[]> {
  const response = await api.get<PaymentRecord[]>("/payments/my-payments");

  return response.data;
}
