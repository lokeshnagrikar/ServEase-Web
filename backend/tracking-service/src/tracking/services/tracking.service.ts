import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RedisCacheService } from './redis-cache.service';
import { LocationUpdateDto } from '../dto/location-update.dto';
import { BookingStatus } from '@prisma/client-tracking';
import axios from 'axios';

@Injectable()
export class TrackingService {
  private readonly logger = new Logger(TrackingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: RedisCacheService,
  ) {}

  /**
   * Process a new GPS coordinate stream update from a vendor
   */
  async updateLocation(dto: LocationUpdateDto) {
    const { bookingId, latitude, longitude } = dto;

    // 1. Fetch booking details to get customer address (destination)
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        customer: {
          include: {
            addresses: {
              where: { isDefault: true },
            },
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID ${bookingId} not found.`);
    }

    const defaultAddress = booking.customer?.addresses?.[0];
    let destLat = 12.9716; // Fallback to Bangalore center
    let destLng = 77.5946;

    if (defaultAddress) {
      destLat = Number(defaultAddress.latitude);
      destLng = Number(defaultAddress.longitude);
    }

    // 2. Persist GPS coordinate trace in VendorLocation history
    await this.prisma.vendorLocation.create({
      data: {
        vendorId: booking.vendorId,
        latitude: latitude,
        longitude: longitude,
        recordedAt: new Date(),
      },
    });

    // 3. Compute ETA and remaining distance
    const routeDetails = await this.calculateEtaAndRoute(
      latitude,
      longitude,
      destLat,
      destLng
    );

    // 4. Geofence Detection (Arrived within 200 meters / 0.2km)
    let currentStatus = booking.status;
    if (currentStatus === BookingStatus.EN_ROUTE && routeDetails.distanceRemaining <= 0.2) {
      const updatedBooking = await this.prisma.booking.update({
        where: { id: bookingId },
        data: {
          status: BookingStatus.ARRIVED,
          arrivedAt: new Date(),
        },
      });
      currentStatus = BookingStatus.ARRIVED;
      this.logger.log(`Geofence triggered: Vendor ${booking.vendorId} arrived for booking ${bookingId}`);
    }

    const trackingState = {
      bookingId,
      vendorId: booking.vendorId,
      latitude,
      longitude,
      distanceRemaining: routeDetails.distanceRemaining,
      etaMinutes: routeDetails.etaMinutes,
      routePath: routeDetails.routePath,
      bookingStatus: currentStatus,
      updatedAt: new Date().toISOString(),
    };

    // 5. Cache the tracking state in Redis
    await this.cache.set(
      `tracking:booking:${bookingId}`,
      JSON.stringify(trackingState),
      3600 // Expire in 1 hour
    );

    return trackingState;
  }

  /**
   * Fetch current tracking state for a booking
   */
  async getTrackingState(bookingId: string) {
    const cached = await this.cache.get(`tracking:booking:${bookingId}`);
    if (cached) {
      return JSON.parse(cached);
    }

    // Fallback: Query from Database and construct state
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        customer: {
          include: {
            addresses: {
              where: { isDefault: true },
            },
          },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException(`Booking with ID ${bookingId} not found.`);
    }

    const lastLoc = await this.prisma.vendorLocation.findFirst({
      where: { vendorId: booking.vendorId },
      orderBy: { recordedAt: 'desc' },
    });

    if (!lastLoc) {
      return {
        bookingId,
        vendorId: booking.vendorId,
        latitude: null,
        longitude: null,
        distanceRemaining: null,
        etaMinutes: null,
        routePath: [],
        bookingStatus: booking.status,
      };
    }

    const defaultAddress = booking.customer?.addresses?.[0];
    let destLat = 12.9716;
    let destLng = 77.5946;

    if (defaultAddress) {
      destLat = Number(defaultAddress.latitude);
      destLng = Number(defaultAddress.longitude);
    }

    const route = await this.calculateEtaAndRoute(
      Number(lastLoc.latitude),
      Number(lastLoc.longitude),
      destLat,
      destLng
    );

    return {
      bookingId,
      vendorId: booking.vendorId,
      latitude: Number(lastLoc.latitude),
      longitude: Number(lastLoc.longitude),
      distanceRemaining: route.distanceRemaining,
      etaMinutes: route.etaMinutes,
      routePath: route.routePath,
      bookingStatus: booking.status,
      updatedAt: lastLoc.recordedAt.toISOString(),
    };
  }

  /**
   * Compute distance & ETA using Google Maps API or geometric fallbacks
   */
  private async calculateEtaAndRoute(
    originLat: number,
    originLng: number,
    destLat: number,
    destLng: number
  ): Promise<{ distanceRemaining: number; etaMinutes: number; routePath: { latitude: number; longitude: number }[] }> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;

    if (apiKey) {
      try {
        const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${originLat},${originLng}&destinations=${destLat},${destLng}&key=${apiKey}`;
        const response = await axios.get(url);
        const element = response.data?.rows?.[0]?.elements?.[0];

        if (element && element.status === 'OK') {
          const distanceMeters = element.distance.value;
          const durationSeconds = element.duration.value;

          const distanceKm = Math.round((distanceMeters / 1000) * 100) / 100;
          const etaMins = Math.round(durationSeconds / 60);

          return {
            distanceRemaining: distanceKm,
            etaMinutes: etaMins,
            routePath: this.generateMockRoutePath(originLat, originLng, destLat, destLng, 5),
          };
        }
      } catch (err) {
        this.logger.warn(`Google Maps API error: ${err.message}. Using Haversine math fallback.`);
      }
    }

    // Haversine fallback calculation
    const distanceKm = this.haversine(originLat, originLng, destLat, destLng);
    
    // Add routing overhead multiplier (1.3) and assume 30 km/h average urban speed
    const roadDistance = distanceKm * 1.3;
    const etaMins = Math.round((roadDistance / 30) * 60);

    return {
      distanceRemaining: Math.round(roadDistance * 100) / 100,
      etaMinutes: Math.max(1, etaMins),
      routePath: this.generateMockRoutePath(originLat, originLng, destLat, destLng, 5),
    };
  }

  /**
   * Calculate straight line distance (Haversine equation)
   */
  private haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radius of Earth in km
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

  /**
   * Helper to mock routing path lines between two coordinates
   */
  private generateMockRoutePath(
    startLat: number,
    startLng: number,
    endLat: number,
    endLng: number,
    steps: number
  ): { latitude: number; longitude: number }[] {
    const path = [];
    for (let i = 0; i <= steps; i++) {
      const fraction = i / steps;
      path.push({
        latitude: Math.round((startLat + (endLat - startLat) * fraction) * 1000000) / 1000000,
        longitude: Math.round((startLng + (endLng - startLng) * fraction) * 1000000) / 1000000,
      });
    }
    return path;
  }
}
