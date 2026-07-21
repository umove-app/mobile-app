/**
 * UMove Mobile App - Location Tracking Service
 * Production-grade location tracking for drivers during active orders
 */

import * as Location from 'expo-location';
import { apiService } from './api.service';
import { API_ENDPOINTS } from '../config/api.config';

interface LocationData {
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
}

interface TrackLocationPayload extends LocationData {
  orderId: string;
}

interface DriverLocation extends LocationData {
  capturedAt: string;
}

class LocationTrackingService {
  private trackingInterval: ReturnType<typeof setInterval> | null = null;
  private currentOrderId: string | null = null;

  /**
   * Request location permissions
   */
  async requestLocationPermission(): Promise<boolean> {
    try {
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();

      if (foregroundStatus !== 'granted') {
        return false;
      }

      // Background permission is optional. It is only available when
      // ACCESS_BACKGROUND_LOCATION is present in the native manifest (i.e. a
      // proper dev/production build, NOT Expo Go). Requesting it when it isn't
      // declared throws, so we attempt it best-effort and never let a failure
      // block foreground tracking.
      try {
        const { status: backgroundStatus } =
          await Location.requestBackgroundPermissionsAsync();
        if (backgroundStatus !== 'granted') {
          console.warn('Background location permission not granted (foreground tracking only)');
        }
      } catch {
        console.warn(
          'Background location not available (Expo Go or permission not declared) — using foreground tracking only',
        );
      }

      return true;
    } catch (error) {
      console.error('Error requesting location permission:', error);
      return false;
    }
  }

  /**
   * Get current location
   */
  async getCurrentLocation(): Promise<LocationData | null> {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        speed: location.coords.speed || undefined,
        heading: location.coords.heading || undefined,
        accuracy: location.coords.accuracy || undefined,
      };
    } catch (error) {
      try {
        const lastKnown = await Location.getLastKnownPositionAsync();
        if (lastKnown) {
          return {
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
            speed: lastKnown.coords.speed || undefined,
            heading: lastKnown.coords.heading || undefined,
            accuracy: lastKnown.coords.accuracy || undefined,
          };
        }
      } catch (fallbackError) {
        console.error('Error getting last known location:', fallbackError);
      }

      console.error('Error getting current location:', error);
      return null;
    }
  }

  /**
   * Track location for an active order (called every 3 minutes)
   */
  async trackLocation(orderId: string, locationData: LocationData): Promise<void> {
    try {
      await apiService.post(API_ENDPOINTS.LOCATION_TRACKING.TRACK, {
        orderId,
        ...locationData,
      });
    } catch (error) {
      console.error('Error tracking location:', error);
      throw error;
    }
  }

  /**
   * Update driver's current location (not tied to an order)
   */
  async updateDriverLocation(locationData: LocationData): Promise<void> {
    try {
      await apiService.post(API_ENDPOINTS.LOCATION_TRACKING.DRIVER_UPDATE, locationData);
    } catch (error) {
      console.error('Error updating driver location:', error);
      throw error;
    }
  }

  /**
   * Get all location points for an order
   */
  async getOrderLocations(orderId: string): Promise<DriverLocation[]> {
    try {
      const response = await apiService.get<DriverLocation[]>(
        API_ENDPOINTS.LOCATION_TRACKING.ORDER_LOCATIONS(orderId)
      );
      return response;
    } catch (error) {
      console.error('Error fetching order locations:', error);
      return [];
    }
  }

  /**
   * Start automatic location tracking for an order (every 3 minutes)
   */
  startOrderTracking(orderId: string): void {
    // Stop any existing tracking
    this.stopOrderTracking();

    this.currentOrderId = orderId;

    // Track immediately
    this.trackCurrentLocation(orderId);

    // Set up interval to track every 3 minutes (180000ms)
    this.trackingInterval = setInterval(() => {
      this.trackCurrentLocation(orderId);
    }, 180000); // 3 minutes

    console.log(`Started location tracking for order ${orderId}`);
  }

  /**
   * Stop automatic location tracking
   */
  stopOrderTracking(): void {
    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
      this.trackingInterval = null;
      this.currentOrderId = null;
      console.log('Stopped location tracking');
    }
  }

  /**
   * Track current location for the active order
   */
  private async trackCurrentLocation(orderId: string): Promise<void> {
    try {
      const location = await this.getCurrentLocation();

      if (location) {
        await this.trackLocation(orderId, location);
        console.log(`Location tracked for order ${orderId}:`, location);
      }
    } catch (error) {
      console.error('Error tracking current location:', error);
    }
  }

  /**
   * Check if currently tracking an order
   */
  isTracking(): boolean {
    return this.trackingInterval !== null;
  }

  /**
   * Get current tracking order ID
   */
  getCurrentOrderId(): string | null {
    return this.currentOrderId;
  }
}

export const locationTrackingService = new LocationTrackingService();
