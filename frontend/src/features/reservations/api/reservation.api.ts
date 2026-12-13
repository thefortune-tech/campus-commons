import { api } from "../../../lib/api";

export interface CreateReservationPayload {
  startAt: string;
  endAt: string;
}

export type ReservationStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CANCELLED"
  | "COMPLETED";

export interface ReservationResource {
  id: string;
  title: string;
  location: string;
}

export interface ReservationUser {
  id: string;
  fullName: string;
  email: string;
}

export interface ReservationRecord {
  id: string;
  startAt: string;
  endAt: string;
  status: ReservationStatus;
  createdAt: string;
  resource: ReservationResource;
  requester?: ReservationUser;
  handedOverAt?: string | null;
  receivedAt?: string | null;
  returnInitiatedAt?: string | null;
  returnConfirmedAt?: string | null;
}

export type ReservationAction =
  | "approve"
  | "reject"
  | "cancel"
  | "handover"
  | "confirm-receipt"
  | "initiate-return"
  | "confirm-return";

export async function createReservation(
  resourceId: string,
  payload: CreateReservationPayload,
) {
  const response = await api.post(
    `/reservations/${resourceId}`,
    payload,
  );

  return response.data;
}

export async function getMyReservations() {
  const response = await api.get<ReservationRecord[]>(
    "/reservations/my-requests",
  );

  return response.data;
}

export async function getIncomingReservations() {
  const response = await api.get<ReservationRecord[]>(
    "/reservations/for-my-resources",
  );

  return response.data;
}

export async function performReservationAction({
  id,
  action,
}: {
  id: string;
  action: ReservationAction;
}) {
  const response = await api.patch(
    `/reservations/${id}/${action}`,
  );

  return response.data;
}
