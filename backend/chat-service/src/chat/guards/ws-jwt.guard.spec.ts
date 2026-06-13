import { WsJwtGuard } from './ws-jwt.guard';
import { JwtService } from '@nestjs/jwt';
import { ExecutionContext } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';

describe('WsJwtGuard', () => {
  let guard: WsJwtGuard;
  let jwtService: JwtService;

  const mockSecret = 'test-access-secret-12345';

  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = mockSecret;
    jwtService = new JwtService({
      secret: mockSecret,
      signOptions: { expiresIn: '1h' },
    });
    guard = new WsJwtGuard(jwtService);
  });

  afterEach(() => {
    delete process.env.JWT_ACCESS_SECRET;
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should authorize client with valid JWT token in handshake auth', async () => {
    const payload = { id: 'user-1', email: 'test@servease.com', role: 'CUSTOMER' };
    const token = await jwtService.signAsync(payload);

    const mockClient = {
      handshake: {
        auth: {
          token: `Bearer ${token}`,
        },
        headers: {},
      },
      data: {},
    };

    const mockContext = {
      switchToWs: () => ({
        getClient: () => mockClient,
      }),
    } as unknown as ExecutionContext;

    const result = await guard.canActivate(mockContext);
    expect(result).toBe(true);
    expect(mockClient.data['user']).toMatchObject(payload);
  });

  it('should authorize client with valid JWT token in headers authorization', async () => {
    const payload = { id: 'user-2', email: 'vendor@servease.com', role: 'VENDOR' };
    const token = await jwtService.signAsync(payload);

    const mockClient = {
      handshake: {
        auth: {},
        headers: {
          authorization: `Bearer ${token}`,
        },
      },
      data: {},
    };

    const mockContext = {
      switchToWs: () => ({
        getClient: () => mockClient,
      }),
    } as unknown as ExecutionContext;

    const result = await guard.canActivate(mockContext);
    expect(result).toBe(true);
    expect(mockClient.data['user']).toMatchObject(payload);
  });

  it('should throw WsException when token is missing', async () => {
    const mockClient = {
      handshake: {
        auth: {},
        headers: {},
      },
      data: {},
    };

    const mockContext = {
      switchToWs: () => ({
        getClient: () => mockClient,
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(mockContext)).rejects.toThrow(WsException);
  });

  it('should throw WsException when token is invalid or expired', async () => {
    const mockClient = {
      handshake: {
        auth: {
          token: 'Bearer invalid-token-string',
        },
        headers: {},
      },
      data: {},
    };

    const mockContext = {
      switchToWs: () => ({
        getClient: () => mockClient,
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(mockContext)).rejects.toThrow(WsException);
  });
});
