import { api } from "../../../lib/api";

export type NotificationType =
  | "RESERVATION_REQUEST"
  | "RESERVATION_APPROVED"
  | "RESERVATION_REJECTED"
  | "PAYMENT_SUCCESS"
  | "PAYMENT_FAILED"
  | "HANDOVER_CONFIRMED"
  | "RECEIPT_CONFIRMED"
  | "RETURN_INITIATED"
  | "RETURN_CONFIRMED"
  | "RESERVATION_COMPLETED";

export interface NotificationRecord {
  id: string;
  userId: string;
  reservationId: string | null;
  type: NotificationType;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export interface UnreadCountResponse {
  unreadCount: number;
}

export interface MarkAllReadResponse {
  message: string;
  updatedCount: number;
}

export async function getMyNotifications(): Promise<NotificationRecord[]> {
  const response = await api.get<NotificationRecord[]>("/notifications");
  return response.data;
}

export async function getUnreadNotificationCount(): Promise<number> {
  const response = await api.get<UnreadCountResponse>(
    "/notifications/unread-count",
  );

  return response.data.unreadCount;
}

export async function markNotificationAsRead(
  notificationId: string,
): Promise<NotificationRecord> {
  const response = await api.patch<NotificationRecord>(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
  );

  return response.data;
}

export async function markAllNotificationsAsRead(): Promise<MarkAllReadResponse> {
  const response = await api.patch<MarkAllReadResponse>(
    "/notifications/read-all",
  );

  return response.data;
}
