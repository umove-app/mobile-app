/**
 * UMove Mobile App - Google Maps Configuration
 */

import { getEnv } from './env';

// Google Maps API Key from environment variables
// Get your API key from: https://console.cloud.google.com/
// Enable: Maps SDK for Android, Places API, Geocoding API, Directions API
export const GOOGLE_MAPS_API_KEY = getEnv('EXPO_PUBLIC_GOOGLE_MAPS_API_KEY');

// Map Configuration
export const MAP_CONFIG = {
  defaultRegion: {
    latitude: 6.5244, // Lagos, Nigeria
    longitude: 3.3792,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  },
  mapStyle: [], // Can add custom map styling
  showsUserLocation: true,
  showsMyLocationButton: true,
  followsUserLocation: true,
  zoomEnabled: true,
  scrollEnabled: true,
  pitchEnabled: true,
  rotateEnabled: true,
};

// Places Autocomplete Configuration
export const PLACES_CONFIG = {
  key: GOOGLE_MAPS_API_KEY,
  language: 'en',
  components: 'country:ng', // Restrict to Nigeria
  types: '', // All types
  radius: 50000, // 50km radius
  rankby: 'distance',
};
