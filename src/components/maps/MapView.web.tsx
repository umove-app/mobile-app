/**
 * UMove Mobile App - Web Map Component
 * Uses Google Maps JavaScript API for web platform
 */

import React, { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { Colors } from '../../constants/theme';
import { GOOGLE_MAPS_API_KEY } from '../../config/maps.config';

// Load Google Maps script
let googleMapsLoaded = false;
let googleMapsLoadPromise: Promise<void> | null = null;

const loadGoogleMaps = (): Promise<void> => {
  if (googleMapsLoaded) {
    return Promise.resolve();
  }

  if (googleMapsLoadPromise) {
    return googleMapsLoadPromise;
  }

  googleMapsLoadPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined') {
      reject(new Error('Window not available'));
      return;
    }

    // Check if already loaded
    if ((window as any).google?.maps) {
      googleMapsLoaded = true;
      resolve();
      return;
    }

    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      googleMapsLoaded = true;
      resolve();
    };

    script.onerror = () => {
      reject(new Error('Failed to load Google Maps'));
    };

    document.head.appendChild(script);
  });

  return googleMapsLoadPromise;
};

interface Region {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

interface MapViewProps {
  style?: any;
  initialRegion?: Region;
  region?: Region;
  showsUserLocation?: boolean;
  showsMyLocationButton?: boolean;
  followsUserLocation?: boolean;
  zoomEnabled?: boolean;
  scrollEnabled?: boolean;
  pitchEnabled?: boolean;
  rotateEnabled?: boolean;
  onMapReady?: () => void;
  onRegionChange?: (region: Region) => void;
  onRegionChangeComplete?: (region: Region) => void;
  children?: React.ReactNode;
  provider?: string;
}

export interface MapViewRef {
  animateToRegion: (region: Region, duration?: number) => void;
  fitToCoordinates: (coordinates: { latitude: number; longitude: number }[], options?: any) => void;
}

const MapViewWeb = forwardRef<MapViewRef, MapViewProps>(({
  style,
  initialRegion,
  region,
  showsUserLocation,
  onMapReady,
  onRegionChangeComplete,
  children,
}, ref) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<google.maps.Marker[]>([]);
  const userMarkerRef = useRef<google.maps.Marker | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useImperativeHandle(ref, () => ({
    animateToRegion: (newRegion: Region, duration?: number) => {
      if (mapRef.current) {
        mapRef.current.panTo({
          lat: newRegion.latitude,
          lng: newRegion.longitude,
        });

        // Calculate zoom from delta (approximate)
        const zoom = Math.round(Math.log2(360 / newRegion.latitudeDelta));
        mapRef.current.setZoom(Math.min(zoom, 18));
      }
    },
    fitToCoordinates: (coordinates, options) => {
      if (mapRef.current && coordinates.length > 0) {
        const bounds = new google.maps.LatLngBounds();
        coordinates.forEach((coord) => {
          bounds.extend({ lat: coord.latitude, lng: coord.longitude });
        });
        mapRef.current.fitBounds(bounds, options?.edgePadding || 50);
      }
    },
  }));

  useEffect(() => {
    loadGoogleMaps()
      .then(() => {
        if (mapContainerRef.current && !mapRef.current) {
          const defaultRegion = region || initialRegion || {
            latitude: 9.0820,
            longitude: 8.6753,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          };

          mapRef.current = new google.maps.Map(mapContainerRef.current, {
            center: {
              lat: defaultRegion.latitude,
              lng: defaultRegion.longitude,
            },
            zoom: Math.round(Math.log2(360 / defaultRegion.latitudeDelta)),
            disableDefaultUI: false,
            zoomControl: true,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
          });

          mapRef.current.addListener('idle', () => {
            if (mapRef.current && onRegionChangeComplete) {
              const center = mapRef.current.getCenter();
              const bounds = mapRef.current.getBounds();
              if (center && bounds) {
                const ne = bounds.getNorthEast();
                const sw = bounds.getSouthWest();
                onRegionChangeComplete({
                  latitude: center.lat(),
                  longitude: center.lng(),
                  latitudeDelta: ne.lat() - sw.lat(),
                  longitudeDelta: ne.lng() - sw.lng(),
                });
              }
            }
          });

          setIsLoaded(true);
          onMapReady?.();
        }
      })
      .catch((err) => {
        setError(err.message);
      });

    return () => {
      // Cleanup markers
      markersRef.current.forEach((marker) => marker.setMap(null));
      markersRef.current = [];
      if (userMarkerRef.current) {
        userMarkerRef.current.setMap(null);
        userMarkerRef.current = null;
      }
    };
  }, []);

  // Update user location marker
  useEffect(() => {
    if (showsUserLocation && mapRef.current && isLoaded) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const pos = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };

          if (userMarkerRef.current) {
            userMarkerRef.current.setPosition(pos);
          } else {
            userMarkerRef.current = new google.maps.Marker({
              position: pos,
              map: mapRef.current,
              icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 10,
                fillColor: Colors.primary[500],
                fillOpacity: 1,
                strokeColor: Colors.white,
                strokeWeight: 3,
              },
              title: 'Your Location',
            });
          }
        },
        (err) => {
          console.error('Geolocation error:', err);
        }
      );
    }
  }, [showsUserLocation, isLoaded]);

  // Handle region changes
  useEffect(() => {
    if (region && mapRef.current && isLoaded) {
      mapRef.current.panTo({
        lat: region.latitude,
        lng: region.longitude,
      });
    }
  }, [region, isLoaded]);

  // Process children (Markers, Polylines, etc.)
  useEffect(() => {
    if (!mapRef.current || !isLoaded) return;

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];

    // Process children to create markers
    React.Children.forEach(children, (child) => {
      if (!React.isValidElement(child)) return;

      const childProps = child.props as any;

      // Handle Marker
      if (childProps.coordinate) {
        const marker = new google.maps.Marker({
          position: {
            lat: childProps.coordinate.latitude,
            lng: childProps.coordinate.longitude,
          },
          map: mapRef.current,
          title: childProps.title,
        });

        if (childProps.pinColor) {
          marker.setIcon({
            path: google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: childProps.pinColor,
            fillOpacity: 1,
            strokeColor: Colors.white,
            strokeWeight: 2,
          });
        }

        markersRef.current.push(marker);
      }
    });
  }, [children, isLoaded]);

  if (error) {
    return (
      <View style={[styles.container, style, styles.errorContainer]}>
        <Text style={styles.errorText}>Failed to load map</Text>
        <Text style={styles.errorSubtext}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <div
        ref={mapContainerRef}
        style={{
          width: '100%',
          height: '100%',
        }}
      />
      {!isLoaded && (
        <View style={styles.loadingOverlay}>
          <Text style={styles.loadingText}>Loading map...</Text>
        </View>
      )}
    </View>
  );
});

MapViewWeb.displayName = 'MapViewWeb';

// Marker component for web (rendered through parent)
export const Marker: React.FC<{
  coordinate: { latitude: number; longitude: number };
  title?: string;
  description?: string;
  pinColor?: string;
  children?: React.ReactNode;
}> = ({ children }) => {
  // Children are handled in parent MapView
  return <>{children}</>;
};

// Polyline component for web
export const Polyline: React.FC<{
  coordinates: { latitude: number; longitude: number }[];
  strokeColor?: string;
  strokeWidth?: number;
}> = () => null;

// Polygon component for web
export const Polygon: React.FC<{
  coordinates: { latitude: number; longitude: number }[];
  strokeColor?: string;
  fillColor?: string;
  strokeWidth?: number;
}> = () => null;

// Circle component for web
export const Circle: React.FC<{
  center: { latitude: number; longitude: number };
  radius: number;
  strokeColor?: string;
  fillColor?: string;
}> = () => null;

// Callout component for web
export const Callout: React.FC<{
  children?: React.ReactNode;
}> = ({ children }) => <>{children}</>;

// Provider constant
export const PROVIDER_GOOGLE = 'google';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.gray[100],
  },
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.gray[700],
    marginBottom: 8,
  },
  errorSubtext: {
    fontSize: 14,
    color: Colors.gray[500],
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.gray[100],
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: Colors.gray[600],
  },
});

export default MapViewWeb;
