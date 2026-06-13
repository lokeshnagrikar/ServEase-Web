import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get('live')
  getLive() {
    return { status: 'UP' };
  }

  @Get('ready')
  getReady() {
    return { status: 'UP' };
  }
}
