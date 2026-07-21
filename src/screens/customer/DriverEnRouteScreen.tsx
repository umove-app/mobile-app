/**
 * UMove Mobile App - Driver En Route Screen
 * Shows driver details and real-time location on map
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Linking,
} from 'react-native';
import { showAlert } from '../../components/ui/Dialog';
import { MapView, Marker, PROVIDER_GOOGLE } from '../../components/maps';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useOrderStore } from '../../store/order.store';
import { websocketService } from '../../services/websocket.service';
import { OrderStatus } from '../../types/api.types';

interface DriverLocation {
  latitude: number;
  longitude: number;
}

export default function DriverEnRouteScreen() {
  const { activeOrder, setActiveOrder } = useOrderStore();
  const [driverLocation, setDriverLocation] = useState<DriverLocation | null>(null);
  const mapRef = React.useRef<MapView>(null);

  useEffect(() => {
    if (!activeOrder || !activeOrder.driver) {
      router.replace('/(tabs)/home');
      return;
    }

    const orderId = activeOrder.id;

    // Ensure realtime is connected and we are subscribed to this order's room.
    websocketService.connect().then(() => {
      websocketService.subscribeToOrder(orderId);
    });

    // Listen for driver location updates
    websocketService.on('driver:location:update', handleDriverLocationUpdate);
    websocketService.on('order:started', handleTripStarted);
    websocketService.on('order:cancelled', handleOrderCancelled);

    return () => {
      websocketService.unsubscribeFromOrder(orderId);
      websocketService.off('driver:location:update', handleDriverLocationUpdate);
      websocketService.off('order:started', handleTripStarted);
      websocketService.off('order:cancelled', handleOrderCancelled);
    };
  }, []);

  useEffect(() => {
    // Fit map to show both driver and pickup location
    if (driverLocation && activeOrder && mapRef.current) {
      mapRef.current.fitToCoordinates(
        [
          driverLocation,
          {
            latitude: activeOrder.pickupLatitude,
            longitude: activeOrder.pickupLongitude,
          },
        ],
        {
          edgePadding: { top: 100, right: 50, bottom: 300, left: 50 },
          animated: true,
        }
      );
    }
  }, [driverLocation]);

  const handleDriverLocationUpdate = (data: any) => {
    console.log('Driver location update:', data);
    setDriverLocation({
      latitude: data.latitude,
      longitude: data.longitude,
    });
  };

  const handleTripStarted = (data: any) => {
    console.log('Trip started:', data);
    setActiveOrder({
      ...activeOrder!,
      status: OrderStatus.STARTED,
    });
    router.replace('/customer/active-trip');
  };

  const handleOrderCancelled = (data: any) => {
    showAlert(
      'Trip Cancelled',
      'The driver has cancelled the trip.',
      [
        {
          text: 'OK',
          onPress: () => router.replace('/(tabs)/home'),
        },
      ]
    );
  };

  const handleCallDriver = () => {
    if (activeOrder?.driver?.phoneNumber) {
      Linking.openURL(`tel:${activeOrder.driver.phoneNumber}`);
    }
  };

  const handleMessageDriver = () => {
    if (activeOrder?.driver?.phoneNumber) {
      Linking.openURL(`sms:${activeOrder.driver.phoneNumber}`);
    }
  };

  if (!activeOrder || !activeOrder.driver) return null;

  const driver = activeOrder.driver;

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: activeOrder.pickupLatitude,
          longitude: activeOrder.pickupLongitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }}
      >
        {/* Pickup Location Marker */}
        <Marker
          coordinate={{
            latitude: activeOrder.pickupLatitude,
            longitude: activeOrder.pickupLongitude,
          }}
          title="Pickup Location"
          pinColor={Colors.primary[600]}
        />

        {/* Driver Location Marker */}
        {driverLocation && (
          <Marker
            coordinate={driverLocation}
            title="Driver Location"
          >
            <View style={styles.driverMarker}>
              <Text style={styles.driverMarkerIcon}>🚗</Text>
            </View>
          </Marker>
        )}
      </MapView>

      {/* Driver Card */}
      <View style={styles.driverCard}>
        <LinearGradient
          colors={[Colors.primary[600], Colors.primary[400]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.driverCardHeader}
        >
          <Text style={styles.statusText}>Driver is on the way</Text>
          <Text style={styles.etaText}>Arriving in ~5 mins</Text>
        </LinearGradient>

        <View style={styles.driverInfo}>
          {/* Driver Avatar */}
          <View style={styles.driverAvatarContainer}>
            {driver.profilePicture ? (
              <Image
                source={{ uri: driver.profilePicture }}
                style={styles.driverAvatar}
              />
            ) : (
              <View style={styles.driverAvatarPlaceholder}>
                <Text style={styles.driverAvatarText}>
                  {driver.name?.charAt(0).toUpperCase() || 'D'}
                </Text>
              </View>
            )}
          </View>

          {/* Driver Details */}
          <View style={styles.driverDetails}>
            <Text style={styles.driverName}>{driver.name || 'Driver'}</Text>
            <Text style={styles.vehicleInfo}>
              {activeOrder.vehicleType || 'Vehicle'}
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleCallDriver}
              activeOpacity={0.7}
            >
              <Text style={styles.actionIcon}>📞</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleMessageDriver}
              activeOpacity={0.7}
            >
              <Text style={styles.actionIcon}>💬</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Trip Details */}
        <View style={styles.tripDetails}>
          <View style={styles.tripRow}>
            <Text style={styles.tripLabel}>Pickup</Text>
            <Text style={styles.tripValue} numberOfLines={1}>
              {activeOrder.pickupAddress}
            </Text>
          </View>
          <View style={styles.tripRow}>
            <Text style={styles.tripLabel}>Destination</Text>
            <Text style={styles.tripValue} numberOfLines={1}>
              {activeOrder.destinationAddress}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  map: {
    flex: 1,
  },
  driverMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.primary[600],
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  driverMarkerIcon: {
    fontSize: 24,
  },
  driverCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 10,
  },
  driverCardHeader: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    alignItems: 'center',
  },
  statusText: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
    marginBottom: 4,
  },
  etaText: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.white,
    opacity: 0.9,
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[200],
  },
  driverAvatarContainer: {
    position: 'relative',
    marginRight: Spacing.md,
  },
  driverAvatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 3,
    borderColor: Colors.primary[500],
  },
  driverAvatarPlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: Colors.primary[100],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.primary[500],
  },
  driverAvatarText: {
    fontSize: 28,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[700],
  },
  ratingBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    backgroundColor: Colors.warning[400],
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.white,
  },
  ratingText: {
    fontSize: Typography.fontSizes.xs,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.white,
  },
  driverDetails: {
    flex: 1,
  },
  driverName: {
    fontSize: Typography.fontSizes.lg,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.gray[900],
    marginBottom: 4,
  },
  vehicleInfo: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[700],
    marginBottom: 2,
  },
  vehicleColor: {
    fontSize: Typography.fontSizes.sm,
    color: Colors.gray[600],
  },
  actionButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.primary[200],
  },
  actionIcon: {
    fontSize: 24,
  },
  tripDetails: {
    padding: Spacing.lg,
  },
  tripRow: {
    marginBottom: Spacing.sm,
  },
  tripLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
    marginBottom: 4,
  },
  tripValue: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[900],
  },
});
