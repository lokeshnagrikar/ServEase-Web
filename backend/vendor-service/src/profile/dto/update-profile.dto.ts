import { IsString, IsOptional, IsNumber, IsBoolean, Min } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  businessName?: string;

  @IsOptional()
  @IsString()
  bio?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  experienceYears?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  hourlyRate?: number;

  @IsOptional()
  @IsString()
  profileImage?: string;

  @IsOptional()
  @IsBoolean()
  onlineStatus?: boolean;

  @IsOptional()
  @IsBoolean()
  vacationMode?: boolean;
}
