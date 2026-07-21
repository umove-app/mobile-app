/**
 * UMove Mobile App - Order Service
 * Handles order creation, tracking, and management
 */

import { apiService } from './api.service';
import { API_ENDPOINTS } from '../config/api.config';
import type { Order, CreateOrderRequest, OrderStatus } from '../types/api.types';

class OrderService {
  /**
   * Create a new order
   */
  async createOrder(data: CreateOrderRequest): Promise<Order> {
    const response = await apiService.post<Order>(
      API_ENDPOINTS.ORDERS.CREATE,
      data
    );
    return response;
  }

  /**
   * Get all orders for current user
   */
  async getOrders(params?: {
    page?: number;
    limit?: number;
    status?: OrderStatus;
  }): Promise<{
    orders: Order[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const response = await apiService.get<{
      data: Order[];
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>(API_ENDPOINTS.ORDERS.GET_ALL, { params });
    return {
      orders: response.data,
      total: response.meta.total,
      page: response.meta.page,
      limit: response.meta.limit,
      totalPages: response.meta.totalPages,
    };
  }

  /**
   * Get a single order by ID
   */
  async getOrder(id: string): Promise<Order> {
    const response = await apiService.get<Order>(
      API_ENDPOINTS.ORDERS.GET_ONE(id)
    );
    return response;
  }

  /**
   * Cancel an order
   */
  async cancelOrder(id: string, reason?: string): Promise<Order> {
    // The backend requires a non-empty reason string; never send an empty one.
    const response = await apiService.post<Order>(
      API_ENDPOINTS.ORDERS.CANCEL(id),
      { reason: reason?.trim() || 'Cancelled by customer' }
    );
    return response;
  }

  /**
   * Track an order
   */
  async trackOrder(id: string): Promise<{
    order: Order;
    driverLocation?: { latitude: number; longitude: number };
    estimatedArrival?: string;
  }> {
    const response = await apiService.get<{
      order: Order;
      driverLocation?: { latitude: number; longitude: number };
      estimatedArrival?: string;
    }>(API_ENDPOINTS.ORDERS.TRACK(id));
    return response;
  }

  /**
   * Get available vehicles near a location
   */
  async getAvailableVehicles(params: {
    latitude: number;
    longitude: number;
    vehicleTypeId?: string;
    radius?: number; // in kilometers
  }): Promise<
    Array<{
      id: string;
      vehicleType: string;
      driverId: string;
      driverName: string;
      location: { latitude: number; longitude: number };
      distance: number; // in meters
      estimatedArrival: number; // in minutes
      rating: number;
    }>
  > {
    const response = await apiService.get<
      Array<{
        id: string;
        vehicleType: string;
        driverId: string;
        driverName: string;
        location: { latitude: number; longitude: number };
        distance: number;
        estimatedArrival: number;
        rating: number;
      }>
    >('/vehicles/available', { params });
    return response;
  }

  /**
   * Get a fare quote for a trip.
   *
   * Calls the backend POST /quotes endpoint. The backend keys pricing off the
   * vehicle type NAME (e.g. "Sedan") and the user's country, and returns a
   * QuoteResponseDto. This method maps that response into the shape the
   * vehicle-selection screen consumes.
   */
  async getPriceQuote(params: {
    pickupLatitude: number;
    pickupLongitude: number;
    deliveryLatitude: number;
    deliveryLongitude: number;
    vehicleType: string;
    country?: string;
    promoCode?: string;
  }): Promise<{
    basePrice: number;
    distance: number; // in kilometers
    duration: number; // in minutes
    totalPrice: number;
    estimatedPrice: number;
    priceBreakdown: {
      baseFare: number;
      distanceFare: number;
      timeFare: number;
      surcharge?: number;
    };
  }> {
    const response = await apiService.post<{
      subtotal: number;
      vat: number;
      vatRate: number;
      discount: number;
      promoCode: string | null;
      total: number;
      currency: string;
      estimatedDistance: number;
      distanceUnit: string;
      estimatedDuration: number;
      breakdown: {
        baseFare: number;
        distanceFare: number;
        totalBeforeVAT: number;
      };
    }>(API_ENDPOINTS.QUOTES.CALCULATE, {
      pickupLatitude: params.pickupLatitude,
      pickupLongitude: params.pickupLongitude,
      destinationLatitude: params.deliveryLatitude,
      destinationLongitude: params.deliveryLongitude,
      vehicleType: params.vehicleType,
      country: params.country || 'Nigeria',
      promoCode: params.promoCode,
    });

    return {
      basePrice: response.breakdown?.baseFare ?? 0,
      distance: response.estimatedDistance,
      duration: response.estimatedDuration,
      totalPrice: response.total,
      estimatedPrice: response.total,
      priceBreakdown: {
        baseFare: response.breakdown?.baseFare ?? 0,
        distanceFare: response.breakdown?.distanceFare ?? 0,
        timeFare: 0,
      },
    };
  }

  /**
   * Get vehicle types
   */
  async getVehicleTypes(): Promise<
    Array<{
      id: string;
      name: string;
      description: string;
      capacity: number;
      pricePerKm: number;
      baseFare: number;
      image?: string;
    }>
  > {
    const response = await apiService.get<
      Array<{
        id: string;
        name: string;
        description: string;
        capacity: number;
        pricePerKm: number;
        baseFare: number;
        image?: string;
      }>
    >(API_ENDPOINTS.VEHICLES.GET_TYPES);
    return response;
  }

  /**
   * Get order history for current user
   */
  async getOrderHistory(params?: {
    page?: number;
    limit?: number;
  }): Promise<Order[]> {
    const response = await apiService.get<{
      data: Order[];
      meta: { total: number; page: number; limit: number; totalPages: number };
    }>(API_ENDPOINTS.ORDERS.GET_ALL, { params });
    return response.data;
  }
}

export const orderService = new OrderService();
