import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Patch,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { ReservationsService } from "./reservations.service.js";
import { CreateReservationDto } from "./dto/create-reservation.dto.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";

type AuthenticatedRequest = Request & {
  user: {
    userId: string;
    email: string;
    fullName: string;
    role: string;
  };
};

@Controller("reservations")
@UseGuards(JwtAuthGuard)
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post(":resourceId")
  create(
    @Param("resourceId") resourceId: string,
    @Body() dto: CreateReservationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.reservationsService.create(req.user.userId, resourceId, dto);
  }

  @Get("my-requests")
  getMyRequests(@Req() req: AuthenticatedRequest) {
    return this.reservationsService.getMyRequests(req.user.userId);
  }

  @Get("for-my-resources")
  getRequestsForMyResources(@Req() req: AuthenticatedRequest) {
    return this.reservationsService.getRequestsForMyResources(req.user.userId);
  }

  @Get(":id")
  getOne(@Param("id") id: string, @Req() req: AuthenticatedRequest) {
    return this.reservationsService.getOne(req.user.userId, id);
  }

  @Patch(":id/approve")
  approve(@Param("id") id: string, @Req() req: AuthenticatedRequest) {
    return this.reservationsService.approve(req.user.userId, id);
  }

  @Patch(":id/reject")
  reject(@Param("id") id: string, @Req() req: AuthenticatedRequest) {
    return this.reservationsService.reject(req.user.userId, id);
  }

  @Patch(":id/cancel")
  cancel(@Param("id") id: string, @Req() req: AuthenticatedRequest) {
    return this.reservationsService.cancel(req.user.userId, id);
  }

  @Patch(":id/handover")
  confirmHandover(@Param("id") id: string, @Req() req: AuthenticatedRequest) {
    return this.reservationsService.confirmHandover(req.user.userId, id);
  }

  @Patch(":id/confirm-receipt")
  confirmReceipt(@Param("id") id: string, @Req() req: AuthenticatedRequest) {
    return this.reservationsService.confirmReceipt(req.user.userId, id);
  }

  @Patch(":id/initiate-return")
  initiateReturn(@Param("id") id: string, @Req() req: AuthenticatedRequest) {
    return this.reservationsService.initiateReturn(req.user.userId, id);
  }

  @Patch(":id/confirm-return")
  confirmReturn(@Param("id") id: string, @Req() req: AuthenticatedRequest) {
    return this.reservationsService.confirmReturn(req.user.userId, id);
  }
}
