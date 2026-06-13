import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { VerificationService } from './verification.service';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { JwtAuthGuard } from '../guards/auth.guard';
import { GetUser } from '../decorators/get-user.decorator';

@Controller('vendors/verification')
@UseGuards(JwtAuthGuard)
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Post('documents')
  async uploadDocument(
    @GetUser('id') userId: string,
    @Body() dto: UploadDocumentDto,
  ) {
    const data = await this.verificationService.uploadDocument(userId, dto);
    return {
      success: true,
      data,
    };
  }
}
