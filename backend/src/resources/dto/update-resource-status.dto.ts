import { IsIn } from 'class-validator';

export class UpdateResourceStatusDto {
  @IsIn(['ACTIVE', 'INACTIVE', 'UNAVAILABLE'])
  status!: 'ACTIVE' | 'INACTIVE' | 'UNAVAILABLE';
}
