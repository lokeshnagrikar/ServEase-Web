import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { UserRole, UserStatus } from '@prisma/client-auth';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;
  let jwt: JwtService;

  const mockPrismaService = {
    user: {
      findFirst: jest.fn(),
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockJwtService = {
    signAsync: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);
    jwt = module.get<JwtService>(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('should throw ConflictException if user already exists', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue({ id: 'existing-id' });

      await expect(
        service.register({
          phone: '+919876543210',
          password: 'Password123!',
          role: UserRole.CUSTOMER,
        }),
      ).rejects.toThrow(ConflictException);
    });

    it('should create a new user successfully', async () => {
      mockPrismaService.user.findFirst.mockResolvedValue(null);
      mockPrismaService.user.create.mockResolvedValue({ id: 'new-id' });

      const result = await service.register({
        phone: '+919876543210',
        password: 'Password123!',
        role: UserRole.CUSTOMER,
      });

      expect(result).toEqual({
        userId: 'new-id',
        message: 'Registration successful. Mobile verification required.',
      });
      expect(mockPrismaService.user.create).toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should throw UnauthorizedException if user is not found', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({
          phone: '+919876543210',
          password: 'Password123!',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password matches check fails', async () => {
      mockPrismaService.user.findUnique.mockResolvedValue({
        id: 'some-id',
        phone: '+919876543210',
        passwordHash: 'some-hash',
        status: UserStatus.ACTIVE,
      });
      jest.spyOn(argon2, 'verify').mockResolvedValue(false);

      await expect(
        service.login({
          phone: '+919876543210',
          password: 'WrongPassword!',
        }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should return tokens and user profile on successful validation', async () => {
      const mockUser = {
        id: 'some-id',
        email: 'test@example.com',
        phone: '+919876543210',
        role: UserRole.CUSTOMER,
        status: UserStatus.ACTIVE,
        passwordHash: 'some-hash',
        otpHash: null,
      };
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);
      jest.spyOn(argon2, 'verify').mockResolvedValue(true);
      mockJwtService.signAsync
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token');
      mockPrismaService.refreshToken.create.mockResolvedValue({});

      const result = await service.login({
        phone: '+919876543210',
        password: 'Password123!',
      });

      expect(result.accessToken).toBe('access-token');
      expect(result.refreshToken).toBe('refresh-token');
      expect(result.user.id).toBe('some-id');
      expect(mockPrismaService.refreshToken.create).toHaveBeenCalled();
    });
  });

  describe('refresh', () => {
    it('should throw UnauthorizedException if refresh token is not found in database', async () => {
      mockPrismaService.refreshToken.findUnique.mockResolvedValue(null);

      await expect(service.refresh('user-id', 'some-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if refresh token is revoked', async () => {
      mockPrismaService.refreshToken.findUnique.mockResolvedValue({
        id: 'token-id',
        userId: 'user-id',
        revokedAt: new Date(),
        expiresAt: new Date(Date.now() + 100000),
      });

      await expect(service.refresh('user-id', 'some-token')).rejects.toThrow(UnauthorizedException);
    });

    it('should rotate tokens and revoke old token if validation passes', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        role: UserRole.CUSTOMER,
      };
      mockPrismaService.refreshToken.findUnique.mockResolvedValue({
        id: 'token-id',
        userId: 'user-id',
        revokedAt: null,
        expiresAt: new Date(Date.now() + 100000),
        user: mockUser,
      });
      mockPrismaService.refreshToken.update.mockResolvedValue({});
      mockJwtService.signAsync
        .mockResolvedValueOnce('new-access-token')
        .mockResolvedValueOnce('new-refresh-token');

      const result = await service.refresh('user-id', 'old-token');

      expect(result.accessToken).toBe('new-access-token');
      expect(result.refreshToken).toBe('new-refresh-token');
      expect(mockPrismaService.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 'token-id' },
        data: { revokedAt: expect.any(Date) },
      });
    });
  });

  describe('logout', () => {
    it('should set revokedAt on refresh token matching user request', async () => {
      mockPrismaService.refreshToken.findUnique.mockResolvedValue({
        id: 'token-id',
        userId: 'user-id',
      });
      mockPrismaService.refreshToken.update.mockResolvedValue({});

      const result = await service.logout('user-id', 'active-token');

      expect(result.message).toBe('Logged out successfully');
      expect(mockPrismaService.refreshToken.update).toHaveBeenCalledWith({
        where: { id: 'token-id' },
        data: { revokedAt: expect.any(Date) },
      });
    });
  });
});
