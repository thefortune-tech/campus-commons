import {
  Controller,
  Get,
  Patch,
  Param,
  Req,
  UseGuards,
} from "@nestjs/common";
import type { Request } from "express";
import { NotificationsService } from "./notifications.service.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";

type AuthenticatedRequest = Request & {
  user: { userId: string };
};

@Controller("notifications")
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  getMyNotifications(@Req() req: AuthenticatedRequest) {
    return this.notificationsService.getMyNotifications(req.user.userId);
  }

  @Get("unread-count")
  getUnreadCount(@Req() req: AuthenticatedRequest) {
    return this.notificationsService.getUnreadCount(req.user.userId);
  }

  @Patch("read-all")
  markAllAsRead(@Req() req: AuthenticatedRequest) {
    return this.notificationsService.markAllAsRead(req.user.userId);
  }

  @Patch(":id/read")
  markAsRead(
    @Param("id") id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.notificationsService.markAsRead(req.user.userId, id);
  }
}
