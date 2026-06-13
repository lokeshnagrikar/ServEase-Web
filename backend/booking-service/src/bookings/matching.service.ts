import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MatchingQueryDto } from './dto/matching-query.dto';
import { BookingStatus } from '@prisma/client-booking';

@Injectable()
export class MatchingService {
  private readonly logger = new Logger(MatchingService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Automatically find and return the best vendor for a booking request
   */
  async findBestVendor(dto: MatchingQueryDto): Promise<string> {
    const ranked = await this.rankVendors(dto);
    if (ranked.length === 0) {
      throw new NotFoundException('No active online partners are available for immediate dispatch at this time.');
    }
    return ranked[0].vendorId;
  }

  /**
   * Retrieve a detailed, ranked list of online vendors offering the subcategory,
   * sorted by their AI matching score.
   */
  async rankVendors(dto: MatchingQueryDto) {
    const maxDistance = dto.maxDistance || 15; // default 15 km limit

    // 1. Fetch online vendors offering this subcategory
    const onlineVendors = await this.prisma.vendorProfile.findMany({
      where: {
        onlineStatus: true,
        services: {
          some: {
            subcategoryId: dto.subcategoryId,
          },
        },
      },
      include: {
        services: {
          where: { subcategoryId: dto.subcategoryId },
        },
      },
    });

    if (onlineVendors.length === 0) {
      return [];
    }

    const scheduledDate = dto.scheduledDate ? new Date(dto.scheduledDate) : null;
    const dayOfWeek = scheduledDate ? scheduledDate.getDay() : null;

    const rankedList = [];

    // Compute average price of all eligible vendors offering this subcategory for price scoring normalization
    const basePrices = onlineVendors
      .map((v) => (v.services[0] ? Number(v.services[0].basePrice) : null))
      .filter((p) => p !== null) as number[];
    const avgPrice = basePrices.length > 0 ? basePrices.reduce((sum, p) => sum + p, 0) / basePrices.length : 500;

    for (const vendor of onlineVendors) {
      // 2. HARD FILTER: Availability slots check (for scheduled bookings)
      if (scheduledDate && dayOfWeek !== null) {
        const availability = await this.prisma.vendorAvailability.findFirst({
          where: {
            vendorId: vendor.id,
            dayOfWeek,
            isAvailable: true,
          },
        });
        if (!availability) {
          this.logger.debug(`Vendor ${vendor.id} filtered out: not available on day ${dayOfWeek}`);
          continue;
        }

        // 3. HARD FILTER: Overlapping bookings check (within a +/- 1 hour window)
        const rangeStart = new Date(scheduledDate.getTime() - 60 * 60 * 1000);
        const rangeEnd = new Date(scheduledDate.getTime() + 60 * 60 * 1000);
        const overlaps = await this.prisma.booking.findFirst({
          where: {
            vendorId: vendor.id,
            scheduledDate: {
              gte: rangeStart,
              lte: rangeEnd,
            },
            status: {
              in: [
                BookingStatus.CREATED,
                BookingStatus.ACCEPTED,
                BookingStatus.EN_ROUTE,
                BookingStatus.ARRIVED,
                BookingStatus.STARTED,
              ],
            },
          },
        });
        if (overlaps) {
          this.logger.debug(`Vendor ${vendor.id} filtered out: has overlapping booking ${overlaps.id}`);
          continue;
        }
      }

      // 4. Calculate Proximity Distance (Haversine equation)
      const latestLocation = await this.prisma.vendorLocation.findFirst({
        where: { vendorId: vendor.id },
        orderBy: { recordedAt: 'desc' },
      });

      let vendorLat = 12.9716; // default fallback coordinates (Bangalore center)
      let vendorLng = 77.5946;
      if (latestLocation) {
        vendorLat = Number(latestLocation.latitude);
        vendorLng = Number(latestLocation.longitude);
      } else {
        // Deterministic mock spread to prevent overlapping on fallback center
        const seed = vendor.id.charCodeAt(0) + (vendor.id.charCodeAt(1) || 0);
        vendorLat += ((seed % 100) - 50) * 0.001;
        vendorLng += (((seed * 3) % 100) - 50) * 0.001;
      }

      const distance = this.calculateDistance(dto.latitude, dto.longitude, vendorLat, vendorLng);

      // Distance limit hard filter
      if (distance > maxDistance) {
        this.logger.debug(`Vendor ${vendor.id} filtered out: distance ${distance}km exceeds max ${maxDistance}km`);
        continue;
      }

      // 5. Derive Dynamic Historic Performance Metrics
      const bookings = await this.prisma.booking.findMany({
        where: { vendorId: vendor.id },
      });

      // Calculate Response Rate: accepted bookings / total assigned bookings
      const totalAssigned = bookings.length;
      const totalAccepted = bookings.filter((b) => b.acceptedAt !== null).length;
      const responseRate = totalAssigned > 0 ? totalAccepted / totalAssigned : 0.95; // default to 95% for new vendors

      // Calculate Completion Rate: completed bookings / total accepted bookings
      const completedStates: BookingStatus[] = [BookingStatus.COMPLETED, BookingStatus.CONFIRMED];
      const completed = bookings.filter((b) => completedStates.includes(b.status)).length;
      const completionRate = totalAccepted > 0 ? completed / totalAccepted : 0.98; // default to 98% for new vendors

      // 6. Calculate Normalization Scores (0 - 100)
      // A. Distance Score (30% weight) - closer is better, linear decay from 1km to 25km
      let distanceScore = 100;
      if (distance > 1) {
        distanceScore = Math.max(0, 100 * (1 - (distance - 1) / 24));
      }

      // B. Rating Score (20% weight) - normalized from 1.0-5.0 range
      const ratingVal = vendor.rating ? Number(vendor.rating) : 5.0;
      const ratingScore = ((ratingVal - 1) / 4) * 100;

      // C. Completion Rate Score (15% weight)
      const completionScore = completionRate * 100;

      // D. Response Rate Score (15% weight)
      const responseScore = responseRate * 100;

      // E. Pricing Score (20% weight) - lower pricing gets higher score relative to average subcategory price
      const priceVal = vendor.services[0] ? Number(vendor.services[0].basePrice) : avgPrice;
      let priceScore = 100;
      if (priceVal > avgPrice) {
        priceScore = Math.max(0, 100 * (1 - (priceVal - avgPrice) / avgPrice));
      }

      // 7. Calculate Final Composite AI Matching Score
      const compositeScore = Math.round(
        0.30 * distanceScore +
        0.20 * ratingScore +
        0.15 * completionScore +
        0.15 * responseScore +
        0.20 * priceScore
      );

      rankedList.push({
        vendorId: vendor.id,
        businessName: vendor.businessName,
        distance: Math.round(distance * 100) / 100,
        basePrice: priceVal,
        rating: ratingVal,
        completedJobs: vendor.completedJobs,
        responseRate: Math.round(responseRate * 100) / 100,
        completionRate: Math.round(completionRate * 100) / 100,
        scores: {
          distance: Math.round(distanceScore * 10) / 10,
          rating: Math.round(ratingScore * 10) / 10,
          completion: Math.round(completionScore * 10) / 10,
          response: Math.round(responseScore * 10) / 10,
          pricing: Math.round(priceScore * 10) / 10,
        },
        matchingScore: compositeScore,
      });
    }

    // Sort by matching score desc, with distance as fallback ties breaker
    return rankedList.sort((a, b) => {
      if (b.matchingScore === a.matchingScore) {
        return a.distance - b.distance;
      }
      return b.matchingScore - a.matchingScore;
    });
  }

  // Calculate distance using the Haversine formula
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}
