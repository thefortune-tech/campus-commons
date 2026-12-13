import { useState } from "react";
import { toast } from "sonner";
import {
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  CreditCard,
  LoaderCircle,
  PackageCheck,
  RotateCcw,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import {
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useMyNotifications,
  useUnreadNotificationCount,
} from "../features/notifications/hooks/use-notifications";

import type {
  NotificationRecord,
  NotificationType,
} from "../features/notifications/api/notification.api";

type NotificationFilter = "all" | "unread";

const notificationStyles: Record<
  NotificationType,
  { icon: typeof Bell; color: string; label: string }
> = {
  RESERVATION_REQUEST: {
    icon: CalendarDays,
    color: "bg-amber-100 text-amber-800 dark:bg-[#E8C98B] dark:text-[#252D39]",
    label: "Reservation",
  },
  RESERVATION_APPROVED: {
    icon: Check,
    color: "bg-emerald-100 text-emerald-800 dark:bg-[#A8C5A0] dark:text-[#252D39]",
    label: "Reservation",
  },
  RESERVATION_REJECTED: {
    icon: XCircle,
    color: "bg-red-100 text-red-800 dark:bg-[#E6A09A] dark:text-[#252D39]",
    label: "Reservation",
  },
  PAYMENT_SUCCESS: {
    icon: CreditCard,
    color: "bg-emerald-100 text-emerald-800 dark:bg-[#A8C5A0] dark:text-[#252D39]",
    label: "Payment",
  },
  PAYMENT_FAILED: {
    icon: CreditCard,
    color: "bg-red-100 text-red-800 dark:bg-[#E6A09A] dark:text-[#252D39]",
    label: "Payment",
  },
  HANDOVER_CONFIRMED: {
    icon: PackageCheck,
    color: "bg-orange-100 text-orange-800 dark:bg-[#E8A18D] dark:text-[#252D39]",
    label: "Handover",
  },
  RECEIPT_CONFIRMED: {
    icon: ShieldCheck,
    color: "bg-emerald-100 text-emerald-800 dark:bg-[#A8C5A0] dark:text-[#252D39]",
    label: "Receipt",
  },
  RETURN_INITIATED: {
    icon: RotateCcw,
    color: "bg-amber-100 text-amber-800 dark:bg-[#E8C98B] dark:text-[#252D39]",
    label: "Return",
  },
  RETURN_CONFIRMED: {
    icon: CheckCheck,
    color: "bg-emerald-100 text-emerald-800 dark:bg-[#A8C5A0] dark:text-[#252D39]",
    label: "Return",
  },
  RESERVATION_COMPLETED: {
    icon: CheckCheck,
    color: "bg-stone-200 text-stone-700 dark:bg-[#D6D0C5] dark:text-[#252D39]",
    label: "Reservation",
  },
};

function formatNotificationDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function NotificationCard({
  notification,
  onMarkRead,
  isMarking,
}: {
  notification: NotificationRecord;
  onMarkRead: (id: string) => void;
  isMarking: boolean;
}) {
  const style = notificationStyles[notification.type] ?? {
    icon: Bell,
    color: "bg-stone-200 text-stone-700",
    label: "Update",
  };

  const Icon = style.icon;
  const isUnread = !notification.readAt;

  return (
    <article
      className={`group flex gap-4 rounded-2xl border p-4 transition-colors sm:p-5 ${
        isUnread
          ? "border-brand/30 bg-brand-light/40"
          : "border-border bg-surface"
      }`}
    >
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${style.color}`}
      >
        <Icon size={20} strokeWidth={1.8} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-ink">
            {notification.title}
          </h3>

          {isUnread && (
            <span className="h-2 w-2 rounded-full bg-brand-solid" />
          )}
        </div>

        <p className="mt-1 text-sm leading-6 text-muted">
          {notification.message}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-xs font-medium text-brand">
            {style.label}
          </span>
          <span className="text-xs text-muted">
            {formatNotificationDate(notification.createdAt)}
          </span>
        </div>

        {notification.reservationId && (
          <p className="mt-2 break-all text-[11px] text-muted">
            Reservation reference: {notification.reservationId}
          </p>
        )}
      </div>

      {isUnread && (
        <button
          type="button"
          onClick={() => onMarkRead(notification.id)}
          disabled={isMarking}
          aria-label="Mark notification as read"
          title="Mark as read"
          className="flex h-9 w-9 shrink-0 items-center justify-center self-start rounded-lg border border-border text-muted transition-colors hover:border-brand hover:bg-brand-light hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isMarking ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <Check size={17} />
          )}
        </button>
      )}
    </article>
  );
}

export function NotificationsPage() {
  const [filter, setFilter] = useState<NotificationFilter>("all");

  const {
    data: notifications = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useMyNotifications();

  const { data: unreadCount = 0 } = useUnreadNotificationCount();

  const markRead = useMarkNotificationAsRead();
  const markAllRead = useMarkAllNotificationsAsRead();

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === "unread") {
      return !notification.readAt;
    }

    return true;
  });

  function handleMarkRead(id: string) {
    markRead.mutate(id, {
      onError: () => toast.error("Could not mark notification as read."),
    });
  }

  function handleMarkAllRead() {
    markAllRead.mutate(undefined, {
      onSuccess: (result) => {
        toast.success(
          result.updatedCount > 0
            ? `${result.updatedCount} notification(s) marked as read.`
            : "You're all caught up.",
        );
      },
      onError: () => toast.error("Could not mark notifications as read."),
    });
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            Your updates
          </p>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Notifications
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Stay informed about your reservations, payments and resource
            activity.
          </p>
        </div>

        <button
          type="button"
          onClick={handleMarkAllRead}
          disabled={unreadCount === 0 || markAllRead.isPending}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl bg-brand-solid px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-solid-hover disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
        >
          {markAllRead.isPending ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <CheckCheck size={16} />
          )}
          Mark all as read
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-medium text-muted">Total notifications</p>
          <p className="mt-2 text-2xl font-bold text-ink">
            {notifications.length}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="text-xs font-medium text-muted">Unread</p>
          <p className="mt-2 text-2xl font-bold text-brand">
            {unreadCount}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-b border-border">
        <div className="flex gap-5">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`border-b-2 px-1 pb-3 text-sm font-semibold transition-colors ${
              filter === "all"
                ? "border-brand-solid text-brand"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            All
          </button>

          <button
            type="button"
            onClick={() => setFilter("unread")}
            className={`flex items-center gap-2 border-b-2 px-1 pb-3 text-sm font-semibold transition-colors ${
              filter === "unread"
                ? "border-brand-solid text-brand"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            Unread
            {unreadCount > 0 && (
              <span className="rounded-full bg-brand-light px-2 py-0.5 text-[10px] font-bold text-brand">
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="mb-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-muted transition-colors hover:bg-page hover:text-brand disabled:opacity-50"
        >
          <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface px-6 py-16 text-center">
          <LoaderCircle size={28} className="animate-spin text-brand" />
          <p className="mt-3 text-sm text-muted">
            Loading your notifications...
          </p>
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center">
          <Bell size={28} className="mx-auto text-muted" />
          <h3 className="mt-3 font-semibold text-ink">
            Couldn't load notifications
          </h3>
          <p className="mt-1 text-sm text-muted">
            Something went wrong while retrieving your updates.
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="mt-5 rounded-xl bg-brand-solid px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-solid-hover"
          >
            Try again
          </button>
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-light text-brand">
            <Bell size={25} />
          </div>
          <h3 className="mt-4 font-semibold text-ink">
            {filter === "unread"
              ? "You're all caught up"
              : "No notifications yet"}
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
            {filter === "unread"
              ? "You don't have any unread notifications at the moment."
              : "Updates about your reservations and payments will appear here."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notification) => (
            <NotificationCard
              key={notification.id}
              notification={notification}
              onMarkRead={handleMarkRead}
              isMarking={markRead.isPending}
            />
          ))}
        </div>
      )}
    </section>
  );
}



