import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class LoginDto {
  @IsString()
  @Matches(/^\+[1-9]\d{1,14}$/, { message: 'Phone must be in valid E.164 format (e.g. +919876543210)' })
  phone!: string;

  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  password!: string;
}
