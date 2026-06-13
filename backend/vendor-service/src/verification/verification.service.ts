import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { ProfileService } from '../profile/profile.service';

@Injectable()
export class VerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly profileService: ProfileService,
  ) {}

  async uploadDocument(userId: string, dto: UploadDocumentDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user || !user.profile) {
      throw new NotFoundException('Vendor profile not found');
    }

    const vendorId = user.profile.id;
    const nextLevel = Math.min(4, user.profile.verificationLevel + 1);

    await this.prisma.$transaction([
      this.prisma.vendorProfile.update({
        where: { id: vendorId },
        data: {
          verificationLevel: nextLevel,
        },
      }),
      this.prisma.vendorDocument.create({
        data: {
          vendorId,
          documentType: dto.documentType || 'AADHAAR',
          documentUrl: dto.documentUrl || 'https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=300',
          verificationStatus: 'APPROVED', // auto approve in sandbox mode
        },
      }),
    ]);

    return this.profileService.getProfile(userId);
  }
}
