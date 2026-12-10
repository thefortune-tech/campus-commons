import { IsDateString } from "class-validator";

export class CreateReservationDto {
  @IsDateString()
  startAt: string;

  @IsDateString()
  endAt: string;
}
