/**
 * UMove Mobile App - WebSocket Configuration
 */

import { Platform } from 'react-native';
import { getEnv, normalizeLocalhostUrl } from './env';

// WebSocket Server URL from environment variables
const defaultDevWsUrl =
  Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';
const WEBSOCKET_URL_DEV = normalizeLocalhostUrl(
  getEnv('EXPO_PUBLIC_WEBSOCKET_URL_DEV'),
  defaultDevWsUrl
);
const WEBSOCKET_URL_PROD = getEnv('EXPO_PUBLIC_WEBSOCKET_URL_PROD');
export const WEBSOCKET_URL = __DEV__ ? WEBSOCKET_URL_DEV : WEBSOCKET_URL_PROD;

if (__DEV__) {
  console.log('[ws] base url', WEBSOCKET_URL);
}

// WebSocket Events
export const WS_EVENTS = {
  // Connection
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  ERROR: 'error',
  RECONNECT: 'reconnect',

  // Authentication
  AUTHENTICATE: 'authenticate',
  AUTHENTICATED: 'authenticated',

  // Order Events
  ORDER_CREATED: 'order:created',
  ORDER_ACCEPTED: 'order:accepted',
  ORDER_REJECTED: 'order:rejected',
  ORDER_STARTED: 'order:started',
  ORDER_ARRIVED: 'order:arrived',
  ORDER_COMPLETED: 'order:completed',
  ORDER_CANCELLED: 'order:cancelled',

  // Driver Events
  DRIVER_LOCATION_UPDATE: 'driver:location:update',
  DRIVER_STATUS_CHANGE: 'driver:status:change',

  // Customer Events
  CUSTOMER_LOCATION_UPDATE: 'customer:location:update',

  // Vehicle Events
  VEHICLE_AVAILABILITY: 'vehicle:availability',
} as const;

// WebSocket Options
export const WS_OPTIONS = {
  transports: ['websocket'],
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 20000,
};
