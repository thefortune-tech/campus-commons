import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'node:crypto';
import { NotificationType, PaymentStatus } from '../generated/prisma/client.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NovacService } from './novac.service.js';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly novac: NovacService,
    private readonly config: ConfigService,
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
      console.error("Failed to create payment notification:", error);
    }
  }

  private mapStatus(status: string): PaymentStatus {
    switch (status.toLowerCase()) {
      case 'successful':
      case 'success':
        return PaymentStatus.SUCCESS;

      case 'failed':
        return PaymentStatus.FAILED;

      case 'reversed':
        return PaymentStatus.REVERSED;

      case 'abandoned':
        return PaymentStatus.ABANDONED;

      case 'refunded':
        return PaymentStatus.REFUNDED;

      default:
        return PaymentStatus.PENDING;
    }
  }

  private async getVerifiedPayment(reference: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { providerRef: reference },
      include: {
        reservation: {
          include: {
            resource: true,
            requester: true,
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment record not found.');
    }

    return payment;
  }

  async initiate(userId: string, reservationId: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        resource: true,
        requester: true,
      },
    });

    if (!reservation) {
      throw new NotFoundException('Reservation not found.');
    }

    if (reservation.requesterId !== userId) {
      throw new ForbiddenException(
        'Only the requester can pay for this reservation.',
      );
    }

    if (reservation.status !== 'APPROVED') {
      throw new BadRequestException(
        'The reservation must be approved before payment.',
      );
    }

    if (reservation.resource.status !== 'ACTIVE') {
      throw new BadRequestException('This resource is no longer available.');
    }

    // Charge by 24-hour rental periods, rounding partial days up.
    const durationMs =
      reservation.endAt.getTime() - reservation.startAt.getTime();

    const rentalDays = Math.ceil(durationMs / 86_400_000);

    if (rentalDays <= 0) {
      throw new BadRequestException('Invalid reservation duration.');
    }

    const amountKobo = reservation.resource.pricePerDayKobo * rentalDays;

    if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) {
      throw new BadRequestException(
        'This reservation does not have a valid payable amount.',
      );
    }

    // Campus Commons stores money in kobo.
    // Novac checkout currently receives the naira amount.
    const amountNaira = amountKobo / 100;

    const reference = `CC_${randomBytes(16).toString('hex')}`;

    // Lock and create the financial record in one serializable transaction.
    const payment = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Reservation" WHERE "id" = ${reservationId} FOR UPDATE`;
      const existingPayment = await tx.payment.findFirst({
        where: {
          reservationId,
          status: { in: [PaymentStatus.SUCCESS, PaymentStatus.PENDING] },
        },
      });
      if (existingPayment) {
        throw new BadRequestException(
          existingPayment.status === PaymentStatus.SUCCESS
            ? 'This reservation has already been paid for.'
            : 'This reservation already has a payment attempt in progress.',
        );
      }
      return tx.payment.create({
        data: {
          amountKobo,
          currency: 'NGN',
          provider: 'NOVAC',
          providerRef: reference,
          reservationId,
          status: PaymentStatus.PENDING,
          providerStatus: 'INITIATING',
        },
      });
    }, { isolationLevel: 'Serializable' });

    const fullName = reservation.requester.fullName.trim().split(/\s+/);
    const firstName = fullName[0] || 'Campus';
    const lastName = fullName.slice(1).join(' ') || 'User';

    const frontendUrl = (
      this.config.get<string>('FRONTEND_URL') ??
      'http://localhost:5173'
    ).replace(/\/+$/, '');

    try {
      const checkout = await this.novac.initiateCheckout({
        transactionReference: reference,
        amount: amountNaira,
        currency: 'NGN',
        redirectUrl: `${frontendUrl}/payment/callback`,
        checkoutCustomerData: {
          email: reservation.requester.email,
          firstName,
          lastName,
          ...(reservation.requester.phone
            ? { phoneNumber: reservation.requester.phone }
            : {}),
        },
      });

      if (checkout.transactionReference !== reference) {
        throw new BadGatewayException(
          'Novac returned an unexpected transaction reference.',
        );
      }

      return {
        message: 'Checkout initialized.',
        paymentId: payment.id,
        reference,
        amountKobo,
        amountNaira,
        currency: 'NGN',
        checkoutUrl: checkout.paymentRedirectUrl,
      };
    } catch (error) {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.FAILED,
          providerStatus: 'INITIATION_FAILED',
        },
      });

      throw error;
    }
  }

  private async verifyAndUpdate(reference: string) {
    const payment = await this.getVerifiedPayment(reference);

    // A successful payment is final for this reservation.
    if (payment.status === PaymentStatus.SUCCESS) {
      return {
        message: 'Payment already verified.',
        payment,
      };
    }

    const verified = await this.novac.verifyTransaction(reference);

    if (verified.transactionReference !== payment.providerRef) {
      throw new BadRequestException('Transaction reference mismatch.');
    }

    if (verified.currency !== payment.currency) {
      throw new BadRequestException('Payment currency does not match.');
    }

    // Convert Novac's naira amount back to kobo for exact comparison.
    const verifiedAmountKobo = Math.round(verified.amount * 100);

    if (
      !Number.isFinite(verifiedAmountKobo) ||
      verifiedAmountKobo !== payment.amountKobo
    ) {
      throw new BadRequestException('Payment amount does not match.');
    }

    const mappedStatus = this.mapStatus(verified.status);

    const updated = await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: mappedStatus,
        providerStatus: verified.status,
        verifiedAt: new Date(),
      },
    });

    // Notify only when the verified payment status actually changes.
    if (payment.status !== mappedStatus) {
      if (mappedStatus === PaymentStatus.SUCCESS) {
        await this.notifySafely(
          payment.reservation.requesterId,
          NotificationType.PAYMENT_SUCCESS,
          "Payment successful",
          `Your payment for ${payment.reservation.resource.title} was verified successfully.`,
          payment.reservationId,
        );
      } else if (mappedStatus === PaymentStatus.FAILED) {
        await this.notifySafely(
          payment.reservation.requesterId,
          NotificationType.PAYMENT_FAILED,
          "Payment failed",
          `Your payment for ${payment.reservation.resource.title} could not be completed.`,
          payment.reservationId,
        );
      }
    }

    return {
      message: 'Transaction verified with Novac.',
      payment: updated,
    };
  }

  async verify(userId: string, reference: string) {
    const payment = await this.getVerifiedPayment(reference);

    if (payment.reservation.requesterId !== userId) {
      throw new ForbiddenException('You cannot verify this payment.');
    }

    return this.verifyAndUpdate(reference);
  }

  async handleWebhook(
    payload: {
      data?: { transactionReference?: string };
      transactionReference?: string;
    },
    sourceIp?: string,
  ) {
    this.novac.assertWebhookSource(sourceIp);

    const reference =
      payload.data?.transactionReference ??
      payload.transactionReference;

    if (!reference) {
      throw new BadRequestException('Webhook has no transaction reference.');
    }

    const payment = await this.prisma.payment.findUnique({
      where: { providerRef: reference },
    });

    // Unknown references are acknowledged to avoid pointless retry loops.
    if (!payment) {
      return { received: true, ignored: true };
    }

    // Never trust the webhook status alone. Verify directly with Novac.
    return this.verifyAndUpdate(reference);
  }

  async getMyPayments(userId: string) {
    return this.prisma.payment.findMany({
      where: {
        reservation: {
          requesterId: userId,
        },
      },
      take: 50,
      include: {
        reservation: {
          include: {
            resource: {
              select: {
                id: true,
                title: true,
                location: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

