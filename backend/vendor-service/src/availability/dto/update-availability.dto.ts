import { IsArray, IsBoolean, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class AvailabilityItem {
  day!: number;
  slots!: string[];
}

export class UpdateAvailabilityDto {
  @IsArray()
  availability!: AvailabilityItem[];

  @IsOptional()
  @IsBoolean()
  vacationMode?: boolean;
}
