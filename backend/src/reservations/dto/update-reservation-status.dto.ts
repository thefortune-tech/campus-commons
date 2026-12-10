import { IsEnum } from "class-validator";
import { ReservationStatus } from "../../generated/prisma/client.js";

export class UpdateReservationStatusDto {
  @IsEnum(ReservationStatus)
  status: ReservationStatus;
}

