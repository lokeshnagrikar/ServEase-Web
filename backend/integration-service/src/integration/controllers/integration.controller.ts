import { Body, Controller, HttpCode, HttpStatus, Post, UsePipes, ValidationPipe } from '@nestjs/common';
import { IntegrationOrchestratorService } from '../services/integration-orchestrator.service';
import { BookingAssignmentDto, BookingLifecycleDto, VendorResponseDto } from '../dto/shared-dto';

@Controller('integration')
export class IntegrationController {
  constructor(private readonly orchestrator: IntegrationOrchestratorService) {}

  @Post('assign')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ transform: true }))
  async assignVendor(@Body() dto: BookingAssignmentDto) {
    return this.orchestrator.assignVendor(dto);
  }

  @Post('respond')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ transform: true }))
  async respondToAssignment(@Body() dto: VendorResponseDto) {
    return this.orchestrator.respondToAssignment(dto);
  }

  @Post('transition')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ValidationPipe({ transform: true }))
  async transitionBooking(@Body() dto: BookingLifecycleDto) {
    return this.orchestrator.transitionBooking(dto);
  }
}
