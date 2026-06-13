import { Injectable, ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { SendOtpDto, VerifyOtpDto } from './dto/otp.dto';
import { GoogleLoginDto } from './dto/google-login.dto';
import * as argon2 from 'argon2';
import * as crypto from 'crypto';
import { User, UserRole, UserStatus } from '@prisma/client-auth';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<{ userId: string; message: string }> {
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          dto.email ? { email: dto.email } : {},
          { phone: dto.phone },
        ],
      },
    });

    if (existing) {
      throw new ConflictException('Email or phone number is already registered');
    }

    const passwordHash = await argon2.hash(dto.password);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        phone: dto.phone,
        passwordHash,
        role: dto.role,
        status: UserStatus.ACTIVE,
      },
    });

    return {
      userId: user.id,
      message: 'Registration successful. Mobile verification required.',
    };
  }

  async login(dto: LoginDto): Promise<{ accessToken: string; refreshToken: string; user: Omit<User, 'passwordHash' | 'otpHash'> }> {
    const user = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid phone number or password');
    }

    const passwordMatches = await argon2.verify(user.passwordHash, dto.password);
    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid phone number or password');
    }

    if (user.status === UserStatus.SUSPENDED || user.status === UserStatus.DELETED) {
      throw new UnauthorizedException('Account has been suspended or deleted');
    }

    const { accessToken, refreshToken } = await this.generateTokens(user);

    // Exclude hashes before returning
    const { passwordHash: _, otpHash: __, ...userProfile } = user;

    return {
      accessToken,
      refreshToken,
      user: userProfile,
    };
  }

  async sendOtp(dto: SendOtpDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    if (!user) {
      throw new BadRequestException('User with this phone number does not exist');
    }

    // Generate random 6 digit numeric code
    const rawOtp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await argon2.hash(rawOtp);
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        otpHash,
        otpExpiresAt,
      },
    });

    // Mock Dispatching (in prod, MSG91 client is called here)
    console.log(`[SMS MOCK] Dispatched OTP code: ${rawOtp} to ${dto.phone}`);

    return {
      message: 'OTP dispatched successfully',
    };
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<{ accessToken: string; refreshToken: string; user: Omit<User, 'passwordHash' | 'otpHash'> }> {
    const user = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    if (!user || !user.otpHash || !user.otpExpiresAt) {
      throw new UnauthorizedException('Invalid OTP code request');
    }

    if (new Date() > user.otpExpiresAt) {
      throw new UnauthorizedException('OTP has expired');
    }

    const otpMatches = await argon2.verify(user.otpHash, dto.code);
    if (!otpMatches) {
      throw new UnauthorizedException('Incorrect OTP code');
    }

    // Clear OTP and set phone verified flag
    const updatedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        phoneVerified: true,
        otpHash: null,
        otpExpiresAt: null,
      },
    });

    const { accessToken, refreshToken } = await this.generateTokens(updatedUser);
    const { passwordHash: _, otpHash: __, ...userProfile } = updatedUser;

    return {
      accessToken,
      refreshToken,
      user: userProfile,
    };
  }

  async googleLogin(dto: GoogleLoginDto): Promise<{ accessToken: string; refreshToken: string; user: Omit<User, 'passwordHash' | 'otpHash'> }> {
    // Mock parsing and retrieving Google OAuth profile payload from idToken
    const mockGoogleId = `google_sub_${dto.idToken.substring(0, 10)}`;
    const mockEmail = `oauth_google_${mockGoogleId.substring(0, 8)}@gmail.com`;

    let user = await this.prisma.user.findUnique({
      where: { googleId: mockGoogleId },
    });

    if (!user) {
      // If email exists, link accounts, otherwise create a new Customer user
      const existingByEmail = await this.prisma.user.findFirst({
        where: { email: mockEmail },
      });

      if (existingByEmail) {
        user = await this.prisma.user.update({
          where: { id: existingByEmail.id },
          data: {
            googleId: mockGoogleId,
            emailVerified: true,
          },
        });
      } else {
        user = await this.prisma.user.create({
          data: {
            email: mockEmail,
            googleId: mockGoogleId,
            role: UserRole.CUSTOMER,
            emailVerified: true,
            status: UserStatus.ACTIVE,
          },
        });
      }
    }

    const { accessToken, refreshToken } = await this.generateTokens(user);
    const { passwordHash: _, otpHash: __, ...userProfile } = user;

    return {
      accessToken,
      refreshToken,
      user: userProfile,
    };
  }

  async refresh(userId: string, refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!storedToken) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (storedToken.userId !== userId) {
      throw new UnauthorizedException('Refresh token does not belong to user');
    }

    if (storedToken.revokedAt) {
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    if (new Date() > storedToken.expiresAt) {
      throw new UnauthorizedException('Refresh token has expired');
    }

    // Revoke the old token (set revokedAt)
    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });

    // Generate new access and refresh tokens
    return this.generateTokens(storedToken.user);
  }

  async logout(userId: string, refreshToken: string): Promise<{ message: string }> {
    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });

    if (storedToken && storedToken.userId === userId) {
      await this.prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: { revokedAt: new Date() },
      });
    }

    return { message: 'Logged out successfully' };
  }

  private async generateTokens(user: User): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_ACCESS_SECRET,
        expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_REFRESH_SECRET,
        expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d',
      }),
    ]);

    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days matching token lifespan

    await this.prisma.refreshToken.create({
      data: {
        tokenHash,
        userId: user.id,
        expiresAt,
      },
    });

    return { accessToken, refreshToken };
  }
}
