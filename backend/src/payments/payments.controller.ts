import {
  Body,
  Controller,
  Get,
  Headers,
  Ip,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PaymentsService } from './payments.service.js';

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    email: string;
    fullName: string;
    role: string;
  };
};

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('reservations/:reservationId/checkout')
  initiate(
    @Req() req: AuthenticatedRequest,
    @Param('reservationId') reservationId: string,
  ) {
    return this.paymentsService.initiate(
      req.user.userId,
      reservationId,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post(':reference/verify')
  verify(
    @Req() req: AuthenticatedRequest,
    @Param('reference') reference: string,
  ) {
    return this.paymentsService.verify(req.user.userId, reference);
  }

  @UseGuards(JwtAuthGuard)
  @Get('my-payments')
  getMyPayments(@Req() req: AuthenticatedRequest) {
    return this.paymentsService.getMyPayments(req.user.userId);
  }

  // Public endpoint: Novac calls this server-to-server.
  @Post('webhook')
  webhook(
    @Body() payload: {
      data?: { transactionReference?: string };
      transactionReference?: string;
    },
    @Ip() sourceIp: string,
  ) {
    return this.paymentsService.handleWebhook(payload, sourceIp);
  }
}
