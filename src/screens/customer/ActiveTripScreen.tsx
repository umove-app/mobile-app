/**
 * UMove Mobile App - Active Trip Screen
 * Real-time trip tracking with driver location updates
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
import { MapView, Marker, Polyline, PROVIDER_GOOGLE } from '../../components/maps';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors, Typography, Spacing } from '../../constants/theme';
import { useOrderStore } from '../../store/order.store';
import { websocketService } from '../../services/websocket.service';
import { OrderStatus } from '../../types/api.types';

// Order statuses that represent a trip actively in progress (post-pickup).
const ACTIVE_TRIP_STATUSES: OrderStatus[] = [
  OrderStatus.PICKED_UP,
  OrderStatus.STARTED,
  OrderStatus.EN_ROUTE_TO_DROPOFF,
];

interface DriverLocation {
  latitude: number;
  longitude: number;
}

export default function ActiveTripScreen() {
  const { activeOrder, setActiveOrder } = useOrderStore();
  const [driverLocation, setDriverLocation] = useState<DriverLocation | null>(null);
  const [routeCoordinates, setRouteCoordinates] = useState<any[]>([]);
  const mapRef = React.useRef<MapView>(null);

  useEffect(() => {
    if (!activeOrder || !ACTIVE_TRIP_STATUSES.includes(activeOrder.status)) {
      router.replace('/(tabs)/home');
      return;
    }

    const orderId = activeOrder.id;

    // Ensure realtime is connected and subscribed to this order.
    websocketService.connect().then(() => {
      websocketService.subscribeToOrder(orderId);
    });

    // Listen for driver location updates
    websocketService.on('driver:location:update', handleDriverLocationUpdate);
    websocketService.on('order:completed', handleTripCompleted);
    websocketService.on('order:cancelled', handleOrderCancelled);
    websocketService.on('order:arrived', handleOrderArrived);

    // Initialize route
    if (activeOrder.pickupLatitude && activeOrder.destinationLatitude) {
      setRouteCoordinates([
        {
          latitude: activeOrder.pickupLatitude,
          longitude: activeOrder.pickupLongitude,
        },
        {
          latitude: activeOrder.destinationLatitude,
          longitude: activeOrder.destinationLongitude,
        },
      ]);
    }

    return () => {
      websocketService.unsubscribeFromOrder(orderId);
      websocketService.off('driver:location:update', handleDriverLocationUpdate);
      websocketService.off('order:completed', handleTripCompleted);
      websocketService.off('order:cancelled', handleOrderCancelled);
      websocketService.off('order:arrived', handleOrderArrived);
    };
  }, []);

  useEffect(() => {
    // Fit map to show driver and destination
    if (driverLocation && activeOrder && mapRef.current) {
      mapRef.current.fitToCoordinates(
        [
          driverLocation,
          {
            latitude: activeOrder.destinationLatitude,
            longitude: activeOrder.destinationLongitude,
          },
        ],
        {
          edgePadding: { top: 100, right: 50, bottom: 350, left: 50 },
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

  // Goods arrival: the sender is notified once the goods reach the destination.
  const handleOrderArrived = (data: any) => {
    showAlert(
      'Goods Delivered',
      data?.message || 'Your goods have arrived at the destination.'
    );
  };

  const handleTripCompleted = (data: any) => {
    console.log('Trip completed:', data);
    setActiveOrder({
      ...activeOrder!,
      status: OrderStatus.COMPLETED,
      completedAt: new Date().toISOString(),
      total: data.actualPrice ?? activeOrder!.total,
    });
    router.replace('/customer/trip-summary');
  };

  const handleOrderCancelled = (data: any) => {
    showAlert(
      'Trip Cancelled',
      'The trip has been cancelled.',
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

  const handleEmergency = () => {
    showAlert(
      'Emergency',
      'Call emergency services?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call 911',
          style: 'destructive',
          onPress: () => Linking.openURL('tel:911'),
        },
      ]
    );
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
        {/* Route Polyline */}
        {routeCoordinates.length > 0 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeColor={Colors.primary[600]}
            strokeWidth={4}
          />
        )}

        {/* Destination Marker */}
        <Marker
          coordinate={{
            latitude: activeOrder.destinationLatitude,
            longitude: activeOrder.destinationLongitude,
          }}
          title="Destination"
          pinColor={Colors.success[600]}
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

      {/* Trip Progress Card */}
      <View style={styles.tripCard}>
        <LinearGradient
          colors={[Colors.success[500], Colors.success[400]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.tripCardHeader}
        >
          <Text style={styles.statusText}>Trip in Progress</Text>
          <Text style={styles.etaText}>
            Arriving in ~{Math.max(1, Math.round((activeOrder.estimatedDuration || 600) / 60))} mins
          </Text>
        </LinearGradient>

        {/* Driver Info */}
        <View style={styles.driverInfo}>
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

          <View style={styles.driverDetails}>
            <Text style={styles.driverName}>{driver.name || 'Driver'}</Text>
            <Text style={styles.vehicleInfo}>
              {activeOrder.vehicleType || 'Vehicle'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.callButton}
            onPress={handleCallDriver}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={[Colors.primary[600], Colors.primary[400]]}
              style={styles.callButtonGradient}
            >
              <Text style={styles.callIcon}>📞</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Destination Info */}
        <View style={styles.destinationInfo}>
          <View style={styles.destinationIcon}>
            <Text style={styles.destinationIconText}>📍</Text>
          </View>
          <View style={styles.destinationTextContainer}>
            <Text style={styles.destinationLabel}>Destination</Text>
            <Text style={styles.destinationAddress} numberOfLines={2}>
              {activeOrder.destinationAddress}
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.emergencyButton}
            onPress={handleEmergency}
            activeOpacity={0.7}
          >
            <Text style={styles.emergencyIcon}>🚨</Text>
            <Text style={styles.emergencyText}>Emergency</Text>
          </TouchableOpacity>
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
    borderColor: Colors.success[600],
    shadowColor: Colors.gray[900],
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  driverMarkerIcon: {
    fontSize: 24,
  },
  tripCard: {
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
  tripCardHeader: {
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
    marginRight: Spacing.md,
  },
  driverAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: Colors.primary[500],
  },
  driverAvatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary[100],
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.primary[500],
  },
  driverAvatarText: {
    fontSize: 24,
    fontWeight: Typography.fontWeights.bold as any,
    color: Colors.primary[700],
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
    color: Colors.gray[600],
  },
  callButton: {
    borderRadius: 28,
    shadowColor: Colors.primary[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  callButtonGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  callIcon: {
    fontSize: 28,
  },
  destinationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.gray[50],
    marginHorizontal: Spacing.lg,
    borderRadius: 12,
  },
  destinationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.success[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  destinationIconText: {
    fontSize: 24,
  },
  destinationTextContainer: {
    flex: 1,
  },
  destinationLabel: {
    fontSize: Typography.fontSizes.xs,
    color: Colors.gray[600],
    marginBottom: 4,
  },
  destinationAddress: {
    fontSize: Typography.fontSizes.md,
    color: Colors.gray[900],
    lineHeight: 20,
  },
  actionButtons: {
    padding: Spacing.lg,
  },
  emergencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.danger[50],
    padding: Spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.danger[200],
  },
  emergencyIcon: {
    fontSize: 24,
    marginRight: Spacing.sm,
  },
  emergencyText: {
    fontSize: Typography.fontSizes.md,
    fontWeight: Typography.fontWeights.semibold as any,
    color: Colors.danger[600],
  },
});
