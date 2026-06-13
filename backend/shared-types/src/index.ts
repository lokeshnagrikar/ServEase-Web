import { z } from 'zod';

export enum UserRole {
  CUSTOMER = 'CUSTOMER',
  VENDOR = 'VENDOR',
  ADMIN = 'ADMIN',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
  DELETED = 'DELETED',
}

export interface UserDto {
  id: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: Date;
}

export const RegisterUserSchema = z.object({
  email: z.string().email().max(255).optional(),
  phone: z.string().regex(/^\+[1-9]\d{1,14}$/, 'Must be E.164 phone format'),
  password: z.string().min(8).regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, 'Password is too weak'),
  role: z.nativeEnum(UserRole),
});

export type RegisterUserDto = z.infer<typeof RegisterUserSchema>;
