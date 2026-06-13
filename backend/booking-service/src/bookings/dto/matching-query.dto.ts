import { IsUUID, IsNotEmpty, IsNumber, IsOptional, IsDateString } from 'class-validator';

export class MatchingQueryDto {
  @IsUUID()
  @IsNotEmpty()
  subcategoryId: string;

  @IsNumber()
  @IsNotEmpty()
  latitude: number;

  @IsNumber()
  @IsNotEmpty()
  longitude: number;

  @IsDateString()
  @IsOptional()
  scheduledDate?: string;

  @IsNumber()
  @IsOptional()
  maxDistance?: number;
}
