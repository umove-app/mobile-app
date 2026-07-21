/**
 * UMove Mobile App - Customer Home Screen
 * Main map view with live location and destination search
 */

import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  ActivityIndicator,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { MapView, Marker, PROVIDER_GOOGLE } from '../../components/maps';
import { router } from 'expo-router';
import { Colors, Spacing } from '../../constants/theme';
import { MAP_CONFIG } from '../../config/maps.config';
import { useLocation } from '../../hooks/useLocation';
import { useOrderStore } from '../../store/order.store';
import { websocketService } from '../../services/websocket.service';
import { reverseGeocode } from '../../utils/geocode';
import DrawerMenu from '../../components/navigation/DrawerMenu';
import EmergencyButton from '../../components/emergency/EmergencyButton';

export default function CustomerHomeScreen() {
  const mapRef = useRef<MapView>(null);
  const {
    location,
    isLoading: locationLoading,
    getCurrentLocation,
    startWatching,
    stopWatching,
  } = useLocation();

  const {
    pickupLocation,
    setPickupLocation,
    clearOrderCreation,
  } = useOrderStore();

  const [mapReady, setMapReady] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);

  useEffect(() => {
    initializeScreen();

    return () => {
      stopWatching();
      websocketService.disconnect();
    };
  }, []);

  useEffect(() => {
    // Update pickup location when user location changes. Reverse-geocode the
    // coordinates so pickupLocation.address is populated (the backend requires
    // a non-empty pickupAddress when creating an order).
    if (location && !pickupLocation) {
      const { latitude, longitude } = location;
      setPickupLocation({ latitude, longitude });
      reverseGeocode(latitude, longitude).then((address) => {
        setPickupLocation({ latitude, longitude, address });
      });
    }

    // Send location updates to WebSocket
    if (location && websocketService.isConnected()) {
      websocketService.updateCustomerLocation({
        latitude: location.latitude,
        longitude: location.longitude,
      });
    }
  }, [location]);

  useEffect(() => {
    // Center map on user location
    if (mapReady && location && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        1000
      );
    }
  }, [mapReady, location]);

  const initializeScreen = async () => {
    // Clear any previous order creation state
    clearOrderCreation();

    // Get current location
    const currentLocation = await getCurrentLocation();
    if (!currentLocation) {
      return;
    }

    // Start watching location
    startWatching();

    try {
      // Connect to WebSocket for live updates
      await websocketService.connect();
    } catch (error) {
      console.error('WebSocket initialization error:', error);
    }
  };

  const handleDestinationPress = () => {
    if (!location) {
      showAlert('Location Required', 'Waiting for your location...');
      return;
    }
    router.push('/customer/destination-selection');
  };

  const handleRecenterMap = () => {
    if (location && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        },
        500
      );
    }
  };

  if (locationLoading && !location) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary[600]} />
        <Text style={styles.loadingText}>Getting your location...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Google Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={
          location
            ? {
              latitude: location.latitude,
              longitude: location.longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }
            : MAP_CONFIG.defaultRegion
        }
        showsUserLocation={MAP_CONFIG.showsUserLocation}
        showsMyLocationButton={false}
        followsUserLocation={MAP_CONFIG.followsUserLocation}
        zoomEnabled={MAP_CONFIG.zoomEnabled}
        scrollEnabled={MAP_CONFIG.scrollEnabled}
        pitchEnabled={MAP_CONFIG.pitchEnabled}
        rotateEnabled={MAP_CONFIG.rotateEnabled}
        onMapReady={() => setMapReady(true)}
      >
        {/* User location marker (custom) */}
        {location && (
          <Marker
            coordinate={{
              latitude: location.latitude,
              longitude: location.longitude,
            }}
            title="Your Location"
            description="You are here"
          >
            <View style={styles.userMarker}>
              <View style={styles.userMarkerInner} />
            </View>
          </Marker>
        )}
      </MapView>

      {/* Hamburger Menu Button */}
      <TouchableOpacity
        style={styles.menuButton}
        onPress={() => setDrawerVisible(true)}
        activeOpacity={0.8}
      >
        <View style={styles.menuIconLine} />
        <View style={styles.menuIconLine} />
        <View style={styles.menuIconLine} />
      </TouchableOpacity>

      {/* Drawer Menu */}
      <DrawerMenu
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
      />

      {/* Destination Search Bar */}
      <TouchableOpacity
        style={styles.searchContainer}
        onPress={handleDestinationPress}
        activeOpacity={0.8}
      >
        <View style={styles.searchIconContainer}>
          <Text style={styles.searchIcon}>🔍</Text>
        </View>
        <Text style={styles.searchPlaceholder}>Where would you like to go?</Text>
      </TouchableOpacity>

      {/* Recenter Button */}
      <TouchableOpacity
        style={styles.recenterButton}
        onPress={handleRecenterMap}
        activeOpacity={0.8}
      >
        <Text style={styles.recenterIcon}>📍</Text>
      </TouchableOpacity>

      {/* Quick Actions */}
      <View style={styles.quickActionsContainer}>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => router.push('/customer/order-history')}
        >
          <Text style={styles.quickActionIcon}>🕐</Text>
          <Text style={styles.quickActionText}>History</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => router.push('/customer/profile')}
        >
          <Text style={styles.quickActionIcon}>👤</Text>
          <Text style={styles.quickActionText}>Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => setDrawerVisible(true)}
        >
          <Text style={styles.quickActionIcon}>⋯</Text>
          <Text style={styles.quickActionText}>More</Text>
        </TouchableOpacity>
      </View>

      {/* Emergency SOS Button */}
      <EmergencyButton />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.white,
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: 16,
    color: Colors.gray[600],
  },
  menuButton: {
    position: 'absolute',
    top: 50,
    left: Spacing.lg,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
    padding: Spacing.sm,
  },
  menuIconLine: {
    width: 24,
    height: 3,
    backgroundColor: Colors.primary[600],
    borderRadius: 2,
    marginVertical: 2,
  },
  searchContainer: {
    position: 'absolute',
    top: 120,
    left: Spacing.lg,
    right: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 30,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  searchIconContainer: {
    marginRight: Spacing.sm,
  },
  searchIcon: {
    fontSize: 20,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 16,
    color: Colors.gray[600],
  },
  userMarker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primary[500],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
    shadowColor: Colors.primary[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 5,
  },
  userMarkerInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.white,
  },
  recenterButton: {
    position: 'absolute',
    bottom: 180,
    right: Spacing.lg,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  recenterIcon: {
    fontSize: 24,
  },
  quickActionsContainer: {
    position: 'absolute',
    bottom: Spacing.xl,
    left: Spacing.lg,
    right: Spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: Spacing.md,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  quickActionButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  quickActionIcon: {
    fontSize: 28,
    marginBottom: Spacing.xs,
  },
  quickActionText: {
    fontSize: 12,
    color: Colors.gray[700],
    fontWeight: '600',
  },
});
