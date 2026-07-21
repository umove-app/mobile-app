/**
 * UMove Mobile App - Order Store
 * Zustand store for order state management
 */

import { create } from 'zustand';
import type { Order, OrderType } from '../types/api.types';

interface Location {
  latitude: number;
  longitude: number;
  address?: string;
}

interface OrderState {
  // Current order being created
  pickupLocation: Location | null;
  deliveryLocation: Location | null;
  orderType: OrderType | null;
  selectedVehicleId: string | null;
  estimatedPrice: number | null;
  distance: number | null; // in kilometers
  duration: number | null; // in minutes

  // Active order
  activeOrder: Order | null;
  driverLocation: Location | null;

  // Order history
  orderHistory: Order[];

  // UI State
  isLoading: boolean;
  error: string | null;

  // Actions
  setPickupLocation: (location: Location) => void;
  setDeliveryLocation: (location: Location) => void;
  setOrderType: (type: OrderType) => void;
  setSelectedVehicle: (vehicleId: string) => void;
  setEstimatedPrice: (price: number) => void;
  setDistance: (distance: number) => void;
  setDuration: (duration: number) => void;
  setActiveOrder: (order: Order | null) => void;
  setDriverLocation: (location: Location | null) => void;
  setOrderHistory: (orders: Order[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearOrderCreation: () => void;
  reset: () => void;
}

export const useOrderStore = create<OrderState>((set) => ({
  // Initial State
  pickupLocation: null,
  deliveryLocation: null,
  orderType: null,
  selectedVehicleId: null,
  estimatedPrice: null,
  distance: null,
  duration: null,
  activeOrder: null,
  driverLocation: null,
  orderHistory: [],
  isLoading: false,
  error: null,

  // Actions
  setPickupLocation: (location) =>
    set({
      pickupLocation: location,
    }),

  setDeliveryLocation: (location) =>
    set({
      deliveryLocation: location,
    }),

  setOrderType: (type) =>
    set({
      orderType: type,
    }),

  setSelectedVehicle: (vehicleId) =>
    set({
      selectedVehicleId: vehicleId,
    }),

  setEstimatedPrice: (price) =>
    set({
      estimatedPrice: price,
    }),

  setDistance: (distance) =>
    set({
      distance,
    }),

  setDuration: (duration) =>
    set({
      duration,
    }),

  setActiveOrder: (order) =>
    set({
      activeOrder: order,
    }),

  setDriverLocation: (location) =>
    set({
      driverLocation: location,
    }),

  setOrderHistory: (orders) =>
    set({
      orderHistory: orders,
    }),

  setLoading: (loading) =>
    set({
      isLoading: loading,
    }),

  setError: (error) =>
    set({
      error,
    }),

  clearOrderCreation: () =>
    set({
      pickupLocation: null,
      deliveryLocation: null,
      orderType: null,
      selectedVehicleId: null,
      estimatedPrice: null,
      distance: null,
      duration: null,
      error: null,
    }),

  reset: () =>
    set({
      pickupLocation: null,
      deliveryLocation: null,
      orderType: null,
      selectedVehicleId: null,
      estimatedPrice: null,
      distance: null,
      duration: null,
      activeOrder: null,
      driverLocation: null,
      orderHistory: [],
      isLoading: false,
      error: null,
    }),
}));

export default useOrderStore;
