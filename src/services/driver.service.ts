/**
 * UMove Mobile App - Driver Service
 * Handles driver availability updates
 */

import { apiService } from './api.service';
import { API_ENDPOINTS } from '../config/api.config';
import { DriverAvailabilityStatus } from '../types/api.types';

interface AvailabilityResponse {
  message: string;
  status: DriverAvailabilityStatus;
}

class DriverService {
  async updateAvailability(status: DriverAvailabilityStatus): Promise<AvailabilityResponse> {
    const response = await apiService.patch<AvailabilityResponse>(
      API_ENDPOINTS.DRIVER.AVAILABILITY,
      { status }
    );
    return response;
  }
}

export const driverService = new DriverService();
