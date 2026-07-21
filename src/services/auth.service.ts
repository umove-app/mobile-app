/**
 * UMove Mobile App - Authentication Service
 * Handles login, registration, OTP verification via backend API
 * The backend handles Termii integration - mobile app only talks to backend
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import apiService from './api.service';
import { API_ENDPOINTS, STORAGE_KEYS } from '../config/api.config';
import { tokenStorage } from './token-storage';
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  SendOTPResponse,
  VerifyOTPResponse,
  User,
  UpdateProfileRequest,
} from '../types/api.types';

class AuthService {
  // ==================== Phone OTP Methods (via Backend API) ====================

  /**
   * Send OTP to customer phone number via backend
   * Backend handles Termii integration
   */
  async sendOTP(phoneNumber: string): Promise<SendOTPResponse> {
    try {
      console.log('[AuthService] Sending OTP request to:', API_ENDPOINTS.AUTH.CUSTOMER_SEND_OTP);
      console.log('[AuthService] Phone number:', phoneNumber);

      // Use retry mechanism with fallback URLs
      const response = await apiService.retryWithFallbacks(async () => {
        return await apiService.post<SendOTPResponse>(
          API_ENDPOINTS.AUTH.CUSTOMER_SEND_OTP,
          { phone: phoneNumber }
        );
      });

      console.log('[AuthService] OTP response received:', response);

      // Store phone number for later use
      await AsyncStorage.setItem(STORAGE_KEYS.PHONE_NUMBER, phoneNumber);

      return {
        success: response.success,
        message: response.message,
        pinId: response.pinId,
        expiresIn: response.expiresIn || 600,
      };
    } catch (error: any) {
      console.error('[AuthService] Send OTP Error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        endpoint: API_ENDPOINTS.AUTH.CUSTOMER_SEND_OTP,
      });

      // Try native fetch as last resort fallback
      console.log('[AuthService] Attempting final fallback with native fetch...');
      try {
        const fallbackResponse = await this.sendOTPWithFetch(phoneNumber);
        return fallbackResponse;
      } catch (fallbackError) {
        console.error('[AuthService] All attempts failed:', fallbackError);
      }

      throw new Error(
        error.response?.data?.message || error.message || 'Failed to send OTP. Please try again.'
      );
    }
  }

  /**
   * Fallback method using native fetch instead of axios
   */
  private async sendOTPWithFetch(phoneNumber: string): Promise<SendOTPResponse> {
    const fullUrl = `${apiService.getClient().defaults.baseURL}${API_ENDPOINTS.AUTH.CUSTOMER_SEND_OTP}`;

    console.log('[AuthService] Fetch URL:', fullUrl);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch(fullUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ phone: phoneNumber }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json();
      console.log('[AuthService] Fetch response:', { status: response.status, data });

      if (!response.ok) {
        throw new Error(data.message || `HTTP ${response.status}`);
      }

      // Store phone number for later use
      await AsyncStorage.setItem(STORAGE_KEYS.PHONE_NUMBER, phoneNumber);

      return {
        success: data.success,
        message: data.message,
        pinId: data.pinId,
        expiresIn: data.expiresIn || 600,
      };
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error('Request timed out. Please check your connection.');
      }
      throw error;
    }
  }

  /**
   * Send OTP to driver phone number via backend
   */
  async sendDriverOTP(phoneNumber: string): Promise<SendOTPResponse> {
    try {
      const response = await apiService.post<SendOTPResponse>(
        API_ENDPOINTS.AUTH.DRIVER_SEND_OTP,
        { phone: phoneNumber }
      );

      await AsyncStorage.setItem(STORAGE_KEYS.PHONE_NUMBER, phoneNumber);

      return {
        success: response.success,
        message: response.message,
        pinId: response.pinId,
        expiresIn: response.expiresIn || 600,
      };
    } catch (error: any) {
      console.error('Send Driver OTP Error:', error.response?.data || error.message);
      throw new Error(
        error.response?.data?.message || 'Failed to send OTP. Please try again.'
      );
    }
  }

  /**
   * Verify OTP and authenticate customer via backend
   * Backend verifies with Termii and returns auth tokens
   * This handles both login (existing users) and registration (new users)
   */
  async verifyOTPAndLogin(
    phoneNumber: string,
    pinId: string,
    otp: string
  ): Promise<AuthResponse> {
    try {
      const response = await apiService.post<AuthResponse>(
        API_ENDPOINTS.AUTH.CUSTOMER_VERIFY_OTP,
        {
          phone: phoneNumber,
          pinId,
          otp,
        }
      );

      // Store auth data
      await this.storeAuthData(response);

      return response;
    } catch (error: any) {
      console.error('Verify OTP Error:', error.response?.data || error.message);
      throw new Error(
        error.response?.data?.message || 'Invalid OTP code. Please try again.'
      );
    }
  }

  /**
   * Verify OTP and authenticate driver via backend
   */
  async verifyDriverOTPAndLogin(
    phoneNumber: string,
    pinId: string,
    otp: string
  ): Promise<AuthResponse> {
    try {
      const response = await apiService.post<AuthResponse>(
        API_ENDPOINTS.AUTH.DRIVER_VERIFY_OTP,
        {
          phone: phoneNumber,
          pinId,
          otp,
        }
      );

      await this.storeAuthData(response);

      return response;
    } catch (error: any) {
      console.error('Verify Driver OTP Error:', error.response?.data || error.message);
      throw new Error(
        error.response?.data?.message || 'Invalid OTP code. Please try again.'
      );
    }
  }

  // ==================== Legacy Email/Password Methods ====================

  /**
   * Register new customer with email/password
   * @deprecated Use OTP-based authentication instead
   */
  async register(data: RegisterRequest): Promise<AuthResponse> {
    try {
      const response = await apiService.post<AuthResponse>(
        API_ENDPOINTS.AUTH.CUSTOMER_REGISTER,
        data
      );

      await this.storeAuthData(response);

      return response;
    } catch (error: any) {
      console.error('Registration Error:', error);
      throw new Error(error.message || 'Registration failed. Please try again.');
    }
  }

  /**
   * Login customer with email/password
   * @deprecated Use OTP-based authentication instead
   */
  async login(data: LoginRequest): Promise<AuthResponse> {
    try {
      const response = await apiService.post<AuthResponse>(
        API_ENDPOINTS.AUTH.CUSTOMER_LOGIN,
        data
      );

      await this.storeAuthData(response);

      return response;
    } catch (error: any) {
      console.error('Login Error:', error);
      throw new Error(error.message || 'Login failed. Please check your credentials.');
    }
  }

  // ==================== Token Management ====================

  /**
   * Refresh access token
   */
  async refreshToken(): Promise<AuthResponse> {
    try {
      const refreshToken = await tokenStorage.getRefreshToken();

      if (!refreshToken) {
        throw new Error('No refresh token available');
      }

      const response = await apiService.post<AuthResponse>(
        API_ENDPOINTS.AUTH.REFRESH_TOKEN,
        { refreshToken }
      );

      await this.storeAuthData(response);

      return response;
    } catch (error: any) {
      console.error('Refresh Token Error:', error);
      await this.logout();
      throw new Error('Session expired. Please login again.');
    }
  }

  /**
   * Get stored access token
   */
  async getAccessToken(): Promise<string | null> {
    try {
      return await tokenStorage.getAccessToken();
    } catch (error) {
      console.error('Get Access Token Error:', error);
      return null;
    }
  }

  /**
   * Logout user
   */
  async logout(): Promise<void> {
    try {
      await apiService.post(API_ENDPOINTS.AUTH.LOGOUT, {});
    } catch (error) {
      console.error('Logout Error:', error);
    } finally {
      await tokenStorage.clearTokens();
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.USER_DATA,
        STORAGE_KEYS.PHONE_NUMBER,
      ]);
    }
  }

  // ==================== User Data Methods ====================

  /**
   * Get current authenticated user from API
   */
  async getCurrentUser(): Promise<User> {
    try {
      const response = await apiService.get<User>(API_ENDPOINTS.AUTH.ME);
      await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(response));
      return response;
    } catch (error: any) {
      console.error('Get Current User Error:', error);
      throw error;
    }
  }

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    const token = await tokenStorage.getAccessToken();
    return !!token;
  }

  /**
   * Get stored user data from local storage
   */
  async getStoredUserData(): Promise<User | null> {
    try {
      const userData = await AsyncStorage.getItem(STORAGE_KEYS.USER_DATA);
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Get Stored User Error:', error);
      return null;
    }
  }

  /**
   * Update user profile
   * If role changes, the backend returns new tokens which need to be stored
   */
  async updateProfile(data: UpdateProfileRequest): Promise<User> {
    try {
      const response = await apiService.patch<any>(API_ENDPOINTS.PROFILE.UPDATE, data);

      // Check if role changed and new tokens were returned
      if (response.accessToken && response.refreshToken) {
        console.log('[AuthService] Role changed, storing new tokens');
        await tokenStorage.setTokens(response.accessToken, response.refreshToken);

        // Extract user data without token fields
        const { accessToken, refreshToken, roleChanged, ...userData } = response;
        await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(userData));
        return userData as User;
      }

      await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(response));
      return response;
    } catch (error: any) {
      console.error('Update Profile Error:', error);
      throw error;
    }
  }

  // ==================== Helper Methods ====================

  /**
   * Store authentication data in local storage
   */
  private async storeAuthData(authResponse: AuthResponse): Promise<void> {
    await tokenStorage.setTokens(authResponse.accessToken, authResponse.refreshToken);
    await AsyncStorage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(authResponse.user));
  }
}

// Export singleton instance
export const authService = new AuthService();
export default authService;
