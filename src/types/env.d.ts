/**
 * UMove Mobile App - Environment Variables Type Definitions
 * Note: Only EXPO_PUBLIC_ variables are available in the client bundle.
 */

declare namespace NodeJS {
  interface ProcessEnv {
    EXPO_PUBLIC_API_BASE_URL_DEV?: string;
    EXPO_PUBLIC_API_BASE_URL_PROD?: string;
    EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?: string;
    EXPO_PUBLIC_PAYSTACK_PUBLIC_KEY?: string;
    EXPO_PUBLIC_WEBSOCKET_URL_DEV?: string;
    EXPO_PUBLIC_WEBSOCKET_URL_PROD?: string;
  }
}
