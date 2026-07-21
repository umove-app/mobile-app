/**
 * UMove Mobile App - App Rating Service
 * Handles app rating and feedback submission
 */

import { apiService } from './api.service';
import { API_ENDPOINTS } from '../config/api.config';
import { CreateAppRatingRequest, AppRating } from '../types/api.types';

type AppRatingResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

class AppRatingService {
  /**
   * Submit app rating
   */
  async submitRating(data: CreateAppRatingRequest): Promise<AppRating> {
    const response = await apiService.post<AppRatingResponse<AppRating>>(
      API_ENDPOINTS.APP_RATINGS.CREATE,
      data
    );
    return response.data;
  }

  /**
   * Get my ratings history
   */
  async getMyRatings(): Promise<AppRating[]> {
    const response = await apiService.get<AppRatingResponse<AppRating[]>>(
      API_ENDPOINTS.APP_RATINGS.MY_RATINGS
    );
    return response.data;
  }

  /**
   * Get average app rating
   */
  async getAverageRating(): Promise<{
    averageRating: number;
    totalRatings: number;
  }> {
    const response = await apiService.get<
      AppRatingResponse<{ averageRating: number; totalRatings: number }>
    >(API_ENDPOINTS.APP_RATINGS.AVERAGE);
    return response.data;
  }
}

export const appRatingService = new AppRatingService();
