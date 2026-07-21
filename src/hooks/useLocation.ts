/**
 * UMove Mobile App - Location Hook
 * Custom hook for managing device location
 */

import { useState, useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { showAlert } from '../components/ui/Dialog';
import * as Location from 'expo-location';

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number | null;
  heading?: number | null;
  speed?: number | null;
}

interface UseLocationReturn {
  location: LocationData | null;
  error: string | null;
  isLoading: boolean;
  requestPermission: () => Promise<boolean>;
  getCurrentLocation: () => Promise<LocationData | null>;
  startWatching: () => void;
  stopWatching: () => void;
  isWatching: boolean;
}

export function useLocation(): UseLocationReturn {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isWatching, setIsWatching] = useState(false);
  const watchSubscription = useRef<Location.LocationSubscription | null>(null);

  /**
   * Request location permission
   */
  const requestPermission = async (): Promise<boolean> => {
    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setError('Location services are disabled');
        showAlert(
          'Location Services Disabled',
          'Please enable location services to use this feature.'
        );
        return false;
      }

      const existing = await Location.getForegroundPermissionsAsync();
      if (existing.status === Location.PermissionStatus.GRANTED) {
        return true;
      }

      const requested = await Location.requestForegroundPermissionsAsync();
      if (requested.status !== Location.PermissionStatus.GRANTED) {
        setError('Location permission denied');
        showAlert(
          'Permission Required',
          'Please enable location permission to use this feature.'
        );
        return false;
      }

      return true;
    } catch (err) {
      console.error('Error requesting location permission:', err);
      return false;
    }
  };

  /**
   * Get current location once
   */
  const getCurrentLocation = async (): Promise<LocationData | null> => {
    setIsLoading(true);
    setError(null);

    const hasPermission = await requestPermission();
    if (!hasPermission) {
      setIsLoading(false);
      return null;
    }

    try {
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const loc: LocationData = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy ?? undefined,
        altitude: position.coords.altitude ?? null,
        heading: position.coords.heading ?? null,
        speed: position.coords.speed ?? null,
      };
      setLocation(loc);
      return loc;
    } catch (err: any) {
      try {
        const lastKnown = await Location.getLastKnownPositionAsync();
        if (lastKnown) {
          const loc: LocationData = {
            latitude: lastKnown.coords.latitude,
            longitude: lastKnown.coords.longitude,
            accuracy: lastKnown.coords.accuracy ?? undefined,
            altitude: lastKnown.coords.altitude ?? null,
            heading: lastKnown.coords.heading ?? null,
            speed: lastKnown.coords.speed ?? null,
          };
          setLocation(loc);
          return loc;
        }
      } catch (fallbackError) {
        console.error('Error getting last known location:', fallbackError);
      }

      console.error('Error getting location:', err);
      setError(err.message ?? 'Failed to get location');
      showAlert('Location Error', 'Failed to get your location. Please try again.');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Start watching location changes
   */
  const startWatching = async () => {
    if (isWatching) return;

    const hasPermission = await requestPermission();
    if (!hasPermission) {
      return;
    }

    try {
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 10,
          timeInterval: 5000,
        },
        (position) => {
          const loc: LocationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy ?? undefined,
            altitude: position.coords.altitude ?? null,
            heading: position.coords.heading ?? null,
            speed: position.coords.speed ?? null,
          };
          setLocation(loc);
          setError(null);
        }
      );

      watchSubscription.current = subscription;
      setIsWatching(true);
    } catch (err: any) {
      console.error('Error watching location:', err);
      setError(err.message ?? 'Failed to watch location');
    }
  };

  /**
   * Stop watching location changes
   */
  const stopWatching = () => {
    if (watchSubscription.current) {
      watchSubscription.current.remove();
      watchSubscription.current = null;
      setIsWatching(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopWatching();
    };
  }, []);

  return {
    location,
    error,
    isLoading,
    requestPermission,
    getCurrentLocation,
    startWatching,
    stopWatching,
    isWatching,
  };
}
