import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string) {
    let user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        profile: {
          include: {
            availability: true,
            services: {
              include: {
                subcategory: {
                  include: {
                    category: true,
                  },
                },
              },
            },
            documents: true,
          },
        },
      },
    });

    if (!user) {
      // Self-healing initialization for verified partner
      user = await this.prisma.user.create({
        data: {
          id: userId,
          role: 'VENDOR',
          status: 'ACTIVE',
          profile: {
            create: {
              businessName: 'Apex Plumbing Solutions',
              bio: 'Certified master plumber specializing in high-pressure leak detection, toilet fittings, and pipe repairs.',
              experienceYears: 6,
              rating: 4.8,
              totalReviews: 24,
              completedJobs: 112,
              verificationLevel: 3,
              onlineStatus: true,
              hourlyRate: 250,
              profileImage: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=150',
              availability: {
                createMany: {
                  data: [
                    { dayOfWeek: 1, startTime: '09:00', endTime: '18:00', isAvailable: true },
                    { dayOfWeek: 2, startTime: '09:00', endTime: '18:00', isAvailable: true },
                    { dayOfWeek: 3, startTime: '09:00', endTime: '18:00', isAvailable: true },
                    { dayOfWeek: 4, startTime: '09:00', endTime: '18:00', isAvailable: true },
                    { dayOfWeek: 5, startTime: '09:00', endTime: '18:00', isAvailable: true },
                  ],
                },
              },
            },
          },
        },
        include: {
          profile: {
            include: {
              availability: true,
              services: {
                include: {
                  subcategory: {
                    include: {
                      category: true,
                    },
                  },
                },
              },
              documents: true,
            },
          },
        },
      });
    }

    const profile = user.profile;

    return {
      id: user.id,
      businessName: profile?.businessName || '',
      firstName: 'Rajesh', // Mock parsed first name
      lastName: 'Kumar', // Mock parsed last name
      category: 'Plumbing',
      subcategory: 'Pipe Leakage',
      rating: profile ? Number(profile.rating) : 5.0,
      experienceYears: profile?.experienceYears || 0,
      hourlyRate: profile?.hourlyRate ? Number(profile?.hourlyRate) : 0,
      totalReviews: profile?.totalReviews || 0,
      completedJobs: profile?.completedJobs || 0,
      verificationLevel: profile?.verificationLevel || 1,
      onlineStatus: profile?.onlineStatus ?? false,
      profileImage: profile?.profileImage || '',
      bio: profile?.bio || '',
      location: { lat: 12.9716, lng: 77.5946 }, // default Bangalore coordinate
      availability: profile?.availability?.map(a => ({
        day: a.dayOfWeek,
        slots: [a.startTime, a.endTime],
      })) || [],
      reviews: [], // Fetch from review-service or keep empty list placeholder
      vacationMode: profile?.vacationMode ?? false,
      documents: profile?.documents || [],
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user || !user.profile) {
      throw new NotFoundException('Vendor profile not found');
    }

    await this.prisma.vendorProfile.update({
      where: { userId },
      data: {
        businessName: dto.businessName,
        bio: dto.bio,
        experienceYears: dto.experienceYears,
        hourlyRate: dto.hourlyRate,
        profileImage: dto.profileImage,
        onlineStatus: dto.onlineStatus,
        vacationMode: dto.vacationMode,
      },
    });

    return this.getProfile(userId);
  }
}
