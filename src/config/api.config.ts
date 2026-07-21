/**
 * UMove Mobile App - API Configuration
 * Production-grade API setup with proper error handling
 */

import { Platform } from 'react-native';
import { getEnv, normalizeLocalhostUrl } from './env';

// API Base URL from environment variables
const defaultDevBaseUrl =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:4000/api/v1'
    : 'http://localhost:4000/api/v1';

const envUrl = getEnv('EXPO_PUBLIC_API_BASE_URL_DEV');
const API_BASE_URL_DEV = envUrl && envUrl.trim() !== ''
  ? normalizeLocalhostUrl(envUrl, defaultDevBaseUrl)
  : defaultDevBaseUrl;

const API_BASE_URL_PROD = getEnv('EXPO_PUBLIC_API_BASE_URL_PROD');
export const API_BASE_URL = __DEV__ ? API_BASE_URL_DEV : API_BASE_URL_PROD;

if (__DEV__) {
  console.log('[api] base url', API_BASE_URL);
}

// API Timeouts
export const API_TIMEOUT = 30000;  // 30 seconds
export const UPLOAD_TIMEOUT = 60000;  // 60 seconds for file uploads

// Retry Configuration
export const MAX_RETRIES = 3;
export const RETRY_DELAY = 1000;  // 1 second

// Token Storage Keys
export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'umove_access_token',
  REFRESH_TOKEN: 'umove_refresh_token',
  USER_DATA: 'umove_user_data',
  ONBOARDING_COMPLETED: 'umove_onboarding_completed',
  PHONE_NUMBER: 'umove_phone_number',
} as const;

// API Headers
export const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
};

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

// API Endpoints
export const API_ENDPOINTS = {
  // Authentication
  AUTH: {
    // OTP-based authentication (primary method)
    CUSTOMER_SEND_OTP: '/auth/customer/send-otp',
    CUSTOMER_VERIFY_OTP: '/auth/customer/verify-otp',
    DRIVER_SEND_OTP: '/auth/driver/send-otp',
    DRIVER_VERIFY_OTP: '/auth/driver/verify-otp',
    // Legacy email/password authentication
    CUSTOMER_REGISTER: '/auth/customer/register',
    CUSTOMER_LOGIN: '/auth/customer/login',
    DRIVER_REGISTER: '/auth/driver/register',
    DRIVER_LOGIN: '/auth/driver/login',
    // Token management
    REFRESH_TOKEN: '/auth/refresh',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
    // Social authentication
    GOOGLE: '/auth/google',
  },

  // Profile
  PROFILE: {
    GET: '/customer/profile',
    UPDATE: '/customer/profile',
    UPDATE_FCM_TOKEN: '/customer/fcm-token',
  },

  DRIVER: {
    AVAILABILITY: '/driver/availability',
  },

  // Orders
  ORDERS: {
    CREATE: '/orders',
    GET_ALL: '/orders',
    GET_ONE: (id: string) => `/orders/${id}`,
    CANCEL: (id: string) => `/orders/${id}/cancel`,
    TRACK: (id: string) => `/orders/${id}/track`,
    // Driver endpoints
    DRIVER_AVAILABLE: '/orders/driver/available',
    DRIVER_MY_ORDERS: '/orders/driver/my-orders',
    DRIVER_ACTIVE: '/orders/driver/active',
    ACCEPT: (id: string) => `/orders/${id}/accept`,
    DECLINE: (id: string) => `/orders/${id}/decline`,
    UPDATE_STATUS: (id: string) => `/orders/${id}/status`,
  },

  // Location Tracking
  LOCATION_TRACKING: {
    TRACK: '/location-tracking/track',
    ORDER_LOCATIONS: (orderId: string) => `/location-tracking/order/${orderId}`,
    DRIVER_UPDATE: '/location-tracking/driver/update',
    DRIVER_CURRENT: '/location-tracking/driver/current',
  },

  // Vehicles
  VEHICLES: {
    GET_TYPES: '/vehicles/types',
  },

  // Quotes / pricing
  QUOTES: {
    CALCULATE: '/quotes',
  },

  // Payments
  PAYMENTS: {
    INITIATE: '/payments/initiate',
    VERIFY: '/payments/verify',
  },

  // Notifications
  NOTIFICATIONS: {
    GET_ALL: '/notifications',
    MARK_READ: (id: string) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/read-all',
  },

  // Promos
  PROMOS: {
    VALIDATE: (code: string) => `/promos/code/${code}`,
  },

  // App Ratings
  APP_RATINGS: {
    CREATE: '/app-ratings',
    MY_RATINGS: '/app-ratings/my-ratings',
    AVERAGE: '/app-ratings/average',
  },
} as const;

// Environment check
export const isDevelopment = __DEV__;
export const isProduction = !__DEV__;
