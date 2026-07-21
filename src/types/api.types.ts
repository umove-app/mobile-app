/**
 * UMove Mobile App - API Type Definitions
 * Production-grade TypeScript types matching backend API
 */

// ==================== ENUMS ====================

export enum UserRole {
  CUSTOMER = 'CUSTOMER',
  DRIVER = 'DRIVER',
  ADMIN = 'ADMIN',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
  PENDING_VERIFICATION = 'PENDING_VERIFICATION',
}

export enum DriverAvailabilityStatus {
  ONLINE = 'ONLINE',
  OFFLINE = 'OFFLINE',
  ON_TRIP = 'ON_TRIP',
}

export enum OrderType {
  MOVE_TRANSPORT = 'MOVE_TRANSPORT',
  PARCEL_DELIVERY = 'PARCEL_DELIVERY',
  PASSENGER = 'PASSENGER',
  GOODS = 'GOODS',
}

export enum OrderStatus {
  PENDING = 'PENDING',
  CREATED = 'CREATED',
  ASSIGNED = 'ASSIGNED',
  ACCEPTED = 'ACCEPTED',
  DRIVER_ASSIGNED = 'DRIVER_ASSIGNED',
  EN_ROUTE_TO_PICKUP = 'EN_ROUTE_TO_PICKUP',
  ARRIVED_AT_PICKUP = 'ARRIVED_AT_PICKUP',
  PICKED_UP = 'PICKED_UP',
  STARTED = 'STARTED',
  EN_ROUTE_TO_DROPOFF = 'EN_ROUTE_TO_DROPOFF',
  DELIVERED = 'DELIVERED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  FAILED = 'FAILED',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
  CANCELLED = 'CANCELLED',
}

// ==================== USER TYPES ====================

export interface User {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  phoneNumber: string;
  role: UserRole;
  status: UserStatus;
  country: string;
  currency: string;
  profilePicture?: string;
  defaultAddress?: string;
  defaultLatitude?: number;
  defaultLongitude?: number;
  isActive: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  lastLoginAt?: string;
  fcmToken?: string;
  createdAt: string;
  updatedAt: string;
}

// ==================== AUTH TYPES ====================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  phone?: string;
  password: string;
  country?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  isNewUser?: boolean;
  user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
  };
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

// ==================== OTP TYPES (Backend API - Termii handled server-side) ====================

export interface SendOTPRequest {
  phone: string;
}

export interface SendOTPResponse {
  success: boolean;
  message: string;
  pinId?: string;
  expiresIn?: number; // Expiry time in seconds (default 600 = 10 minutes)
}

export interface VerifyOTPRequest {
  phone: string;
  pinId: string;
  otp: string;
}

export interface VerifyOTPResponse {
  success: boolean;
  message: string;
  verified: boolean;
}

// ==================== PROFILE TYPES ====================

export interface UpdateProfileRequest {
  name?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: UserRole;
  phone?: string;
  defaultAddress?: string;
  defaultLatitude?: number;
  defaultLongitude?: number;
  profilePicture?: string;
  notificationPreferences?: Record<string, any>;
}

export interface UpdateFCMTokenRequest {
  fcmToken: string;
}

// ==================== ORDER TYPES ====================

export interface CreateOrderRequest {
  orderType: OrderType;
  pickupAddress: string;
  pickupLatitude: number;
  pickupLongitude: number;
  pickupPhone?: string;
  pickupNotes?: string;
  destinationAddress: string;
  destinationLatitude: number;
  destinationLongitude: number;
  destinationPhone?: string;
  destinationNotes?: string;
  vehicleType: string;
  scheduledAt?: string;
  paymentMode?: OrderPaymentMode;
  promoCode?: string;
  preferredDriverId?: string;
}

export enum OrderPaymentMode {
  PREPAID = 'PREPAID',
  PAY_ON_DELIVERY = 'PAY_ON_DELIVERY',
}

export interface Order {
  id: string;
  customerId: string;
  driverId?: string;
  vehicleId?: string;
  orderType: OrderType;
  status: OrderStatus;

  // Pickup
  pickupAddress: string;
  pickupLatitude: number;
  pickupLongitude: number;
  pickupPhone?: string;
  pickupNotes?: string;

  // Destination
  destinationAddress: string;
  destinationLatitude: number;
  destinationLongitude: number;
  destinationPhone?: string;
  destinationNotes?: string;

  // Vehicle & Pricing
  vehicleType: string;
  estimatedDistance?: number;
  actualDistance?: number;
  distanceUnit: string;
  estimatedDuration?: number;
  actualDuration?: number;

  // Pricing
  subtotal: number;
  vat: number;
  vatRate: number;
  discount: number;
  promoCode?: string;
  total: number;
  currency: string;

  // Timestamps
  scheduledAt?: string;
  assignedAt?: string;
  acceptedAt?: string;
  arrivedAtPickupAt?: string;
  pickedUpAt?: string;
  startedAt?: string;
  arrivedAtDestinationAt?: string;
  deliveredAt?: string;
  completedAt?: string;
  cancelledAt?: string;

  // Relations
  customer?: User;
  driver?: User;
  payment?: Payment;

  createdAt: string;
  updatedAt: string;
}

// ==================== VEHICLE TYPES ====================

export interface VehicleType {
  id: string;
  name: string;
  description: string;
  iconUrl?: string;
  baseFare: number;
  perKmRate: number;
  perMinuteRate: number;
  minimumFare: number;
  maxCapacity: number;
  capacityUnit: string;
  currency: string;
  country: string;
  isActive: boolean;
}

export interface PriceQuoteRequest {
  pickupLatitude: number;
  pickupLongitude: number;
  destinationLatitude: number;
  destinationLongitude: number;
  vehicleType: string;
  country?: string;
  promoCode?: string;
}

export interface PriceQuote {
  vehicleType: string;
  estimatedDistance: number;
  estimatedDuration: number;
  distanceUnit: string;
  baseFare: number;
  distanceFare: number;
  subtotal: number;
  vat: number;
  vatRate: number;
  discount: number;
  promoCode?: string;
  total: number;
  currency: string;
  breakdown: {
    baseFare: number;
    distanceFare: number;
    subtotal: number;
    vat: number;
    discount: number;
    total: number;
  };
}

// ==================== PAYMENT TYPES ====================

export interface Payment {
  id: string;
  orderId: string;
  provider: 'PAYSTACK' | 'STRIPE';
  status: PaymentStatus;
  amount: number;
  currency: string;
  reference: string;
  providerReference?: string;
  authorizationUrl?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface InitiatePaymentRequest {
  orderId: string;
}

export interface InitiatePaymentResponse {
  payment: Payment;
  authorizationUrl: string;
}

// ==================== NOTIFICATION TYPES ====================

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, any>;
  status: 'PENDING' | 'SENT' | 'FAILED' | 'READ';
  readAt?: string;
  createdAt: string;
}

// ==================== API RESPONSE TYPES ====================

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  statusCode: number;
  message: string;
  error: string;
}

// ==================== QUERY PARAMS ====================

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface OrderQueryParams extends PaginationParams {
  status?: OrderStatus;
}

// ==================== APP RATING TYPES ====================

export interface CreateAppRatingRequest {
  rating: number; // 1-5
  comment?: string;
  easeOfUse?: number; // 1-5
  features?: number; // 1-5
  performance?: number; // 1-5
  design?: number; // 1-5
  platform?: string;
  appVersion?: string;
  deviceModel?: string;
}

export interface AppRating {
  id: string;
  userId: string;
  rating: number;
  comment?: string;
  easeOfUse?: number;
  features?: number;
  performance?: number;
  design?: number;
  platform: string;
  appVersion?: string;
  deviceModel?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}
