/**
 * UMove Mobile App - Driver Order Service
 * Handles all driver-specific order operations
 */

import { apiService } from './api.service';
import { API_ENDPOINTS } from '../config/api.config';
import { Order, OrderStatus } from '../types/api.types';

class DriverOrderService {
  /**
   * Get available orders nearby for driver
   */
  async getAvailableOrders(): Promise<Order[]> {
    const response = await apiService.get<Order[]>(API_ENDPOINTS.ORDERS.DRIVER_AVAILABLE);
    return response;
  }

  /**
   * Get driver's orders (all or filtered by status)
   */
  async getDriverOrders(status?: OrderStatus): Promise<Order[]> {
    const response = await apiService.get<Order[]>(
      API_ENDPOINTS.ORDERS.DRIVER_MY_ORDERS,
      status ? { params: { status } } : undefined
    );
    return response;
  }

  /**
   * Get driver's currently active order
   */
  async getActiveOrder(): Promise<Order | null> {
    try {
      const response = await apiService.get<Order>(API_ENDPOINTS.ORDERS.DRIVER_ACTIVE);
      return response;
    } catch (error: any) {
      // If no active order, return null
      if (error.status === 404) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Get a single order by ID for driver
   */
  async getOrderById(orderId: string): Promise<Order> {
    const response = await apiService.get<Order>(API_ENDPOINTS.ORDERS.GET_ONE(orderId));
    return response;
  }

  /**
   * Accept an order
   */
  async acceptOrder(orderId: string): Promise<Order> {
    const response = await apiService.post<Order>(
      API_ENDPOINTS.ORDERS.ACCEPT(orderId),
      {}
    );
    return response;
  }

  /**
   * Decline an order
   */
  async declineOrder(orderId: string, reason?: string): Promise<{ success: boolean; message: string }> {
    const response = await apiService.post<{ success: boolean; message: string }>(
      API_ENDPOINTS.ORDERS.DECLINE(orderId),
      { reason }
    );
    return response;
  }

  /**
   * Update order status
   */
  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
    const response = await apiService.patch<Order>(
      API_ENDPOINTS.ORDERS.UPDATE_STATUS(orderId),
      { status }
    );
    return response;
  }

  /**
   * Mark driver en route to pickup
   */
  async startToPickup(orderId: string): Promise<Order> {
    return this.updateOrderStatus(orderId, OrderStatus.EN_ROUTE_TO_PICKUP);
  }

  /**
   * Mark driver arrived at pickup
   */
  async arriveAtPickup(orderId: string): Promise<Order> {
    return this.updateOrderStatus(orderId, OrderStatus.ARRIVED_AT_PICKUP);
  }

  /**
   * Mark order picked up
   */
  async pickupOrder(orderId: string): Promise<Order> {
    return this.updateOrderStatus(orderId, OrderStatus.PICKED_UP);
  }

  /**
   * Mark driver en route to dropoff
   */
  async startToDropoff(orderId: string): Promise<Order> {
    return this.updateOrderStatus(orderId, OrderStatus.EN_ROUTE_TO_DROPOFF);
  }

  /**
   * Mark order delivered
   */
  async deliverOrder(orderId: string): Promise<Order> {
    return this.updateOrderStatus(orderId, OrderStatus.DELIVERED);
  }

  /**
   * Complete order
   */
  async completeOrder(orderId: string): Promise<Order> {
    return this.updateOrderStatus(orderId, OrderStatus.COMPLETED);
  }
}

export const driverOrderService = new DriverOrderService();
