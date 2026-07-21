/**
 * UMove Mobile App - WebSocket Service
 * Production-grade WebSocket implementation for real-time features
 */

import { io, Socket } from 'socket.io-client';
import { WEBSOCKET_URL, WS_EVENTS, WS_OPTIONS } from '../config/websocket.config';
import { authService } from './auth.service';

type EventCallback = (...args: any[]) => void;

class WebSocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private isConnecting = false;
  private eventListeners: Map<string, Set<EventCallback>> = new Map();

  /**
   * Initialize and connect to WebSocket server
   */
  async connect(): Promise<void> {
    if (this.socket?.connected || this.isConnecting) {
      console.log('WebSocket already connected or connecting');
      return;
    }

    this.isConnecting = true;

    try {
      // Get authentication token
      const token = await authService.getAccessToken();
      if (!token) {
        console.warn('WebSocket connection skipped: no authentication token available');
        this.isConnecting = false;
        return;
      }

      // Create socket connection
      this.socket = io(WEBSOCKET_URL, {
        ...WS_OPTIONS,
        auth: {
          token,
        },
      });

      this.setupEventHandlers();
      this.socket.connect();

      console.log('WebSocket connecting...');
    } catch (error) {
      console.error('WebSocket connection error:', error);
      this.isConnecting = false;
      throw error;
    }
  }

  /**
   * Setup core WebSocket event handlers
   */
  private setupEventHandlers(): void {
    if (!this.socket) return;

    // Connection successful
    this.socket.on(WS_EVENTS.CONNECT, () => {
      console.log('WebSocket connected');
      this.isConnecting = false;
      this.reconnectAttempts = 0;
      this.reattachEventListeners();
    });

    // Disconnection
    this.socket.on(WS_EVENTS.DISCONNECT, (reason) => {
      console.log('WebSocket disconnected:', reason);
      this.isConnecting = false;

      // Auto-reconnect unless disconnected by server
      if (reason === 'io server disconnect') {
        // Server disconnected, manual reconnection needed
        setTimeout(() => this.connect(), 1000);
      }
    });

    // Connection error
    this.socket.on(WS_EVENTS.ERROR, (error) => {
      console.error('WebSocket error:', error);
      this.isConnecting = false;
    });

    // Reconnection attempt
    this.socket.on(WS_EVENTS.RECONNECT, (attemptNumber) => {
      console.log('WebSocket reconnected after', attemptNumber, 'attempts');
      this.reconnectAttempts = 0;
    });
  }

  /**
   * Reattach all registered event listeners after reconnection
   */
  private reattachEventListeners(): void {
    this.eventListeners.forEach((callbacks, event) => {
      callbacks.forEach((callback) => {
        this.socket?.on(event, callback);
      });
    });
  }

  /**
   * Subscribe to a WebSocket event
   */
  on(event: string, callback: EventCallback): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(callback);

    // Attach to socket if connected
    if (this.socket?.connected) {
      this.socket.on(event, callback);
    }
  }

  /**
   * Unsubscribe from a WebSocket event
   */
  off(event: string, callback: EventCallback): void {
    const callbacks = this.eventListeners.get(event);
    if (callbacks) {
      callbacks.delete(callback);
      if (callbacks.size === 0) {
        this.eventListeners.delete(event);
      }
    }

    // Remove from socket if connected
    if (this.socket?.connected) {
      this.socket.off(event, callback);
    }
  }

  /**
   * Emit an event to the server
   */
  emit(event: string, data?: any): void {
    if (!this.socket?.connected) {
      console.warn('WebSocket not connected. Cannot emit event:', event);
      return;
    }

    this.socket.emit(event, data);
  }

  /**
   * Emit an event and wait for acknowledgment
   */
  async emitWithAck(event: string, data?: any, timeout = 5000): Promise<any> {
    if (!this.socket?.connected) {
      throw new Error('WebSocket not connected');
    }

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Event ${event} acknowledgment timeout`));
      }, timeout);

      this.socket!.emit(event, data, (response: any) => {
        clearTimeout(timer);
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });
    });
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.isConnecting = false;
    this.eventListeners.clear();
    console.log('WebSocket disconnected manually');
  }

  /**
   * Check if WebSocket is connected
   */
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  /**
   * Send customer location update
   */
  updateCustomerLocation(location: { latitude: number; longitude: number }): void {
    this.emit(WS_EVENTS.CUSTOMER_LOCATION_UPDATE, location);
  }

  /**
   * Subscribe to live updates for a specific order (joins the order room on the
   * server so this client receives driver location + status for that order).
   */
  subscribeToOrder(orderId: string): void {
    this.emit('order:subscribe', { orderId });
  }

  unsubscribeFromOrder(orderId: string): void {
    this.emit('order:unsubscribe', { orderId });
  }

  /**
   * Driver streams its live location for an active order; the server relays it
   * to the customer tracking that order.
   */
  sendDriverLocation(data: {
    orderId: string;
    latitude: number;
    longitude: number;
    heading?: number;
  }): void {
    this.emit(WS_EVENTS.DRIVER_LOCATION_UPDATE, data);
  }

  // ==================== Driver dispatch (offers) ====================

  /** Driver receives a new order offer from the dispatch engine. */
  onOrderOffer(callback: (data: any) => void): void {
    this.on('order:offer', callback);
  }

  offOrderOffer(callback: (data: any) => void): void {
    this.off('order:offer', callback);
  }

  /** A previously received offer expired / was reassigned. */
  onOrderOfferExpired(callback: (data: any) => void): void {
    this.on('order:offer:expired', callback);
  }

  offOrderOfferExpired(callback: (data: any) => void): void {
    this.off('order:offer:expired', callback);
  }

  /** Dispatch found no available drivers for the customer's order. */
  onNoDrivers(callback: (data: any) => void): void {
    this.on('order:no_drivers', callback);
  }

  offNoDrivers(callback: (data: any) => void): void {
    this.off('order:no_drivers', callback);
  }

  /** Generic order status change. */
  onOrderStatus(callback: (data: any) => void): void {
    this.on('order:status', callback);
  }

  offOrderStatus(callback: (data: any) => void): void {
    this.off('order:status', callback);
  }

  /**
   * Listen for driver location updates
   */
  onDriverLocationUpdate(callback: (data: any) => void): void {
    this.on(WS_EVENTS.DRIVER_LOCATION_UPDATE, callback);
  }

  /**
   * Listen for order status changes
   */
  onOrderAccepted(callback: (data: any) => void): void {
    this.on(WS_EVENTS.ORDER_ACCEPTED, callback);
  }

  onOrderRejected(callback: (data: any) => void): void {
    this.on(WS_EVENTS.ORDER_REJECTED, callback);
  }

  onOrderStarted(callback: (data: any) => void): void {
    this.on(WS_EVENTS.ORDER_STARTED, callback);
  }

  onOrderArrived(callback: (data: any) => void): void {
    this.on(WS_EVENTS.ORDER_ARRIVED, callback);
  }

  onOrderCompleted(callback: (data: any) => void): void {
    this.on(WS_EVENTS.ORDER_COMPLETED, callback);
  }

  onOrderCancelled(callback: (data: any) => void): void {
    this.on(WS_EVENTS.ORDER_CANCELLED, callback);
  }

  /**
   * Remove all order event listeners
   */
  removeOrderListeners(callbacks: {
    onAccepted?: EventCallback;
    onRejected?: EventCallback;
    onStarted?: EventCallback;
    onArrived?: EventCallback;
    onCompleted?: EventCallback;
    onCancelled?: EventCallback;
    onDriverLocation?: EventCallback;
  }): void {
    if (callbacks.onAccepted) this.off(WS_EVENTS.ORDER_ACCEPTED, callbacks.onAccepted);
    if (callbacks.onRejected) this.off(WS_EVENTS.ORDER_REJECTED, callbacks.onRejected);
    if (callbacks.onStarted) this.off(WS_EVENTS.ORDER_STARTED, callbacks.onStarted);
    if (callbacks.onArrived) this.off(WS_EVENTS.ORDER_ARRIVED, callbacks.onArrived);
    if (callbacks.onCompleted) this.off(WS_EVENTS.ORDER_COMPLETED, callbacks.onCompleted);
    if (callbacks.onCancelled) this.off(WS_EVENTS.ORDER_CANCELLED, callbacks.onCancelled);
    if (callbacks.onDriverLocation)
      this.off(WS_EVENTS.DRIVER_LOCATION_UPDATE, callbacks.onDriverLocation);
  }
}

// Export singleton instance
export const websocketService = new WebSocketService();
