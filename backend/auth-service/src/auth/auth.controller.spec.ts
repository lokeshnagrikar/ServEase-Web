import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UserRole } from '@prisma/client-auth';

describe('AuthController', () => {
  let controller: AuthController;
  let service: AuthService;

  const mockAuthService = {
    register: jest.fn().mockResolvedValue({ userId: 'new-id', message: 'success' }),
    login: jest.fn().mockResolvedValue({ accessToken: 'access_token', refreshToken: 'refresh_token', user: {} }),
    refresh: jest.fn().mockResolvedValue({ accessToken: 'new_access_token', refreshToken: 'new_refresh_token' }),
    logout: jest.fn().mockResolvedValue({ message: 'Logged out successfully' }),
    sendOtp: jest.fn().mockResolvedValue({ message: 'OTP dispatched successfully' }),
    verifyOtp: jest.fn().mockResolvedValue({ accessToken: 'access_token', refreshToken: 'refresh_token', user: {} }),
    googleLogin: jest.fn().mockResolvedValue({ accessToken: 'access_token', refreshToken: 'refresh_token', user: {} }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('register', () => {
    it('should invoke AuthService.register', async () => {
      const dto = {
        phone: '+919876543210',
        password: 'Password123!',
        role: UserRole.CUSTOMER,
      };

      await controller.register(dto);
      expect(service.register).toHaveBeenCalledWith(dto);
    });
  });

  describe('login', () => {
    it('should invoke AuthService.login', async () => {
      const dto = {
        phone: '+919876543210',
        password: 'Password123!',
      };

      await controller.login(dto);
      expect(service.login).toHaveBeenCalledWith(dto);
    });
  });

  describe('refresh', () => {
    it('should invoke AuthService.refresh with request user details', async () => {
      const mockUser = {
        id: 'user-id',
        refreshToken: 'refresh-token-string',
      };
      const dto = {
        refreshToken: 'refresh-token-string',
      };

      await controller.refresh(mockUser, dto);
      expect(service.refresh).toHaveBeenCalledWith('user-id', 'refresh-token-string');
    });
  });

  describe('logout', () => {
    it('should invoke AuthService.logout', async () => {
      const userId = 'user-id';
      const dto = {
        refreshToken: 'refresh-token-string',
      };

      await controller.logout(userId, dto);
      expect(service.logout).toHaveBeenCalledWith('user-id', 'refresh-token-string');
    });
  });

  describe('getMe', () => {
    it('should return the current user details', async () => {
      const mockUser = {
        id: 'user-id',
        email: 'test@example.com',
        role: UserRole.CUSTOMER,
      };

      const result = await controller.getMe(mockUser);
      expect(result).toEqual({
        success: true,
        data: {
          user: mockUser,
        },
      });
    });
  });

  describe('adminTest', () => {
    it('should return admin access verified message', async () => {
      const result = await controller.adminTest();
      expect(result).toEqual({
        success: true,
        message: 'Admin access verified successfully.',
      });
    });
  });
});
