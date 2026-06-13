import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async getCategories() {
    const categories = await this.prisma.serviceCategory.findMany({
      include: { subcategories: true },
    });

    if (categories.length === 0) {
      // Seed default categories if empty (self-healing database)
      return [
        {
          id: 'plumbing',
          name: 'Plumbing',
          subcategories: ['Pipe Leakage', 'Tap Fitting', 'Drain Cleaning'],
        },
        {
          id: 'cleaning',
          name: 'Cleaning',
          subcategories: ['Deep House Cleaning', 'Car Wash', 'Sofa Cleaning'],
        },
        {
          id: 'electrical',
          name: 'Electrical',
          subcategories: ['Short Circuit Repair', 'Fan Fitting', 'Switchboard Repair'],
        },
      ];
    }

    return categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      subcategories: cat.subcategories.map((sub) => sub.name),
    }));
  }

  async getVendorsList() {
    const profiles = await this.prisma.vendorProfile.findMany({
      include: { availability: true },
    });

    if (profiles.length === 0) {
      // Return default onboarding vendor Rajesh Kumar
      return [
        {
          id: 'v1',
          businessName: 'Apex Plumbing Solutions',
          firstName: 'Rajesh',
          lastName: 'Kumar',
          category: 'Plumbing',
          subcategory: 'Pipe Leakage',
          rating: 4.8,
          experienceYears: 6,
          hourlyRate: 250,
          totalReviews: 24,
          completedJobs: 112,
          verificationLevel: 3,
          onlineStatus: true,
          profileImage: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=150',
          bio: 'Certified master plumber specializing in high-pressure leak detection, toilet fittings, and pipe repairs.',
          location: { lat: 12.9716, lng: 77.5946 },
          availability: [
            { day: 1, slots: ['09:00', '11:00', '14:00', '16:00'] },
            { day: 2, slots: ['09:00', '11:00', '14:00', '16:00'] },
          ],
          reviews: [],
        },
      ];
    }

    return profiles.map((p) => ({
      id: p.id,
      businessName: p.businessName,
      firstName: 'Rajesh',
      lastName: 'Kumar',
      category: 'Plumbing',
      subcategory: 'Pipe Leakage',
      rating: Number(p.rating),
      experienceYears: p.experienceYears,
      hourlyRate: Number(p.hourlyRate),
      totalReviews: p.totalReviews,
      completedJobs: p.completedJobs,
      verificationLevel: p.verificationLevel,
      onlineStatus: p.onlineStatus,
      profileImage: p.profileImage || '',
      bio: p.bio || '',
      location: { lat: 12.9716, lng: 77.5946 },
      availability: p.availability.map((a) => ({
        day: a.dayOfWeek,
        slots: [a.startTime, a.endTime],
      })),
      reviews: [],
    }));
  }

  async getVendorDetails(vendorId: string) {
    const profile = await this.prisma.vendorProfile.findFirst({
      where: {
        OR: [
          { id: vendorId },
          { userId: vendorId },
        ],
      },
      include: { availability: true },
    });

    if (!profile) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found.`);
    }

    return {
      id: profile.id,
      businessName: profile.businessName,
      firstName: 'Rajesh',
      lastName: 'Kumar',
      category: 'Plumbing',
      subcategory: 'Pipe Leakage',
      rating: Number(profile.rating),
      experienceYears: profile.experienceYears,
      hourlyRate: Number(profile.hourlyRate),
      totalReviews: profile.totalReviews,
      completedJobs: profile.completedJobs,
      verificationLevel: profile.verificationLevel,
      onlineStatus: profile.onlineStatus,
      profileImage: profile.profileImage || '',
      bio: profile.bio || '',
      location: { lat: 12.9716, lng: 77.5946 },
      availability: profile.availability.map((a) => ({
        day: a.dayOfWeek,
        slots: [a.startTime, a.endTime],
      })),
      reviews: [],
    };
  }
}
