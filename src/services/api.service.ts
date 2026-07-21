/**
 * UMove Mobile App - API Service
 * Production-grade HTTP client with interceptors, error handling, and retries
 */

import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  API_BASE_URL,
  API_TIMEOUT,
  DEFAULT_HEADERS,
  STORAGE_KEYS,
  HTTP_STATUS,
} from '../config/api.config';
import { findWorkingApiUrl, getApiBaseUrls } from '../config/api-urls.config';
import type { ApiError } from '../types/api.types';
import { tokenStorage } from './token-storage';

const WORKING_URL_KEY = 'umove_working_api_url';

class ApiService {
  private client: AxiosInstance;
  private isRefreshing = false;
  private refreshSubscribers: ((token: string) => void)[] = [];
  private hasTestedUrls = false;
  private fallbackUrls: string[] = [];

  constructor() {
    // Start with the default URL
    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: API_TIMEOUT,
      headers: DEFAULT_HEADERS,
    });

    this.fallbackUrls = getApiBaseUrls();
    this.setupInterceptors();
    this.initializeWorkingUrl();
  }

  /**
   * Initialize with a previously working URL or test to find one
   */
  private async initializeWorkingUrl() {
    try {
      const preferredUrl = this.fallbackUrls[0];
      const cachedUrl = await AsyncStorage.getItem(WORKING_URL_KEY);

      // Only trust the cache when it still matches the configured (preferred)
      // URL. A cache that points at a non-preferred fallback (e.g. a stale
      // "localhost" from a previous run) must NOT override the URL configured
      // in .env — otherwise changing EXPO_PUBLIC_API_BASE_URL_DEV has no effect.
      if (cachedUrl && cachedUrl === preferredUrl) {
        console.log('[API Service] Using cached working URL:', cachedUrl);
        this.client.defaults.baseURL = cachedUrl;
        this.hasTestedUrls = true;
        return;
      }

      if (cachedUrl && cachedUrl !== preferredUrl) {
        // Drop the stale cache and start from the configured URL.
        console.log('[API Service] Ignoring stale cached URL:', cachedUrl);
        await AsyncStorage.removeItem(WORKING_URL_KEY);
        this.client.defaults.baseURL = preferredUrl;
      }

      // Test URLs (configured URL first) in the background.
      if (!this.hasTestedUrls) {
        this.testAndSetWorkingUrl();
      }
    } catch (error) {
      console.error('[API Service] Error loading cached URL:', error);
    }
  }

  /**
   * Test URLs and set the working one
   */
  private async testAndSetWorkingUrl() {
    if (this.hasTestedUrls) return;

    this.hasTestedUrls = true;
    console.log('[API Service] Testing API URLs in background...');

    try {
      const workingUrl = await findWorkingApiUrl();
      if (workingUrl !== this.client.defaults.baseURL) {
        console.log('[API Service] Switching to working URL:', workingUrl);
        this.client.defaults.baseURL = workingUrl;
        await AsyncStorage.setItem(WORKING_URL_KEY, workingUrl);
      }
    } catch (error) {
      console.error('[API Service] Error testing URLs:', error);
    }
  }

  /**
   * Try the next fallback URL
   */
  private async tryNextFallbackUrl(): Promise<boolean> {
    const currentUrl = this.client.defaults.baseURL || '';
    const currentIndex = this.fallbackUrls.indexOf(currentUrl);

    if (currentIndex === -1 || currentIndex >= this.fallbackUrls.length - 1) {
      return false; // No more fallbacks
    }

    const nextUrl = this.fallbackUrls[currentIndex + 1];
    console.log('[API Service] Trying fallback URL:', nextUrl);
    this.client.defaults.baseURL = nextUrl;
    await AsyncStorage.setItem(WORKING_URL_KEY, nextUrl);

    return true;
  }

  /**
   * Force retry with all fallback URLs
   */
  public async retryWithFallbacks<T>(
    requestFn: () => Promise<T>,
    maxAttempts: number = 3
  ): Promise<T> {
    let lastError: any;

    for (let attempt = 0; attempt < maxAttempts && attempt < this.fallbackUrls.length; attempt++) {
      try {
        console.log(`[API Service] Attempt ${attempt + 1}/${maxAttempts} with URL: ${this.client.defaults.baseURL}`);
        return await requestFn();
      } catch (error: any) {
        lastError = error;
        console.error(`[API Service] Attempt ${attempt + 1} failed:`, error.message);

        // If it's a network error, try the next URL
        if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
          const hasNext = await this.tryNextFallbackUrl();
          if (!hasNext) {
            console.error('[API Service] No more fallback URLs to try');
            break;
          }
        } else {
          // If it's not a network error, don't retry
          throw error;
        }
      }
    }

    throw lastError;
  }

  private setupInterceptors() {
    // Request Interceptor - Add auth token
    this.client.interceptors.request.use(
      async (config) => {
        const token = await tokenStorage.getAccessToken();
        if (token && config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        // Log request details for debugging
        if (__DEV__) {
          console.log('[API Request]', {
            method: config.method?.toUpperCase(),
            url: `${config.baseURL}${config.url}`,
            data: config.data,
          });
        }

        return config;
      },
      (error) => {
        console.error('[API Request Error]', error);
        return Promise.reject(error);
      }
    );

    // Response Interceptor - Handle errors and token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError<ApiError>) => {
        const originalRequest = error.config as AxiosRequestConfig & {
          _retry?: boolean;
        };

        // Handle 401 Unauthorized - Token expired
        if (
          error.response?.status === HTTP_STATUS.UNAUTHORIZED &&
          originalRequest &&
          !originalRequest._retry
        ) {
          if (this.isRefreshing) {
            // Wait for token refresh
            return new Promise((resolve) => {
              this.refreshSubscribers.push((token: string) => {
                if (originalRequest.headers) {
                  originalRequest.headers.Authorization = `Bearer ${token}`;
                }
                resolve(this.client(originalRequest));
              });
            });
          }

          originalRequest._retry = true;
          this.isRefreshing = true;

          try {
            const refreshToken = await tokenStorage.getRefreshToken();

            if (!refreshToken) {
              throw new Error('No refresh token available');
            }

            const response = await this.client.post('/auth/refresh', {
              refreshToken,
            });

            const { accessToken } = response.data;

            await tokenStorage.setAccessToken(accessToken);

            // Retry all queued requests with new token
            this.refreshSubscribers.forEach((callback) =>
              callback(accessToken)
            );
            this.refreshSubscribers = [];

            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            }

            return this.client(originalRequest);
          } catch (refreshError) {
            // Refresh failed - clear tokens and redirect to login
            await this.clearAuthTokens();
            this.refreshSubscribers = [];
            return Promise.reject(refreshError);
          } finally {
            this.isRefreshing = false;
          }
        }

        return Promise.reject(this.handleError(error));
      }
    );
  }

  private handleError(error: AxiosError<ApiError>): Error {
    // Log detailed error info for debugging
    if (__DEV__) {
      console.error('[API Error Details]', {
        message: error.message,
        code: error.code,
        hasResponse: !!error.response,
        hasRequest: !!error.request,
        requestUrl: error.config?.url,
        baseURL: error.config?.baseURL,
      });
    }

    const status = error.response?.status;
    const code = error.code;

    if (error.response) {
      // Server responded with error
      const { data } = error.response;
      const message = data?.message || 'An error occurred';
      const err = new Error(message) as Error & { status?: number; code?: string };
      err.status = status;
      err.code = code;
      return err;
    } else if (error.request) {
      // Request made but no response
      const detailedMessage = __DEV__
        ? `No response from server at ${error.config?.baseURL}${error.config?.url}. Error: ${error.code || error.message}. Please check your connection and ensure the backend server is running.`
        : 'No response from server. Please check your connection.';
      const err = new Error(detailedMessage) as Error & { status?: number; code?: string };
      err.status = status;
      err.code = code;
      return err;
    } else {
      // Request setup error
      const err = new Error(error.message || 'An unexpected error occurred') as Error & {
        status?: number;
        code?: string;
      };
      err.status = status;
      err.code = code;
      return err;
    }
  }

  private async clearAuthTokens() {
    await tokenStorage.clearTokens();
    await AsyncStorage.removeItem(STORAGE_KEYS.USER_DATA);
  }

  // ==================== Generic HTTP Methods ====================

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  async post<T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }

  async put<T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await this.client.put<T>(url, data, config);
    return response.data;
  }

  async patch<T>(
    url: string,
    data?: any,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const response = await this.client.patch<T>(url, data, config);
    return response.data;
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.delete<T>(url, config);
    return response.data;
  }

  // ==================== File Upload ====================

  async upload<T>(
    url: string,
    formData: FormData,
    onUploadProgress?: (progress: number) => void
  ): Promise<T> {
    const response = await this.client.post<T>(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onUploadProgress && progressEvent.total) {
          const progress = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          );
          onUploadProgress(progress);
        }
      },
    });
    return response.data;
  }

  // ==================== Raw Client Access ====================

  getClient(): AxiosInstance {
    return this.client;
  }
}

// Export singleton instance
export const apiService = new ApiService();
export default apiService;
