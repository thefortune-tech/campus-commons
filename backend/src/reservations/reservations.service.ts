import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateReservationDto } from "./dto/create-reservation.dto.js";
import { ReservationStatus, PaymentStatus } from "../generated/prisma/client.js";

import { NotificationType } from "../generated/prisma/client.js";
import { NotificationsService } from "../notifications/notifications.service.js";

@Injectable()
export class ReservationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private async notifySafely(
    userId: string,
    type: NotificationType,
    title: string,
    message: string,
    reservationId: string,
  ) {
    try {
      await this.notifications.create(userId, type, title, message, reservationId);
    } catch (error) {
      console.error("Failed to create reservation notification:", error);
    }
  }

  private async checkDateConflict(
    resourceId: string,
    startAt: Date,
    endAt: Date,
    excludeReservationId?: string,
  ) {
    const conflict = await this.prisma.reservation.findFirst({
      where: {
        resourceId,
        status: {
          in: [ReservationStatus.PENDING, ReservationStatus.APPROVED],
        },
        startAt: { lt: endAt },
        endAt: { gt: startAt },
        ...(excludeReservationId
          ? { id: { not: excludeReservationId } }
          : {}),
      },
    });

    return Boolean(conflict);
  }

  async create(requesterId: string, resourceId: string, dto: CreateReservationDto) {
    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);

    if (
      Number.isNaN(startAt.getTime()) ||
      Number.isNaN(endAt.getTime()) ||
      startAt <= new Date() ||
      endAt <= startAt
    ) {
      throw new BadRequestException("Please provide a valid future reservation period.");
    }

    const resource = await this.prisma.resource.findUnique({
      where: { id: resourceId },
    });

    if (!resource || resource.status !== "ACTIVE") {
      throw new NotFoundException("Resource not found or unavailable.");
    }

    if (resource.ownerId === requesterId) {
      throw new BadRequestException("You cannot reserve your own resource.");
    }

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Resource" WHERE "id" = ${resourceId} FOR UPDATE`;

      const conflict = await tx.reservation.findFirst({
        where: {
          resourceId,
          status: { in: [ReservationStatus.PENDING, ReservationStatus.APPROVED] },
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
      });
      if (conflict) {
        throw new BadRequestException(
          "This resource already has a reservation during the selected period.",
        );
      }

      return tx.reservation.create({
        data: { requesterId, resourceId, startAt, endAt },
        include: {
          resource: {
            select: {
              id: true,
              title: true,
              location: true,
              pricePerDayKobo: true,
            },
          },
        },
      });
    }, { isolationLevel: 'Serializable' });

    await this.notifySafely(
      resource.ownerId,
      NotificationType.RESERVATION_REQUEST,
      "New reservation request",
      `Someone requested to reserve ${resource.title}.`,
      created.id,
    );

    return created;
  }

  async getMyRequests(userId: string) {
    return this.prisma.reservation.findMany({
      where: { requesterId: userId },
      take: 50,
      include: {
        resource: {
          select: {
            id: true,
            title: true,
            location: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getRequestsForMyResources(ownerId: string) {
    return this.prisma.reservation.findMany({
      where: {
        resource: { ownerId },
      },
      take: 50,
      include: {
        requester: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        resource: {
          select: {
            id: true,
            title: true,
            location: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async getOne(userId: string, reservationId: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        requester: {
          select: { id: true, fullName: true, email: true },
        },
        resource: true,
      },
    });

    if (!reservation) {
      throw new NotFoundException("Reservation not found.");
    }

    if (
      reservation.requesterId !== userId &&
      reservation.resource.ownerId !== userId
    ) {
      throw new ForbiddenException("You cannot view this reservation.");
    }

    return reservation;
  }

  async approve(ownerId: string, reservationId: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id: reservationId },
      include: { resource: true },
    });

    if (!reservation) {
      throw new NotFoundException("Reservation not found.");
    }

    if (reservation.resource.ownerId !== ownerId) {
      throw new ForbiddenException("Only the resource owner can approve this request.");
    }

    if (reservation.status !== ReservationStatus.PENDING) {
      throw new BadRequestException("Only pending reservations can be approved.");
    }

    const conflict = await this.checkDateConflict(
      reservation.resourceId,
      reservation.startAt,
      reservation.endAt,
      reservation.id,
    );

    if (conflict) {
      throw new BadRequestException(
        "Another reservation already occupies this period.",
      );
    }

    const updated = await this.prisma.reservation.update({
      where: { id: reservationId },
      data: { status: ReservationStatus.APPROVED },
    });

    await this.notifySafely(
      reservation.requesterId,
      NotificationType.RESERVATION_APPROVED,
      "Reservation approved",
      `Your request for ${reservation.resource.title} has been approved. You can now proceed with payment.`,
      reservation.id,
    );

    return updated;
  }

  async reject(ownerId: string, reservationId: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id: reservationId },
      include: { resource: true },
    });

    if (!reservation) {
      throw new NotFoundException("Reservation not found.");
    }

    if (reservation.resource.ownerId !== ownerId) {
      throw new ForbiddenException("Only the resource owner can reject this request.");
    }

    if (reservation.status !== ReservationStatus.PENDING) {
      throw new BadRequestException("Only pending reservations can be rejected.");
    }

    const updated = await this.prisma.reservation.update({
      where: { id: reservationId },
      data: { status: ReservationStatus.REJECTED },
    });

    await this.notifySafely(
      reservation.requesterId,
      NotificationType.RESERVATION_REJECTED,
      "Reservation rejected",
      `Your request for ${reservation.resource.title} was rejected.`,
      reservation.id,
    );

    return updated;
  }

  async cancel(userId: string, reservationId: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id: reservationId },
    });

    if (!reservation) {
      throw new NotFoundException("Reservation not found.");
    }

    if (reservation.requesterId !== userId) {
      throw new ForbiddenException("Only the requester can cancel this reservation.");
    }

    if (
      reservation.status !== ReservationStatus.PENDING &&
      reservation.status !== ReservationStatus.APPROVED
    ) {
      throw new BadRequestException("This reservation cannot be cancelled.");
    }

    return this.prisma.reservation.update({
      where: { id: reservationId },
      data: { status: ReservationStatus.CANCELLED },
    });
  }


  private async getHandoverReservation(reservationId: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        resource: true,
        payments: { select: { status: true } },
      },
    });

    if (!reservation) {
      throw new NotFoundException("Reservation not found.");
    }

    return reservation;
  }

  async confirmHandover(ownerId: string, reservationId: string) {
    const reservation = await this.getHandoverReservation(reservationId);

    if (reservation.resource.ownerId !== ownerId) {
      throw new ForbiddenException("Only the resource owner can confirm handover.");
    }

    if (reservation.status !== ReservationStatus.APPROVED) {
      throw new BadRequestException("Only approved reservations can be handed over.");
    }

    if (!reservation.payments.some(p => p.status === PaymentStatus.SUCCESS)) {
      throw new BadRequestException("Successful payment is required before handover.");
    }

    if (reservation.handedOverAt) {
      throw new BadRequestException("Handover has already been confirmed.");
    }

    const updated = await this.prisma.reservation.update({
      where: { id: reservationId },
      data: { handedOverAt: new Date() },
    });

    await this.notifySafely(
      reservation.requesterId,
      NotificationType.HANDOVER_CONFIRMED,
      "Resource handed over",
      `The owner has confirmed handover of ${reservation.resource.title}.`,
      reservation.id,
    );

    return updated;
  }

  async confirmReceipt(requesterId: string, reservationId: string) {
    const reservation = await this.getHandoverReservation(reservationId);

    if (reservation.requesterId !== requesterId) {
      throw new ForbiddenException("Only the requester can confirm receipt.");
    }

    if (!reservation.handedOverAt) {
      throw new BadRequestException("The owner must confirm handover first.");
    }

    if (reservation.receivedAt) {
      throw new BadRequestException("Receipt has already been confirmed.");
    }

    const updated = await this.prisma.reservation.update({
      where: { id: reservationId },
      data: { receivedAt: new Date() },
    });

    await this.notifySafely(
      reservation.resource.ownerId,
      NotificationType.RECEIPT_CONFIRMED,
      "Receipt confirmed",
      `The requester confirmed receipt of ${reservation.resource.title}.`,
      reservation.id,
    );

    return updated;
  }

  async initiateReturn(requesterId: string, reservationId: string) {
    const reservation = await this.getHandoverReservation(reservationId);

    if (reservation.requesterId !== requesterId) {
      throw new ForbiddenException("Only the requester can initiate a return.");
    }

    if (!reservation.receivedAt) {
      throw new BadRequestException("Confirm receipt before initiating a return.");
    }

    if (reservation.returnInitiatedAt) {
      throw new BadRequestException("Return has already been initiated.");
    }

    const updated = await this.prisma.reservation.update({
      where: { id: reservationId },
      data: { returnInitiatedAt: new Date() },
    });

    await this.notifySafely(
      reservation.resource.ownerId,
      NotificationType.RETURN_INITIATED,
      "Return initiated",
      `The requester has initiated the return of ${reservation.resource.title}.`,
      reservation.id,
    );

    return updated;
  }

  async confirmReturn(ownerId: string, reservationId: string) {
    const reservation = await this.getHandoverReservation(reservationId);

    if (reservation.resource.ownerId !== ownerId) {
      throw new ForbiddenException("Only the resource owner can confirm return.");
    }

    if (!reservation.returnInitiatedAt) {
      throw new BadRequestException("The requester must initiate the return first.");
    }

    if (reservation.status !== ReservationStatus.APPROVED) {
      throw new BadRequestException("This reservation cannot be completed.");
    }

    if (reservation.returnConfirmedAt) {
      throw new BadRequestException("Return has already been confirmed.");
    }

    const updated = await this.prisma.reservation.update({
      where: { id: reservationId },
      data: {
        returnConfirmedAt: new Date(),
        status: ReservationStatus.COMPLETED,
      },
    });

    await this.notifySafely(
      reservation.requesterId,
      NotificationType.RETURN_CONFIRMED,
      "Return confirmed",
      `The owner confirmed the return of ${reservation.resource.title}.`,
      reservation.id,
    );

    await this.notifySafely(
      reservation.requesterId,
      NotificationType.RESERVATION_COMPLETED,
      "Reservation completed",
      `Your reservation for ${reservation.resource.title} is now complete.`,
      reservation.id,
    );

    return updated;
  }
  async complete(ownerId: string, reservationId: string) {
    throw new BadRequestException(
      "Use the handover and return confirmation workflow to complete a reservation.",
    );
  }
}



