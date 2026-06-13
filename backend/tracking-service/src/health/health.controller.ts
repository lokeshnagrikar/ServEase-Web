import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('live')
  getLive() {
    return { status: 'UP' };
  }

  @Get('ready')
  async getReady() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'UP',
        components: {
          database: 'UP',
        },
      };
    } catch (err) {
      throw new ServiceUnavailableException({
        status: 'DOWN',
        components: {
          database: 'DOWN',
          error: err.message,
        },
      });
    }
  }
}
